<?php
// admin/php/stats_api.php - Site Statistics API endpoint
require_once __DIR__ . '/auth_check.php';
require_once __DIR__ . '/../../assets/php/database.php';
require_once __DIR__ . '/../../assets/php/helper.php';

header('Content-Type: application/json');

// Only allow admin+ access
if (!$is_admin) {
    http_response_code(403);
    echo json_encode(['success' => false, 'message' => 'Access denied']);
    exit;
}

try {
    $stats = [
        'users' => getUserStatistics($pdo),
        'uploads' => getUploadStatistics($pdo),
        'notes' => getNotesStatistics($pdo),
        'bans' => getBannedStatistics($pdo),
        'system' => getSystemStatistics($pdo)
    ];
    
    $charts = [
        'user_growth' => getUserGrowthData($pdo),
        'upload_activity' => getUploadActivityData($pdo)
    ];
    
    echo json_encode([
        'success' => true,
        'stats' => $stats,
        'charts' => $charts
    ]);
    
} catch (Exception $e) {
    error_log("Stats API Error: " . $e->getMessage() . " in " . $e->getFile() . " on line " . $e->getLine());
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'message' => 'Failed to fetch statistics: ' . $e->getMessage(),
        'debug' => [
            'file' => $e->getFile(),
            'line' => $e->getLine()
        ]
    ]);
}

