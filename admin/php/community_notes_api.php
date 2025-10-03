<?php
// Community Notes API - Admin Panel
// Handles CRUD operations for community notes system

// Enable error reporting for debugging
error_reporting(E_ALL);
ini_set('display_errors', 1);

// Set content type
header('Content-Type: application/json');

// Include necessary files
require_once 'auth_check.php';
require_once '../../assets/php/logs_api.php';

// Database connection
require_once '../../assets/php/database.php';

// Verify database connection
if (!isset($pdo)) {
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Database connection not available']);
    exit;
}

try {
    $method = $_SERVER['REQUEST_METHOD'];
    
    switch ($method) {
        case 'GET':
            if (isset($_GET['action'])) {
                switch ($_GET['action']) {
                    case 'get_notes':
                        handleGetNotes();
                        break;
                    case 'get_note':
                        handleGetNote();
                        break;
                    case 'get_stats':
                        handleGetStats();
                        break;
                    default:
                        throw new Exception('Invalid GET action');
                }
            } else {
                handleGetNotes(); // Default action
            }
            break;
            
        case 'POST':
            $input = json_decode(file_get_contents('php://input'), true);
            if (json_last_error() !== JSON_ERROR_NONE) {
                throw new Exception('Invalid JSON input');
            }
            
            switch ($input['action']) {
                case 'update_status':
                    handleUpdateStatus($input);
                    break;
                case 'add_mod_note':
                    handleAddModNote($input);
                    break;
                case 'delete_note':
                    handleDeleteNote($input);
                    break;
                case 'ban_ip':
                    handleBanIp($input);
                    break;
                case 'bulk_action':
                    handleBulkAction($input);
                    break;
                default:
                    throw new Exception('Invalid action');
            }
            break;
            
        default:
            throw new Exception('Method not allowed');
    }
    
} catch (Exception $e) {
    http_response_code(400);
    echo json_encode([
        'success' => false, 
        'message' => $e->getMessage()
    ]);
}

function handleGetNotes() {
    global $pdo, $admin_user_group;
    
    try {
        // Get pagination parameters
        $page = isset($_GET['page']) ? max(1, intval($_GET['page'])) : 1;
        $limit = isset($_GET['limit']) ? max(1, min(100, intval($_GET['limit']))) : 20;
        $offset = ($page - 1) * $limit;
        
        // Get filter parameters
        $status = isset($_GET['status']) ? $_GET['status'] : '';
        $search = isset($_GET['search']) ? trim($_GET['search']) : '';
        $sortBy = isset($_GET['sort']) ? $_GET['sort'] : 'date';
        $sortOrder = isset($_GET['order']) && strtolower($_GET['order']) === 'asc' ? 'ASC' : 'DESC';
        
        // Build WHERE clause
        $whereConditions = [];
        $params = [];
        
        if (!empty($status) && in_array($status, ['pending', 'approved', 'rejected', 'archived'])) {
            $whereConditions[] = "cn.status = ?";
            $params[] = $status;
        }
        
        if (!empty($search)) {
            $whereConditions[] = "(cn.note LIKE ? OR cn.mod_note LIKE ? OR u.name LIKE ?)";
            $searchTerm = "%{$search}%";
            $params[] = $searchTerm;
            $params[] = $searchTerm;
            $params[] = $searchTerm;
        }
        
        $whereClause = !empty($whereConditions) ? 'WHERE ' . implode(' AND ', $whereConditions) : '';
        
        // Validate sort column
        $allowedSortColumns = ['date', 'status', 'note', 'name'];
        if (!in_array($sortBy, $allowedSortColumns)) {
            $sortBy = 'date';
        }
        
        $sortColumn = $sortBy === 'name' ? 'u.name' : "cn.{$sortBy}";
        
        // Get total count for pagination
        $countSql = "SELECT COUNT(*) as total 
                     FROM community_notes cn 
                     LEFT JOIN uploads u ON cn.uuid = u.uuid 
                     {$whereClause}";
        
        $countStmt = $pdo->prepare($countSql);
        $countStmt->execute($params);
        $totalNotes = $countStmt->fetch(PDO::FETCH_ASSOC)['total'];
        
        // Get notes with upload info
        $sql = "SELECT 
                    cn.id,
                    cn.uuid,
                    cn.date,
                    cn.status,
                    cn.ip_address,
                    cn.note,
                    cn.mod_note,
                    u.name,
                    u.date as upload_date,
                    CASE WHEN b.address IS NOT NULL THEN 1 ELSE 0 END as ip_banned
                FROM community_notes cn
                LEFT JOIN uploads u ON cn.uuid = u.uuid
                LEFT JOIN banned b ON cn.ip_address = b.address
                {$whereClause}
                ORDER BY {$sortColumn} {$sortOrder}
                LIMIT ? OFFSET ?";
        
        $params[] = $limit;
        $params[] = $offset;
        
        $stmt = $pdo->prepare($sql);
        $stmt->execute($params);
        $notes = $stmt->fetchAll(PDO::FETCH_ASSOC);
        
        // Calculate pagination info
        $totalPages = ceil($totalNotes / $limit);
        
        echo json_encode([
            'success' => true,
            'data' => [
                'notes' => $notes,
                'pagination' => [
                    'current_page' => $page,
                    'total_pages' => $totalPages,
                    'total_notes' => $totalNotes,
                    'per_page' => $limit,
                    'has_next' => $page < $totalPages,
                    'has_prev' => $page > 1
                ]
            ]
        ]);
        
    } catch (Exception $e) {
        throw new Exception('Failed to fetch community notes: ' . $e->getMessage());
    }
}

