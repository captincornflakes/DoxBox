<?php
// admin/php/uploads_api.php - Uploads data API endpoint
require_once __DIR__ . '/auth_check.php';
require_once __DIR__ . '/../../assets/php/database.php';
require_once __DIR__ . '/../../assets/php/logs_api.php';

header('Content-Type: application/json');

if (!$is_moderator) {
    http_response_code(403);
    echo json_encode(['success' => false, 'message' => 'Access denied']);
    exit;
}

$method = $_SERVER['REQUEST_METHOD'];

try {
    switch ($method) {
        case 'GET':
            handleGetUploads();
            break;
        case 'PUT':
            handleUpdateUpload();
            break;
        case 'DELETE':
            handleDeleteUpload();
            break;
        default:
            http_response_code(405);
            echo json_encode(['success' => false, 'message' => 'Method not allowed']);
    }
} catch (Exception $e) {
    error_log('Uploads API Error: ' . $e->getMessage() . ' in ' . $e->getFile() . ' on line ' . $e->getLine());
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'message' => 'Server error: ' . $e->getMessage(),
        'debug' => [
            'file' => $e->getFile(),
            'line' => $e->getLine(),
            'trace' => $e->getTraceAsString()
        ]
    ]);
}

function handleGetUploads() {
    global $pdo;
    
    // Get specific upload by ID
    if (isset($_GET['id'])) {
        $id = intval($_GET['id']);
        
        // Use actual database structure - no uploader_id column exists
        $sql = "SELECT * FROM uploads WHERE id = ?";
        $stmt = $pdo->prepare($sql);
        $stmt->execute([$id]);
        $upload = $stmt->fetch(PDO::FETCH_ASSOC);
        
        if ($upload) {
            // Add uploader name from users table if owner exists
            $upload['uploader_name'] = 'Unknown';
            if (!empty($upload['owner'])) {
                try {
                    $user_sql = "SELECT username FROM users WHERE uuid = ?";
                    $user_stmt = $pdo->prepare($user_sql);
                    $user_stmt->execute([$upload['owner']]);
                    $user = $user_stmt->fetch(PDO::FETCH_ASSOC);
                    if ($user) {
                        $upload['uploader_name'] = $user['username'];
                    }
                } catch (Exception $e) {
                    // If users table query fails, keep default
                }
            } else {
                $upload['uploader_name'] = $upload['uploader'] ?? 'Anonymous';
            }
            
            // Convert database structure to frontend expected format
            $upload['filename'] = $upload['name'] ?? 'Unknown File';
            $upload['uploaded_at'] = $upload['date'];
            $upload['status'] = $upload['approved'] ?? 0;
            
            // Convert flagged boolean to status format expected by frontend
            if (isset($upload['flagged']) && $upload['flagged']) {
                $upload['status'] = 'flagged';
            }
            
            // Set flagged reason from notes if flagged
            if ($upload['flagged'] && !empty($upload['notes'])) {
                $upload['flagged_reason'] = $upload['notes'];
            }
            
            // Parse images JSON if exists
            if (!empty($upload['images'])) {
                try {
                    $images = json_decode($upload['images'], true);
                    if (is_array($images) && !empty($images)) {
                        $upload['thumbnail_url'] = '/uploads/thumbnail/' . $images[0];
                        $upload['url'] = '/uploads/' . $images[0];
                    }
                } catch (Exception $e) {
                    // If JSON parsing fails, ignore
                }
            }
            
            echo json_encode(['success' => true, 'upload' => $upload]);
        } else {
            http_response_code(404);
            echo json_encode(['success' => false, 'message' => 'Upload not found']);
        }
        return;
    }
    
    // Get uploads list with pagination and filtering
    $limit = isset($_GET['limit']) ? max(1, min(100, intval($_GET['limit']))) : 20;
    $page = isset($_GET['page']) ? max(1, intval($_GET['page'])) : 1;
    $offset = ($page - 1) * $limit;
    $search = isset($_GET['search']) ? trim($_GET['search']) : '';
    $status_filter = isset($_GET['status']) ? $_GET['status'] : '';
    
    $where_conditions = [];
    $params = [];
    
    if ($search) {
        $where_conditions[] = '(u.name LIKE ? OR u.uploader LIKE ?)';
        $params[] = "%$search%";
        $params[] = "%$search%";
    }
    
    if ($status_filter !== '') {
        if ($status_filter === 'flagged') {
            $where_conditions[] = 'u.flagged = 1';
        } else {
            $where_conditions[] = 'u.approved = ?';
            $params[] = intval($status_filter);
        }
    }
    
    $where_clause = '';
    if (!empty($where_conditions)) {
        $where_clause = 'WHERE ' . implode(' AND ', $where_conditions);
    }
    
    // Check if uploads table exists first
    try {
        $table_check = $pdo->query("SHOW TABLES LIKE 'uploads'");
        if (!$table_check->fetch()) {
            throw new Exception("Uploads table does not exist");
        }
    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode([
            'success' => false,
            'message' => 'Database table error: ' . $e->getMessage()
        ]);
        return;
    }
    
    // Use actual database structure from setup.php
    // uploads table columns: id, uuid, uploader, owner, approved, reputation, images, video_url, name, city, state, email, socials, date, flagged, notes, upvotes, downvotes, vote_record, review_record
    
    // Build select columns based on actual structure
    $select_columns = [
        'u.id', 
        'u.uuid',
        'u.uploader', 
        'u.owner',
        'u.approved as status',
        'u.name as filename',
        'u.images',
        'u.video_url as url',
        'u.date as uploaded_at',
        'u.flagged',
        'u.notes as flagged_reason',
        'u.reputation',
        'u.upvotes',
        'u.downvotes'
    ];
    
    $select_clause = implode(', ', $select_columns);
    
    // Use actual database column for ordering
    $order_column = 'u.date'; // Use 'date' column from actual structure
    
    $sql = "SELECT $select_clause
            FROM uploads u 
            $where_clause 
            ORDER BY $order_column DESC 
            LIMIT ? OFFSET ?";
    
    // Add limit and offset to params
    $query_params = array_merge($params, [$limit, $offset]);
    
    $stmt = $pdo->prepare($sql);
    $stmt->execute($query_params);
    $uploads = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    // Add uploader name from users table if owner exists
    foreach ($uploads as &$upload) {
        $upload['uploader_name'] = 'Unknown';
        if (!empty($upload['owner'])) {
            try {
                $user_sql = "SELECT username FROM users WHERE uuid = ?";
                $user_stmt = $pdo->prepare($user_sql);
                $user_stmt->execute([$upload['owner']]);
                $user = $user_stmt->fetch(PDO::FETCH_ASSOC);
                if ($user) {
                    $upload['uploader_name'] = $user['username'];
                }
            } catch (Exception $e) {
                // If users table query fails, keep default
            }
        } else {
            $upload['uploader_name'] = $upload['uploader'] ?? 'Anonymous';
        }
        
        // Convert flagged boolean to status format expected by frontend
        if (isset($upload['flagged']) && $upload['flagged']) {
            $upload['status'] = 'flagged';
        }
        
        // Parse images JSON if exists
        if (!empty($upload['images'])) {
            try {
                $images = json_decode($upload['images'], true);
                if (is_array($images) && !empty($images)) {
                    $upload['thumbnail_url'] = '/uploads/thumbnail/' . $images[0];
                    $upload['url'] = '/uploads/' . $images[0];
                }
            } catch (Exception $e) {
                // If JSON parsing fails, ignore
            }
        }
    }
    
    // Get total count
    $countSql = "SELECT COUNT(*) FROM uploads u $where_clause";
    $countStmt = $pdo->prepare($countSql);
    $countStmt->execute($params);
    $total = $countStmt->fetchColumn();
    
    // Get status counts for dashboard using actual database structure
    $statusCounts = [
        'pending' => 0,
        'approved' => 0,
        'flagged' => 0,
        'total' => $total
    ];
    
    try {
        // Count approved uploads (approved = 1)
        $approvedSql = "SELECT COUNT(*) FROM uploads WHERE approved = 1";
        $approvedStmt = $pdo->query($approvedSql);
        $statusCounts['approved'] = $approvedStmt->fetchColumn();
        
        // Count flagged uploads (flagged = 1)
        $flaggedSql = "SELECT COUNT(*) FROM uploads WHERE flagged = 1";
        $flaggedStmt = $pdo->query($flaggedSql);
        $statusCounts['flagged'] = $flaggedStmt->fetchColumn();
        
        // Count pending uploads (approved = 0 AND flagged = 0)
        $pendingSql = "SELECT COUNT(*) FROM uploads WHERE approved = 0 AND flagged = 0";
        $pendingStmt = $pdo->query($pendingSql);
        $statusCounts['pending'] = $pendingStmt->fetchColumn();
    } catch (Exception $e) {
        // If status queries fail, keep default counts
    }
    
    echo json_encode([
        'success' => true,
        'uploads' => $uploads,
        'pagination' => [
            'total' => $total,
            'page' => $page,
            'limit' => $limit,
            'totalPages' => ceil($total / $limit)
        ],
        'statusCounts' => $statusCounts
    ]);
}

