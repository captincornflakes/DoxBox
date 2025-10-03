<?php
// assets/php/logs_api.php - Simple logs API with writeLog and getLog functions
require_once __DIR__ . '/database.php';

// Only handle HTTP requests if this file is accessed directly (not included)
if (basename($_SERVER['SCRIPT_NAME']) === 'logs_api.php' && $_SERVER['REQUEST_METHOD'] === 'GET') {
    // Check admin authentication for reading logs
    require_once __DIR__ . '/../../admin/php/auth_check.php';
    
    if (!$is_moderator) {
        http_response_code(403);
        echo json_encode(['success' => false, 'message' => 'Access denied']);
        exit;
    }
    
    // Set JSON header for HTTP requests
    header('Content-Type: application/json');
    
    // Get logs via HTTP GET request
    $result = getLogHttp();
    if ($result === false) {
        http_response_code(500);
        echo json_encode(['success' => false, 'message' => 'Failed to retrieve logs']);
    }
    exit;
}

function writeLog($event, $note = null, $relative_uuid = null, $executer_uuid = null) {
    global $pdo;
    
    if (empty($event)) {
        return false;
    }
    
    try {
        $sql = "INSERT INTO logs (event, note, relative_uuid, executer_uuid) VALUES (?, ?, ?, ?)";
        $stmt = $pdo->prepare($sql);
        return $stmt->execute([$event, $note, $relative_uuid, $executer_uuid]);
    } catch (PDOException $e) {
        error_log('Error writing log: ' . $e->getMessage());
        return false;
    }
}

function getLogHttp() {
    global $pdo;
    
    // Get parameters from GET request
    $limit = isset($_GET['limit']) ? max(1, min(100, intval($_GET['limit']))) : 50;
    $page = isset($_GET['page']) ? max(1, intval($_GET['page'])) : 1;
    $search = isset($_GET['search']) ? trim($_GET['search']) : '';
    $event_filter = isset($_GET['event']) ? trim($_GET['event']) : '';
    
    $offset = ($page - 1) * $limit;
    $where_conditions = [];
    $params = [];
    
    if ($search) {
        $where_conditions[] = '(event LIKE ? OR note LIKE ?)';
        $params[] = "%$search%";
        $params[] = "%$search%";
    }
    
    if ($event_filter) {
        $where_conditions[] = 'event = ?';
        $params[] = $event_filter;
    }
    
    $where_clause = '';
    if (!empty($where_conditions)) {
        $where_clause = 'WHERE ' . implode(' AND ', $where_conditions);
    }
    
    try {
        // Get logs with executor username
        $sql = "SELECT l.id, l.date, l.event, l.note, l.relative_uuid, l.executer_uuid, u.username as executor_username 
                FROM logs l 
                LEFT JOIN users u ON l.executer_uuid = u.uuid 
                $where_clause 
                ORDER BY l.date DESC, l.id DESC 
                LIMIT ? OFFSET ?";
        $query_params = array_merge($params, [$limit, $offset]);
        $stmt = $pdo->prepare($sql);
        $stmt->execute($query_params);
        $logs = $stmt->fetchAll(PDO::FETCH_ASSOC);
        
        // Get total count
        $countSql = "SELECT COUNT(*) FROM logs $where_clause";
        $countStmt = $pdo->prepare($countSql);
        $countStmt->execute($params);
        $total = $countStmt->fetchColumn();
        
        // Get unique event types for filter dropdown
        $eventsSql = "SELECT DISTINCT event FROM logs ORDER BY event ASC";
        $eventsStmt = $pdo->prepare($eventsSql);
        $eventsStmt->execute();
        $eventTypes = $eventsStmt->fetchAll(PDO::FETCH_COLUMN);
        
        echo json_encode([
            'success' => true,
            'logs' => $logs,
            'pagination' => [
                'current_page' => $page,
                'per_page' => $limit,
                'total' => $total,
                'total_pages' => ceil($total / $limit)
            ],
            'eventTypes' => $eventTypes
        ]);
        
        return true;
    } catch (PDOException $e) {
        error_log('Error reading logs: ' . $e->getMessage());
        return false;
    }
}

function getLog($limit = 50, $page = 1, $search = '', $event_filter = '') {
    global $pdo;
    
    // Check admin authentication for reading logs
    require_once __DIR__ . '/../../admin/php/auth_check.php';
    
    if (!$is_moderator) {
        return false;
    }
    
    // Get parameters from GET request if available
    if (isset($_GET['limit'])) $limit = max(1, min(100, intval($_GET['limit'])));
    if (isset($_GET['page'])) $page = max(1, intval($_GET['page']));
    if (isset($_GET['search'])) $search = trim($_GET['search']);
    if (isset($_GET['event'])) $event_filter = trim($_GET['event']);
    
    $offset = ($page - 1) * $limit;
    $where_conditions = [];
    $params = [];
    
    if ($search) {
        $where_conditions[] = '(event LIKE ? OR note LIKE ?)';
        $params[] = "%$search%";
        $params[] = "%$search%";
    }
    
    if ($event_filter) {
        $where_conditions[] = 'event = ?';
        $params[] = $event_filter;
    }
    
    $where_clause = '';
    if (!empty($where_conditions)) {
        $where_clause = 'WHERE ' . implode(' AND ', $where_conditions);
    }
    
    try {
        // Get logs with executor username
        $sql = "SELECT l.id, l.date, l.event, l.note, l.relative_uuid, l.executer_uuid, u.username as executor_username
                FROM logs l
                LEFT JOIN users u ON l.executer_uuid = u.uuid
                $where_clause
                ORDER BY l.date DESC, l.id DESC
                LIMIT ? OFFSET ?";
        $query_params = array_merge($params, [$limit, $offset]);
        $stmt = $pdo->prepare($sql);
        $stmt->execute($query_params);
        $logs = $stmt->fetchAll(PDO::FETCH_ASSOC);
        
        // Get total count
        $countSql = "SELECT COUNT(*) FROM logs $where_clause";
        $countStmt = $pdo->prepare($countSql);
        $countStmt->execute($params);
        $total = $countStmt->fetchColumn();
        
        return [
            'logs' => $logs,
            'pagination' => [
                'current_page' => $page,
                'per_page' => $limit,
                'total' => $total,
                'total_pages' => ceil($total / $limit)
            ]
        ];
    } catch (PDOException $e) {
        error_log('Error reading logs: ' . $e->getMessage());
        return false;
    }
}
?>