function handleGetNote() {
    global $pdo;
    
    try {
        if (!isset($_GET['id'])) {
            throw new Exception('Note ID is required');
        }
        
        $noteId = intval($_GET['id']);
        
        $sql = "SELECT 
                    cn.id,
                    cn.uuid,
                    cn.date,
                    cn.status,
                    cn.ip_address,
                    cn.note,
                    cn.mod_note,
                    u.name,
                    u.date as upload_date,
                    u.images,
                    u.video_url
                FROM community_notes cn
                LEFT JOIN uploads u ON cn.uuid = u.uuid
                WHERE cn.id = ?";
        
        $stmt = $pdo->prepare($sql);
        $stmt->execute([$noteId]);
        $note = $stmt->fetch(PDO::FETCH_ASSOC);
        
        if (!$note) {
            throw new Exception('Community note not found');
        }
        
        echo json_encode([
            'success' => true,
            'data' => $note
        ]);
        
    } catch (Exception $e) {
        throw new Exception('Failed to fetch community note: ' . $e->getMessage());
    }
}

function handleGetStats() {
    global $pdo;
    
    try {
        // Get status counts
        $statusSql = "SELECT status, COUNT(*) as count FROM community_notes GROUP BY status";
        $statusStmt = $pdo->prepare($statusSql);
        $statusStmt->execute();
        $statusCounts = $statusStmt->fetchAll(PDO::FETCH_ASSOC);
        
        // Get recent activity (last 7 days)
        $recentSql = "SELECT DATE(date) as day, COUNT(*) as count 
                      FROM community_notes 
                      WHERE date >= DATE_SUB(NOW(), INTERVAL 7 DAY) 
                      GROUP BY DATE(date) 
                      ORDER BY day DESC";
        $recentStmt = $pdo->prepare($recentSql);
        $recentStmt->execute();
        $recentActivity = $recentStmt->fetchAll(PDO::FETCH_ASSOC);
        
        // Get total counts
        $totalSql = "SELECT COUNT(*) as total FROM community_notes";
        $totalStmt = $pdo->prepare($totalSql);
        $totalStmt->execute();
        $totalNotes = $totalStmt->fetch(PDO::FETCH_ASSOC)['total'];
        
        // Get pending count
        $pendingSql = "SELECT COUNT(*) as pending FROM community_notes WHERE status = 'pending'";
        $pendingStmt = $pdo->prepare($pendingSql);
        $pendingStmt->execute();
        $pendingNotes = $pendingStmt->fetch(PDO::FETCH_ASSOC)['pending'];
        
        echo json_encode([
            'success' => true,
            'data' => [
                'total_notes' => $totalNotes,
                'pending_notes' => $pendingNotes,
                'status_counts' => $statusCounts,
                'recent_activity' => $recentActivity
            ]
        ]);
        
    } catch (Exception $e) {
        throw new Exception('Failed to fetch community notes stats: ' . $e->getMessage());
    }
}