function handleUpdateUpload() {
    global $pdo, $admin_user_uuid;
    
    $input = json_decode(file_get_contents('php://input'), true);
    
    if (!isset($input['id'])) {
        http_response_code(400);
        echo json_encode(['success' => false, 'message' => 'Upload ID is required']);
        return;
    }
    
    $id = intval($input['id']);
    $updates = [];
    $params = [];
    $changes = []; // Track what was changed for logging
    
    // Get current upload data for comparison
    $currentSql = "SELECT uuid, approved, flagged, name, city, state, email, reputation, upvotes, downvotes, notes, socials FROM uploads WHERE id = ?";
    $currentStmt = $pdo->prepare($currentSql);
    $currentStmt->execute([$id]);
    $currentData = $currentStmt->fetch(PDO::FETCH_ASSOC);
    
    if (!$currentData) {
        http_response_code(404);
        echo json_encode(['success' => false, 'message' => 'Upload not found']);
        return;
    }
    
    $upload_uuid = $currentData['uuid'];
    
    // Handle status updates based on actual database structure
    if (isset($input['status'])) {
        if ($input['status'] == 1) {
            // Approve: set approved = 1, flagged = 0
            if ($currentData['approved'] != 1) {
                $updates[] = "approved = ?";
                $params[] = 1;
                $changes[] = "approved upload";
            }
            if ($currentData['flagged'] != 0) {
                $updates[] = "flagged = ?";
                $params[] = 0;
                $changes[] = "unflagged upload";
            }
        } elseif ($input['status'] === 'flagged') {
            // Flag: set flagged = 1, approved = 0
            if ($currentData['flagged'] != 1) {
                $updates[] = "flagged = ?";
                $params[] = 1;
                $changes[] = "flagged upload";
            }
            if ($currentData['approved'] != 0) {
                $updates[] = "approved = ?";
                $params[] = 0;
                $changes[] = "unapproved upload";
            }
        } else {
            // Pending: set both to 0
            $newStatus = intval($input['status']);
            if ($currentData['approved'] != $newStatus) {
                $updates[] = "approved = ?";
                $params[] = $newStatus;
                $changes[] = "changed status to " . ($newStatus ? "approved" : "pending");
            }
            if ($currentData['flagged'] != 0) {
                $updates[] = "flagged = ?";
                $params[] = 0;
                $changes[] = "unflagged upload";
            }
        }
    }
    
    // Handle flagged field separately
    if (isset($input['flagged'])) {
        $newFlagged = intval($input['flagged']);
        if ($currentData['flagged'] != $newFlagged) {
            $updates[] = "flagged = ?";
            $params[] = $newFlagged;
            $changes[] = $newFlagged ? "flagged upload" : "unflagged upload";
        }
    }
    
    // Handle flagged reason (stored in 'notes' column)
    if (isset($input['flagged_reason'])) {
        if ($currentData['notes'] != $input['flagged_reason']) {
            $updates[] = "notes = ?";
            $params[] = $input['flagged_reason'];
            $changes[] = "updated flagged reason";
        }
    }
    
    // Handle notes field
    if (isset($input['notes'])) {
        if ($currentData['notes'] != $input['notes']) {
            $updates[] = "notes = ?";
            $params[] = $input['notes'];
            $changes[] = "updated notes";
        }
    }
    
    // Handle name/filename updates
    if (isset($input['filename'])) {
        if ($currentData['name'] != $input['filename']) {
            $updates[] = "name = ?";
            $params[] = $input['filename'];
            $changes[] = "changed filename to '" . $input['filename'] . "'";
        }
    }
    
    // Handle location fields
    if (isset($input['city'])) {
        if ($currentData['city'] != $input['city']) {
            $updates[] = "city = ?";
            $params[] = $input['city'];
            $changes[] = "changed city to '" . $input['city'] . "'";
        }
    }
    
    if (isset($input['state'])) {
        if ($currentData['state'] != $input['state']) {
            $updates[] = "state = ?";
            $params[] = $input['state'];
            $changes[] = "changed state to '" . $input['state'] . "'";
        }
    }
    
    // Handle email
    if (isset($input['email'])) {
        if ($currentData['email'] != $input['email']) {
            $updates[] = "email = ?";
            $params[] = $input['email'];
            $changes[] = "changed email to '" . $input['email'] . "'";
        }
    }
    
    // Handle reputation and vote fields
    if (isset($input['reputation'])) {
        $newReputation = intval($input['reputation']);
        if ($currentData['reputation'] != $newReputation) {
            $updates[] = "reputation = ?";
            $params[] = $newReputation;
            $changes[] = "changed reputation from " . $currentData['reputation'] . " to " . $newReputation;
        }
    }
    
    if (isset($input['upvotes'])) {
        $newUpvotes = intval($input['upvotes']);
        if ($currentData['upvotes'] != $newUpvotes) {
            $updates[] = "upvotes = ?";
            $params[] = $newUpvotes;
            $changes[] = "changed upvotes from " . $currentData['upvotes'] . " to " . $newUpvotes;
        }
    }
    
    if (isset($input['downvotes'])) {
        $newDownvotes = intval($input['downvotes']);
        if ($currentData['downvotes'] != $newDownvotes) {
            $updates[] = "downvotes = ?";
            $params[] = $newDownvotes;
            $changes[] = "changed downvotes from " . $currentData['downvotes'] . " to " . $newDownvotes;
        }
    }
    
    // Handle socials (JSON field)
    if (isset($input['socials'])) {
        if ($currentData['socials'] != $input['socials']) {
            $updates[] = "socials = ?";
            $params[] = $input['socials']; // Should already be JSON string from frontend
            $changes[] = "updated social media links";
        }
    }
    
    if (empty($updates)) {
        http_response_code(400);
        echo json_encode(['success' => false, 'message' => 'No valid fields to update']);
        return;
    }
    
    $params[] = $id; // For WHERE clause
    
    $sql = "UPDATE uploads SET " . implode(', ', $updates) . " WHERE id = ?";
    $stmt = $pdo->prepare($sql);
    
    if ($stmt->execute($params)) {
        // Log the changes
        if (!empty($changes)) {
            $changeNote = "Modified upload: " . implode(", ", $changes);
            writeLog('upload_modified', $changeNote, $upload_uuid, $admin_user_uuid ?? null);
        }
        
        echo json_encode(['success' => true, 'message' => 'Upload updated successfully']);
    } else {
        http_response_code(500);
        echo json_encode(['success' => false, 'message' => 'Failed to update upload']);
    }
}

