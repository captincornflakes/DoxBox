<?php
// admin/php/bans_api.php - Ban management API for admin system

require_once '../../assets/php/database.php';
require_once '../../assets/php/logs_api.php';
require_once 'auth_check.php';
// Ensure user is moderator or higher
$user_group = $_SESSION['group'] ?? 'user';
$is_moderator = in_array($user_group, ['moderator', 'admin', 'owner']);

if (!$is_moderator) {
    http_response_code(403);
    echo json_encode(['success' => false, 'message' => 'Insufficient permissions - moderator access required']);
    exit;
}

// Check if database connection exists
if (!isset($pdo)) {
    error_log("Bans API Error: Database connection not available");
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Database connection error']);
    exit;
}

header('Content-Type: application/json');

$method = $_SERVER['REQUEST_METHOD'];

try {
    switch ($method) {
        case 'GET':
            handleGetBans();
            break;
        case 'POST':
            handleAddBan();
            break;
        case 'DELETE':
            handleDeleteBan();
            break;
        default:
            http_response_code(405);
            echo json_encode(['success' => false, 'message' => 'Method not allowed']);
            break;
    }
} catch (Exception $e) {
    error_log("Bans API Error: " . $e->getMessage());
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Internal server error']);
}

function handleGetBans() {
    global $pdo;
    
    // Get parameters
    $page = max(1, intval($_GET['page'] ?? 1));
    $limit = min(100, max(1, intval($_GET['limit'] ?? 20)));
    $search = trim($_GET['search'] ?? '');
    $offset = ($page - 1) * $limit;
    
    try {
        // Build search query for banned table only
        $whereClause = '';
        $params = [];
        
        if (!empty($search)) {
            $whereClause = "WHERE b.address LIKE :search OR b.email LIKE :search OR b.notes LIKE :search";
            $params[':search'] = "%$search%";
        }
        
        // Get total count from banned table
        $countSql = "SELECT COUNT(*) FROM banned b $whereClause";
        $countStmt = $pdo->prepare($countSql);
        $countStmt->execute($params);
        $totalBans = $countStmt->fetchColumn();
        
        // Get bans from banned table with pagination
        $sql = "SELECT b.id, b.address, b.email, b.notes, b.date, b.executor_uuid
                FROM banned b 
                $whereClause
                ORDER BY b.date DESC
                LIMIT :limit OFFSET :offset";
        
        $stmt = $pdo->prepare($sql);
        foreach ($params as $key => $value) {
            $stmt->bindValue($key, $value);
        }
        $stmt->bindValue(':limit', $limit, PDO::PARAM_INT);
        $stmt->bindValue(':offset', $offset, PDO::PARAM_INT);
        $stmt->execute();
        
        $bans = $stmt->fetchAll(PDO::FETCH_ASSOC);
        
        // Format data for frontend
        $formattedBans = [];
        foreach ($bans as $ban) {
            $formattedBans[] = [
                'id' => (int)$ban['id'],
                'address' => $ban['address'],
                'email' => $ban['email'],
                'notes' => $ban['notes'],
                'date' => $ban['date'],
                'executor_uuid' => $ban['executor_uuid'],
                'banned_by' => 'Admin' // Simplified for now
            ];
        }
        
        // Calculate pagination
        $totalPages = ceil($totalBans / $limit);
        
        // Calculate simple stats from banned table
        $todayStart = date('Y-m-d 00:00:00');
        $thirtyDaysAgo = date('Y-m-d 00:00:00', strtotime('-30 days'));
        
        $todayStmt = $pdo->prepare("SELECT COUNT(*) FROM banned WHERE date >= ?");
        $todayStmt->execute([$todayStart]);
        $todayBans = $todayStmt->fetchColumn();
        
        $recentStmt = $pdo->prepare("SELECT COUNT(*) FROM banned WHERE date >= ?");
        $recentStmt->execute([$thirtyDaysAgo]);
        $recentBans = $recentStmt->fetchColumn();
        
        // Return JSON response with bans data
        echo json_encode([
            'success' => true,
            'bans' => $formattedBans,
            'pagination' => [
                'current_page' => $page,
                'per_page' => $limit,
                'total' => (int)$totalBans,
                'total_pages' => (int)$totalPages
            ],
            'stats' => [
                'total_bans' => (int)$totalBans,
                'today_bans' => (int)$todayBans,
                'recent_bans' => (int)$recentBans
            ]
        ]);
        
    } catch (Exception $e) {
        error_log("Bans API Error: " . $e->getMessage());
        echo json_encode(['success' => false, 'message' => 'Failed to retrieve bans: ' . $e->getMessage()]);
    }
}