function handleUpdateStatus($input) {
    global $pdo, $admin_user_uuid;
    
    try {
        if (!isset($input['note_id']) || !isset($input['status'])) {
            throw new Exception('Note ID and status are required');
        }
        
        $noteId = intval($input['note_id']);
        $newStatus = trim($input['status']);
        $modNote = isset($input['mod_note']) ? trim($input['mod_note']) : '';
        
        // Validate status
        if (!in_array($newStatus, ['pending', 'approved', 'rejected', 'archived'])) {
            throw new Exception('Invalid status value');
        }
        
        // Get current note info
        $checkStmt = $pdo->prepare("SELECT id, uuid, status, note FROM community_notes WHERE id = ?");
        $checkStmt->execute([$noteId]);
        $currentNote = $checkStmt->fetch(PDO::FETCH_ASSOC);
        
        if (!$currentNote) {
            throw new Exception('Community note not found');
        }
        
        // Update status and mod note
        $updateSql = "UPDATE community_notes SET status = ?, mod_note = ? WHERE id = ?";
        $stmt = $pdo->prepare($updateSql);
        $stmt->execute([$newStatus, $modNote, $noteId]);
        
        // Log the action
        $logNote = "Updated community note #{$noteId} status from '{$currentNote['status']}' to '{$newStatus}'";
        if (!empty($modNote)) {
            $logNote .= " with moderator note: {$modNote}";
        }
        writeLog('community_note_updated', $logNote, $currentNote['uuid'], $admin_user_uuid);
        
        echo json_encode([
            'success' => true,
            'message' => 'Community note status updated successfully',
            'data' => [
                'note_id' => $noteId,
                'new_status' => $newStatus,
                'mod_note' => $modNote
            ]
        ]);
        
    } catch (Exception $e) {
        throw new Exception('Failed to update community note status: ' . $e->getMessage());
    }
}

function handleAddModNote($input) {
    global $pdo, $admin_user_uuid;
    
    try {
        if (!isset($input['note_id']) || !isset($input['mod_note'])) {
            throw new Exception('Note ID and moderator note are required');
        }
        
        $noteId = intval($input['note_id']);
        $modNote = trim($input['mod_note']);
        
        if (empty($modNote)) {
            throw new Exception('Moderator note cannot be empty');
        }
        
        // Get current note info
        $checkStmt = $pdo->prepare("SELECT id, uuid, mod_note FROM community_notes WHERE id = ?");
        $checkStmt->execute([$noteId]);
        $currentNote = $checkStmt->fetch(PDO::FETCH_ASSOC);
        
        if (!$currentNote) {
            throw new Exception('Community note not found');
        }
        
        // Update mod note
        $stmt = $pdo->prepare("UPDATE community_notes SET mod_note = ? WHERE id = ?");
        $stmt->execute([$modNote, $noteId]);
        
        // Log the action
        $logNote = "Added/updated moderator note for community note #{$noteId}";
        writeLog('community_note_mod_note', $logNote, $currentNote['uuid'], $admin_user_uuid);
        
        echo json_encode([
            'success' => true,
            'message' => 'Moderator note added successfully',
            'data' => [
                'note_id' => $noteId,
                'mod_note' => $modNote
            ]
        ]);
        
    } catch (Exception $e) {
        throw new Exception('Failed to add moderator note: ' . $e->getMessage());
    }
}

function handleDeleteNote($input) {
    global $pdo, $admin_user_uuid;
    
    try {
        if (!isset($input['note_id'])) {
            throw new Exception('Note ID is required');
        }
        
        $noteId = intval($input['note_id']);
        
        // Get note info before deletion
        $checkStmt = $pdo->prepare("SELECT id, uuid, note FROM community_notes WHERE id = ?");
        $checkStmt->execute([$noteId]);
        $note = $checkStmt->fetch(PDO::FETCH_ASSOC);
        
        if (!$note) {
            throw new Exception('Community note not found');
        }
        
        // Delete the note
        $stmt = $pdo->prepare("DELETE FROM community_notes WHERE id = ?");
        $stmt->execute([$noteId]);
        
        // Log the action
        $logNote = "Deleted community note #{$noteId}: " . substr($note['note'], 0, 100) . "...";
        writeLog('community_note_deleted', $logNote, $note['uuid'], $admin_user_uuid);
        
        echo json_encode([
            'success' => true,
            'message' => 'Community note deleted successfully',
            'data' => [
                'deleted_note_id' => $noteId
            ]
        ]);
        
    } catch (Exception $e) {
        throw new Exception('Failed to delete community note: ' . $e->getMessage());
    }
}