function handleDeleteUpload() {
    global $pdo, $admin_user_uuid;
    
    if (!isset($_GET['id'])) {
        http_response_code(400);
        echo json_encode(['success' => false, 'message' => 'Upload ID is required']);
        return;
    }
    
    $id = intval($_GET['id']);
    
    // Get upload info before deleting for file cleanup and logging
    $sql = "SELECT uuid, name, uploader FROM uploads WHERE id = ?";
    $stmt = $pdo->prepare($sql);
    $stmt->execute([$id]);
    $upload = $stmt->fetch(PDO::FETCH_ASSOC);
    
    if (!$upload) {
        http_response_code(404);
        echo json_encode(['success' => false, 'message' => 'Upload not found']);
        return;
    }
    
    // Delete from database
    $deleteSql = "DELETE FROM uploads WHERE id = ?";
    $deleteStmt = $pdo->prepare($deleteSql);
    
    if ($deleteStmt->execute([$id])) {
        // Log the deletion
        $deleteNote = "Deleted upload: " . $upload['name'] . " (originally uploaded by: " . $upload['uploader'] . ")";
        writeLog('upload_deleted', $deleteNote, $upload['uuid'], $admin_user_uuid ?? null);
        
        // TODO: Clean up actual files if needed
        // You might want to delete the actual image files here
        // unlink($upload['url']); // Be careful with this!
        
        echo json_encode(['success' => true, 'message' => 'Upload deleted successfully']);
    } else {
        http_response_code(500);
        echo json_encode(['success' => false, 'message' => 'Failed to delete upload']);
    }
}