function getUserStatistics($pdo) {
    $stats = [];
    
    try {
        // Total users
        $stmt = $pdo->query("SELECT COUNT(*) FROM users");
        $stats['total'] = (int) $stmt->fetchColumn();
        
        // Daily active users (check if last_login column exists)
        $stmt = $pdo->query("SHOW COLUMNS FROM users LIKE 'last_login'");
        if ($stmt->rowCount() > 0) {
            $stmt = $pdo->query("SELECT COUNT(DISTINCT uuid) FROM users WHERE last_login >= DATE_SUB(NOW(), INTERVAL 1 DAY)");
            $stats['daily_active'] = (int) $stmt->fetchColumn();
        } else {
            // Fallback: use created_at for recent activity (users created in last day)
            $stmt = $pdo->query("SELECT COUNT(*) FROM users WHERE created_at >= DATE_SUB(NOW(), INTERVAL 1 DAY)");
            $stats['daily_active'] = (int) $stmt->fetchColumn();
        }
        
        // Users by group
        $stmt = $pdo->query("SELECT `group`, COUNT(*) as count FROM users GROUP BY `group`");
        $stats['by_group'] = [];
        while ($row = $stmt->fetch(PDO::FETCH_ASSOC)) {
            $stats['by_group'][$row['group']] = (int) $row['count'];
        }
        
        // User status
        $stmt = $pdo->query("SELECT 
            COUNT(*) as total,
            SUM(CASE WHEN locked = 0 THEN 1 ELSE 0 END) as active,
            SUM(CASE WHEN locked = 1 THEN 1 ELSE 0 END) as locked,
            SUM(CASE WHEN verified = 1 THEN 1 ELSE 0 END) as verified
        FROM users");
        $status = $stmt->fetch(PDO::FETCH_ASSOC);
        $stats['active'] = (int) $status['active'];
        $stats['locked'] = (int) $status['locked'];
        $stats['verified'] = (int) $status['verified'];
        
    } catch (Exception $e) {
        // Return fallback data if there's an error
        $stats = [
            'total' => 0,
            'daily_active' => 0,
            'by_group' => [],
            'active' => 0,
            'locked' => 0,
            'verified' => 0
        ];
    }
    
    return $stats;
}

function getUploadStatistics($pdo) {
    $stats = [];
    
    try {
        // Check if uploads table exists
        $stmt = $pdo->query("SHOW TABLES LIKE 'uploads'");
        if ($stmt->rowCount() == 0) {
            return [
                'total' => 0,
                'by_status' => ['approved' => 0, 'pending' => 0, 'flagged' => 0],
                'recent' => 0
            ];
        }
        
        // Total uploads
        $stmt = $pdo->query("SELECT COUNT(*) FROM uploads");
        $stats['total'] = (int) $stmt->fetchColumn();
        
        // Uploads by status (if status column exists)
        $stmt = $pdo->query("SHOW COLUMNS FROM uploads LIKE 'status'");
        if ($stmt->rowCount() > 0) {
            $stmt = $pdo->query("SELECT 
                COALESCE(status, 'approved') as status, 
                COUNT(*) as count 
            FROM uploads 
            GROUP BY COALESCE(status, 'approved')");
            $stats['by_status'] = [];
            while ($row = $stmt->fetch(PDO::FETCH_ASSOC)) {
                $stats['by_status'][$row['status']] = (int) $row['count'];
            }
        } else {
            // Default if no status column
            $stats['by_status'] = [
                'approved' => $stats['total'],
                'pending' => 0,
                'flagged' => 0
            ];
        }
        
        // Recent uploads (check if upload_date column exists)
        $stmt = $pdo->query("SHOW COLUMNS FROM uploads LIKE 'upload_date'");
        if ($stmt->rowCount() > 0) {
            $stmt = $pdo->query("SELECT COUNT(*) FROM uploads WHERE upload_date >= DATE_SUB(NOW(), INTERVAL 7 DAY)");
            $stats['recent'] = (int) $stmt->fetchColumn();
        } else {
            // Try created_at if upload_date doesn't exist
            $stmt = $pdo->query("SHOW COLUMNS FROM uploads LIKE 'created_at'");
            if ($stmt->rowCount() > 0) {
                $stmt = $pdo->query("SELECT COUNT(*) FROM uploads WHERE created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)");
                $stats['recent'] = (int) $stmt->fetchColumn();
            } else {
                $stats['recent'] = 0;
            }
        }
        
    } catch (Exception $e) {
        // If uploads table doesn't exist or has different structure
        $stats = [
            'total' => 0,
            'by_status' => ['approved' => 0, 'pending' => 0, 'flagged' => 0],
            'recent' => 0
        ];
    }
    
    return $stats;
}

function getNotesStatistics($pdo) {
    $stats = [];
    
    try {
        // Check if notes/community_notes table exists
        $stmt = $pdo->query("SHOW TABLES LIKE 'community_notes'");
        if ($stmt->rowCount() > 0) {
            $stmt = $pdo->query("SELECT COUNT(*) FROM community_notes");
            $stats['total'] = (int) $stmt->fetchColumn();
            
            // Recent notes (last 7 days)
            $stmt = $pdo->query("SELECT COUNT(*) FROM community_notes WHERE date >= DATE_SUB(NOW(), INTERVAL 7 DAY)");
            $stats['recent'] = (int) $stmt->fetchColumn();
        } else {
            $stats = ['total' => 0, 'recent' => 0];
        }
    } catch (Exception $e) {
        $stats = ['total' => 0, 'recent' => 0];
    }
    
    return $stats;
}

function getBannedStatistics($pdo) {
    $stats = [];
    
    try {
        // Check if banned table exists
        $stmt = $pdo->query("SHOW TABLES LIKE 'banned'");
        if ($stmt->rowCount() > 0) {
            // Total banned entries
            $stmt = $pdo->query("SELECT COUNT(*) FROM banned");
            $stats['total'] = (int) $stmt->fetchColumn();
            
            // Recent bans (last 7 days)
            $stmt = $pdo->query("SELECT COUNT(*) FROM banned WHERE date >= DATE_SUB(NOW(), INTERVAL 7 DAY)");
            $stats['recent'] = (int) $stmt->fetchColumn();
            
            // Count by type (IP vs Email)
            $stmt = $pdo->query("SELECT 
                SUM(CASE WHEN address REGEXP '^[0-9]+\\.[0-9]+\\.[0-9]+\\.[0-9]+$' THEN 1 ELSE 0 END) as ip_bans,
                SUM(CASE WHEN address REGEXP '^[0-9]+\\.[0-9]+\\.[0-9]+\\.[0-9]+$' THEN 0 ELSE 1 END) as email_bans
                FROM banned");
            $result = $stmt->fetch(PDO::FETCH_ASSOC);
            $stats['ip_bans'] = (int) ($result['ip_bans'] ?? 0);
            $stats['email_bans'] = (int) ($result['email_bans'] ?? 0);
        } else {
            $stats = ['total' => 0, 'recent' => 0, 'ip_bans' => 0, 'email_bans' => 0];
        }
    } catch (Exception $e) {
        $stats = ['total' => 0, 'recent' => 0, 'ip_bans' => 0, 'email_bans' => 0];
    }
    
    return $stats;
}

function getSystemStatistics($pdo) {
    $stats = [];
    
    // Database size
    try {
        $stmt = $pdo->query("SELECT 
            ROUND(SUM(data_length + index_length) / 1024 / 1024, 2) AS db_size_mb
        FROM information_schema.tables 
        WHERE table_schema = DATABASE()");
        $stats['database_size'] = $stmt->fetchColumn() . ' MB';
    } catch (Exception $e) {
        $stats['database_size'] = 'Unknown';
    }
    
    // Storage usage (simplified example)
    $stats['storage_used'] = 0;
    $stats['storage_total'] = 1000; // 1GB example
    
    return $stats;
}

function getUserGrowthData($pdo) {
    try {
        // Check if users table has created_at column
        $stmt = $pdo->query("SHOW COLUMNS FROM users LIKE 'created_at'");
        if ($stmt->rowCount() == 0) {
            return ['labels' => [], 'data' => []];
        }
        
        // Get user registration data for last 30 days
        $stmt = $pdo->query("SELECT 
            DATE(created_at) as date,
            COUNT(*) as count
        FROM users 
        WHERE created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)
        GROUP BY DATE(created_at)
        ORDER BY date");
        
        $labels = [];
        $data = [];
        
        while ($row = $stmt->fetch(PDO::FETCH_ASSOC)) {
            $labels[] = date('M d', strtotime($row['date']));
            $data[] = (int) $row['count'];
        }
        
        return [
            'labels' => $labels,
            'data' => $data
        ];
        
    } catch (Exception $e) {
        return [
            'labels' => [],
            'data' => []
        ];
    }
}

function getUploadActivityData($pdo) {
    try {
        // Check if uploads table exists
        $stmt = $pdo->query("SHOW TABLES LIKE 'uploads'");
        if ($stmt->rowCount() == 0) {
            return ['labels' => [], 'data' => []];
        }
        
        // Check which date column exists
        $dateColumn = null;
        $stmt = $pdo->query("SHOW COLUMNS FROM uploads LIKE 'upload_date'");
        if ($stmt->rowCount() > 0) {
            $dateColumn = 'upload_date';
        } else {
            $stmt = $pdo->query("SHOW COLUMNS FROM uploads LIKE 'created_at'");
            if ($stmt->rowCount() > 0) {
                $dateColumn = 'created_at';
            }
        }
        
        if (!$dateColumn) {
            return ['labels' => [], 'data' => []];
        }
        
        // Get upload data for last 14 days
        $stmt = $pdo->query("SELECT 
            DATE($dateColumn) as date,
            COUNT(*) as count
        FROM uploads 
        WHERE $dateColumn >= DATE_SUB(NOW(), INTERVAL 14 DAY)
        GROUP BY DATE($dateColumn)
        ORDER BY date");
        
        $labels = [];
        $data = [];
        
        while ($row = $stmt->fetch(PDO::FETCH_ASSOC)) {
            $labels[] = date('M d', strtotime($row['date']));
            $data[] = (int) $row['count'];
        }
        
        return [
            'labels' => $labels,
            'data' => $data
        ];
        
    } catch (Exception $e) {
        return [
            'labels' => [],
            'data' => []
        ];
    }
}