function handleAddBan() {
    global $pdo;
    
    // Get JSON input
    $input = json_decode(file_get_contents('php://input'), true);
    if (!$input) {
        echo json_encode(['success' => false, 'message' => 'Invalid JSON input']);
        return;
    }
    
    $address = trim($input['address'] ?? '');
    $email = trim($input['email'] ?? '');
    $notes = trim($input['notes'] ?? '');
    
    // Validate input
    if (empty($address)) {
        echo json_encode(['success' => false, 'message' => 'IP address or email is required']);
        return;
    }
    
    // Validate IP address or email format
    if (!filter_var($address, FILTER_VALIDATE_IP) && !filter_var($address, FILTER_VALIDATE_EMAIL)) {
        echo json_encode(['success' => false, 'message' => 'Invalid IP address or email format']);
        return;
    }
    
    try {
        // Check if already banned
        $checkSql = "SELECT id FROM banned WHERE address = :address OR email = :address";
        $checkStmt = $pdo->prepare($checkSql);
        $checkStmt->execute([':address' => $address]);
        
        if ($checkStmt->fetch()) {
            echo json_encode(['success' => false, 'message' => 'This IP/email is already banned']);
            return;
        }
        
        // Add ban with executor UUID
        $sql = "INSERT INTO banned (address, email, notes, date, executor_uuid) VALUES (:address, :email, :notes, NOW(), :executor_uuid)";
        
        $stmt = $pdo->prepare($sql);
        $stmt->execute([
            ':address' => $address,
            ':email' => $email ?: $address, // Use address as email if no separate email provided
            ':notes' => $notes,
            ':executor_uuid' => $_SESSION['uuid'] ?? null
        ]);
        
        $banId = $pdo->lastInsertId();
        
        // Log the ban creation action using logs API
        try {
            $logNote = "Added ban for: $address" . ($notes ? " - Reason: $notes" : "");
            writeLog('ban_added', $logNote, $banId, $_SESSION['uuid'] ?? null);
        } catch (Exception $logError) {
            error_log("Failed to log ban creation: " . $logError->getMessage());
            // Continue execution even if logging fails
        }
        
        echo json_encode([
            'success' => true,
            'message' => 'Ban added successfully',
            'ban_id' => (int)$banId
        ]);
        
    } catch (Exception $e) {
        error_log("Error adding ban: " . $e->getMessage());
        echo json_encode(['success' => false, 'message' => 'Failed to add ban']);
    }
}

function handleDeleteBan() {
    global $pdo;
    
    $banId = intval($_GET['id'] ?? 0);
    
    if ($banId <= 0) {
        echo json_encode(['success' => false, 'message' => 'Invalid ban ID']);
        return;
    }
    
    try {
        // Get ban info for logging
        $getBanSql = "SELECT address, email FROM banned WHERE id = :id";
        $getBanStmt = $pdo->prepare($getBanSql);
        $getBanStmt->execute([':id' => $banId]);
        $banInfo = $getBanStmt->fetch(PDO::FETCH_ASSOC);
        
        if (!$banInfo) {
            echo json_encode(['success' => false, 'message' => 'Ban not found']);
            return;
        }
        
        // Delete ban
        $sql = "DELETE FROM banned WHERE id = :id";
        $stmt = $pdo->prepare($sql);
        $stmt->execute([':id' => $banId]);
        
        if ($stmt->rowCount() > 0) {
            // Log the ban removal action using logs API
            try {
                $identifier = $banInfo['address'] ?: $banInfo['email'];
                $logNote = "Removed ban for: $identifier (ID: $banId)";
                writeLog('ban_removed', $logNote, $banId, $_SESSION['uuid'] ?? null);
            } catch (Exception $logError) {
                error_log("Failed to log ban removal: " . $logError->getMessage());
                // Continue execution even if logging fails
            }
            
            echo json_encode([
                'success' => true,
                'message' => 'Ban removed successfully'
            ]);
        } else {
            echo json_encode(['success' => false, 'message' => 'Ban not found']);
        }
        
    } catch (Exception $e) {
        error_log("Error deleting ban: " . $e->getMessage());
        echo json_encode(['success' => false, 'message' => 'Failed to remove ban']);
    }
}