function handleBanIp($input) {
    global $pdo, $admin_user_uuid;
    
    try {
        if (!isset($input['note_id']) || !isset($input['reason'])) {
            throw new Exception('Note ID and reason are required');
        }
        
        $noteId = intval($input['note_id']);
        $reason = trim($input['reason']);
        
        if (empty($reason)) {
            throw new Exception('Ban reason is required');
        }
        
        // Get the community note to extract IP address
        $noteStmt = $pdo->prepare("SELECT id, uuid, ip_address, note FROM community_notes WHERE id = ?");
        $noteStmt->execute([$noteId]);
        $note = $noteStmt->fetch(PDO::FETCH_ASSOC);
        
        if (!$note) {
            throw new Exception('Community note not found');
        }
        
        $ipAddress = $note['ip_address'];
        
        // Check if IP is already banned
        $checkBanStmt = $pdo->prepare("SELECT id FROM banned WHERE address = ?");
        $checkBanStmt->execute([$ipAddress]);
        
        if ($checkBanStmt->fetch()) {
            throw new Exception('IP address is already banned');
        }
        
        // Add IP to banned table
        $banStmt = $pdo->prepare("INSERT INTO banned (address, email, notes, date, executor_uuid) VALUES (?, ?, ?, NOW(), ?)");
        $banStmt->execute([
            $ipAddress,
            $ipAddress, // Use IP as email for IP-based bans
            $reason,
            $admin_user_uuid
        ]);
        
        $banId = $pdo->lastInsertId();
        
        // Log the action
        $logNote = "Banned IP address {$ipAddress} from community note #{$noteId} - Reason: {$reason}";
        writeLog('ip_banned_from_note', $logNote, $note['uuid'], $admin_user_uuid);
        
        echo json_encode([
            'success' => true,
            'message' => "IP address {$ipAddress} banned successfully",
            'data' => [
                'banned_ip' => $ipAddress,
                'ban_id' => $banId,
                'reason' => $reason
            ]
        ]);
        
    } catch (Exception $e) {
        throw new Exception('Failed to ban IP address: ' . $e->getMessage());
    }
}

function handleBulkAction($input) {
    global $pdo, $admin_user_uuid;
    
    try {
        if (!isset($input['action_type']) || !isset($input['note_ids'])) {
            throw new Exception('Action type and note IDs are required');
        }
        
        $actionType = trim($input['action_type']);
        $noteIds = $input['note_ids'];
        $modNote = isset($input['mod_note']) ? trim($input['mod_note']) : '';
        
        if (!is_array($noteIds) || empty($noteIds)) {
            throw new Exception('Note IDs must be a non-empty array');
        }
        
        // Validate note IDs
        $noteIds = array_map('intval', $noteIds);
        $placeholders = str_repeat('?,', count($noteIds) - 1) . '?';
        
        $pdo->beginTransaction();
        
        try {
            if ($actionType === 'delete') {
                // Get notes info before deletion for logging
                $checkSql = "SELECT id, uuid, note FROM community_notes WHERE id IN ({$placeholders})";
                $checkStmt = $pdo->prepare($checkSql);
                $checkStmt->execute($noteIds);
                $notes = $checkStmt->fetchAll(PDO::FETCH_ASSOC);
                
                // Delete notes
                $deleteSql = "DELETE FROM community_notes WHERE id IN ({$placeholders})";
                $deleteStmt = $pdo->prepare($deleteSql);
                $deleteStmt->execute($noteIds);
                
                $deletedCount = $deleteStmt->rowCount();
                
                // Log the action
                foreach ($notes as $note) {
                    $logNote = "Bulk deleted community note #{$note['id']}";
                    writeLog('community_note_bulk_deleted', $logNote, $note['uuid'], $admin_user_uuid);
                }
                
                $pdo->commit();
                
                echo json_encode([
                    'success' => true,
                    'message' => "Successfully deleted {$deletedCount} community notes",
                    'data' => [
                        'action' => 'delete',
                        'affected_count' => $deletedCount
                    ]
                ]);
                
            } elseif (in_array($actionType, ['approved', 'rejected', 'archived'])) {
                // Update status for multiple notes
                $updateSql = "UPDATE community_notes SET status = ?, mod_note = ? WHERE id IN ({$placeholders})";
                $params = array_merge([$actionType, $modNote], $noteIds);
                $updateStmt = $pdo->prepare($updateSql);
                $updateStmt->execute($params);
                
                $updatedCount = $updateStmt->rowCount();
                
                // Log the action
                $logNote = "Bulk updated {$updatedCount} community notes to status '{$actionType}'";
                writeLog('community_note_bulk_updated', $logNote, null, $admin_user_uuid);
                
                $pdo->commit();
                
                echo json_encode([
                    'success' => true,
                    'message' => "Successfully updated {$updatedCount} community notes to {$actionType}",
                    'data' => [
                        'action' => $actionType,
                        'affected_count' => $updatedCount,
                        'mod_note' => $modNote
                    ]
                ]);
                
            } else {
                throw new Exception('Invalid bulk action');
            }
            
        } catch (Exception $e) {
            $pdo->rollBack();
            throw $e;
        }
        
    } catch (Exception $e) {
        throw new Exception('Failed to perform bulk action: ' . $e->getMessage());
    }
}
?>