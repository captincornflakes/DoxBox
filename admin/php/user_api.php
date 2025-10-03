<?php
// admin/php/user_api.php - User management API endpoint
require_once __DIR__ . '/auth_check.php';
require_once __DIR__ . '/../../assets/php/database.php';
require_once __DIR__ . '/../../assets/php/helper.php';
require_once __DIR__ . '/../../assets/php/logs_api.php';

header('Content-Type: application/json');

// Only allow moderator+ access (moderator, admin, owner)
if (!$is_moderator) {
    http_response_code(403);
    echo json_encode(['success' => false, 'message' => 'Access denied']);
    exit;
}

try {
    $method = $_SERVER['REQUEST_METHOD'];
    $input = json_decode(file_get_contents('php://input'), true);
    
    switch ($method) {
        case 'GET':
            handleGetUsers();
            break;
            
        case 'POST':
            if (!$input || !isset($input['action'])) {
                throw new Exception('Invalid request - action required');
            }
            
            switch ($input['action']) {
                case 'update_user':
                    handleUpdateUser($input);
                    break;
                    
                case 'toggle_status':
                    handleToggleStatus($input);
                    break;
                    
                case 'change_group':
                    handleChangeGroup($input);
                    break;
                    
                case 'delete_user':
                    handleDeleteUser($input);
                    break;
                    
                case 'ban_user':
                    handleBanUser($input);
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

function handleGetUsers() {
    global $pdo, $admin_user_group;
    
    try {
        // Get pagination parameters
        $page = isset($_GET['page']) ? max(1, intval($_GET['page'])) : 1;
        $limit = isset($_GET['limit']) ? max(1, min(100, intval($_GET['limit']))) : 20;
        $offset = ($page - 1) * $limit;
        
        // Get search parameter
        $search = isset($_GET['search']) ? trim($_GET['search']) : '';
        
        // Get sorting parameters
        $sortBy = isset($_GET['sort_by']) ? $_GET['sort_by'] : 'created_at';
        $sortOrder = isset($_GET['sort_order']) && $_GET['sort_order'] === 'asc' ? 'ASC' : 'DESC';
        
        // Validate sort column
        $allowedSortColumns = ['id', 'username', 'email', 'group', 'reputation', 'locked', 'verified', 'can_upload', 'created_at'];
        if (!in_array($sortBy, $allowedSortColumns)) {
            $sortBy = 'created_at';
        }
        
        // Build WHERE clause for search and tier-based filtering
        $whereClause = '';
        $params = [];
        
        // Define tier hierarchy (users don't have admin access)
        $tierLevels = [
            'user' => 1,
            'moderator' => 2,
            'admin' => 3,
            'owner' => 4
        ];
        
        // Get current admin's tier level (minimum is moderator)
        $currentTier = $tierLevels[$admin_user_group] ?? 2;
        
        // Build tier filter - show users of lower tier + same tier
        $allowedGroups = [];
        foreach ($tierLevels as $group => $level) {
            if ($level < $currentTier) {
                $allowedGroups[] = $group;
            }
            // All tiers can see users of the same tier
            if ($level === $currentTier) {
                $allowedGroups[] = $group;
            }
        }
        
        $tierFilter = '';
        if (!empty($allowedGroups)) {
            $placeholders = str_repeat('?,', count($allowedGroups) - 1) . '?';
            $tierFilter = "`group` IN ($placeholders)";
            $params = array_merge($params, $allowedGroups);
        } else {
            // Fallback: if no groups are allowed, something went wrong - show no users
            $tierFilter = "1 = 0"; // This will return no results
        }
        
        // Combine search and tier filters
        if (!empty($search) && !empty($tierFilter)) {
            $whereClause = "WHERE $tierFilter AND (username LIKE ? OR email LIKE ? OR `group` LIKE ?)";
            $searchTerm = "%{$search}%";
            $params = array_merge($params, [$searchTerm, $searchTerm, $searchTerm]);
        } elseif (!empty($search)) {
            $whereClause = 'WHERE (username LIKE ? OR email LIKE ? OR `group` LIKE ?)';
            $searchTerm = "%{$search}%";
            $params = [$searchTerm, $searchTerm, $searchTerm];
        } elseif (!empty($tierFilter)) {
            $whereClause = "WHERE $tierFilter";
        }
        
        // Get total count
        $countSql = "SELECT COUNT(*) FROM users $whereClause";
        $countStmt = $pdo->prepare($countSql);
        $countStmt->execute($params);
        $totalUsers = $countStmt->fetchColumn();
        
        // Handle special case for 'group' column which needs backticks
        $orderByColumn = $sortBy === 'group' ? '`group`' : $sortBy;
        
        // Get users with pagination
        $sql = "SELECT 
                    id,
                    uuid, 
                    username, 
                    email, 
                    `group`, 
                    reputation, 
                    locked, 
                    verified, 
                    can_upload,
                    created_at 
                FROM users 
                $whereClause 
                ORDER BY $orderByColumn $sortOrder 
                LIMIT $limit OFFSET $offset";
        
        $stmt = $pdo->prepare($sql);
        $stmt->execute($params);
        $users = $stmt->fetchAll(PDO::FETCH_ASSOC);
        
        // Convert boolean fields to proper booleans
        foreach ($users as &$user) {
            $user['locked'] = (bool) $user['locked'];
            $user['verified'] = (bool) $user['verified'];
            $user['can_upload'] = (bool) $user['can_upload'];
        }
        
        // Get user statistics
        $stats = getUserStats($pdo);
        
        echo json_encode([
            'success' => true,
            'users' => $users,
            'pagination' => [
                'current_page' => $page,
                'total_pages' => ceil($totalUsers / $limit),
                'total_users' => $totalUsers,
                'per_page' => $limit
            ],
            'stats' => $stats
        ]);
        
    } catch (Exception $e) {
        throw new Exception('Failed to fetch users: ' . $e->getMessage());
    }
}

function handleUpdateUser($input) {
    global $pdo, $admin_user_group, $admin_user_uuid;
    
    if (!isset($input['user_id']) || !isset($input['updates'])) {
        throw new Exception('User ID and updates are required');
    }
    
    $userId = $input['user_id'];
    $updates = $input['updates'];
    
    // Get the target user
    $user = getUser($userId);
    if (!$user) {
        throw new Exception('User not found');
    }
    
    // Permission checks
    checkUserModificationPermissions($user, $admin_user_group, $admin_user_uuid);
    
    try {
        $pdo->beginTransaction();
        
        // Build update query
        $updateFields = [];
        $params = [];
        
        // Allow updating specific fields
        $allowedFields = ['username', 'email', 'group', 'reputation', 'locked', 'verified', 'can_upload'];
        
        foreach ($updates as $field => $value) {
            if (in_array($field, $allowedFields)) {
                $updateFields[] = "`$field` = ?";
                $params[] = $value;
            }
        }
        
        if (empty($updateFields)) {
            throw new Exception('No valid fields to update');
        }
        
        $params[] = $userId;
        $sql = "UPDATE users SET " . implode(', ', $updateFields) . " WHERE uuid = ?";
        
        $stmt = $pdo->prepare($sql);
        $stmt->execute($params);
        
        $pdo->commit();
        
        // Log the action
        logUserAction('update', $userId, $updates);
        
        echo json_encode([
            'success' => true,
            'message' => 'User updated successfully'
        ]);
        
    } catch (Exception $e) {
        $pdo->rollBack();
        throw new Exception('Failed to update user: ' . $e->getMessage());
    }
}

function handleToggleStatus($input) {
    global $pdo, $admin_user_group, $admin_user_uuid;
    
    if (!isset($input['user_id'])) {
        throw new Exception('User ID is required');
    }
    
    $userId = $input['user_id'];
    
    // Get the target user
    $user = getUser($userId);
    if (!$user) {
        throw new Exception('User not found');
    }
    
    // Permission checks
    checkUserModificationPermissions($user, $admin_user_group, $admin_user_uuid);
    
    try {
        $newStatus = $user['locked'] ? 0 : 1;
        $action = $newStatus ? 'locked' : 'unlocked';
        
        $stmt = $pdo->prepare("UPDATE users SET locked = ? WHERE uuid = ?");
        $stmt->execute([$newStatus, $userId]);
        
        // Log the action
        logUserAction($action, $userId, ['locked' => $newStatus]);
        
        echo json_encode([
            'success' => true,
            'message' => "User {$action} successfully",
            'new_status' => (bool) $newStatus
        ]);
        
    } catch (Exception $e) {
        throw new Exception('Failed to toggle user status: ' . $e->getMessage());
    }
}

function handleChangeGroup($input) {
    global $pdo, $admin_user_group, $admin_user_uuid;
    
    if (!isset($input['user_id']) || !isset($input['new_group'])) {
        throw new Exception('User ID and new group are required');
    }
    
    $userId = $input['user_id'];
    $newGroup = $input['new_group'];
    
    // Validate new group
    $validGroups = ['user', 'moderator', 'admin', 'owner'];
    if (!in_array($newGroup, $validGroups)) {
        throw new Exception('Invalid group specified');
    }
    
    // Get the target user
    $user = getUser($userId);
    if (!$user) {
        throw new Exception('User not found');
    }
    
    // Permission checks
    checkUserModificationPermissions($user, $admin_user_group, $admin_user_uuid);
    
    // Additional permission check for group changes
    if ($newGroup === 'owner' && $admin_user_group !== 'owner') {
        throw new Exception('Only owners can promote users to owner');
    }
    
    if ($newGroup === 'admin' && !in_array($admin_user_group, ['admin', 'owner'])) {
        throw new Exception('Insufficient permissions to promote to admin');
    }
    
    try {
        $stmt = $pdo->prepare("UPDATE users SET `group` = ? WHERE uuid = ?");
        $stmt->execute([$newGroup, $userId]);
        
        // Log the action
        logUserAction('group_change', $userId, [
            'old_group' => $user['group'],
            'new_group' => $newGroup
        ]);
        
        echo json_encode([
            'success' => true,
            'message' => "User group changed to {$newGroup} successfully",
            'new_group' => $newGroup
        ]);
        
    } catch (Exception $e) {
        throw new Exception('Failed to change user group: ' . $e->getMessage());
    }
}

function handleDeleteUser($input) {
    global $pdo, $admin_user_group, $admin_user_uuid;
    
    if (!isset($input['user_id'])) {
        throw new Exception('User ID is required');
    }
    
    $userId = $input['user_id'];
    
    // Get the target user
    $user = getUser($userId);
    if (!$user) {
        throw new Exception('User not found');
    }
    
    // Permission checks
    checkUserModificationPermissions($user, $admin_user_group, $admin_user_uuid);
    
    // Additional checks for deletion
    if ($user['group'] === 'owner') {
        throw new Exception('Owner accounts cannot be deleted');
    }
    
    if ($user['group'] === 'admin' && $admin_user_group !== 'owner') {
        throw new Exception('Only owners can delete admin accounts');
    }
    
    try {
        $pdo->beginTransaction();
        
        // Get user data for logging before deletion
        $userData = [
            'username' => $user['username'],
            'email' => $user['email'],
            'group' => $user['group']
        ];
        
        // Delete related data first (maintain referential integrity)
        $stmt = $pdo->prepare("DELETE FROM uploads WHERE owner = ?");
        $stmt->execute([$userId]);
        
        // Delete user votes if votes table exists
        try {
            $stmt = $pdo->prepare("DELETE FROM votes WHERE user_uuid = ?");
            $stmt->execute([$userId]);
        } catch (Exception $e) {
            // Votes table might not exist, continue
        }
        
        // Delete the user
        $stmt = $pdo->prepare("DELETE FROM users WHERE uuid = ?");
        $stmt->execute([$userId]);
        
        if ($stmt->rowCount() === 0) {
            throw new Exception('User not found or already deleted');
        }
        
        $pdo->commit();
        
        // Log the deletion
        logUserAction('delete', $userId, $userData);
        
        echo json_encode([
            'success' => true,
            'message' => 'User deleted successfully'
        ]);
        
    } catch (Exception $e) {
        $pdo->rollBack();
        throw new Exception('Failed to delete user: ' . $e->getMessage());
    }
}

function getUser($userId) {
    global $pdo;
    
    $stmt = $pdo->prepare("SELECT * FROM users WHERE uuid = ?");
    $stmt->execute([$userId]);
    return $stmt->fetch(PDO::FETCH_ASSOC);
}

function checkUserModificationPermissions($targetUser, $adminGroup, $adminUuid) {
    // Can't modify yourself through this API
    if ($targetUser['uuid'] === $adminUuid) {
        throw new Exception('Cannot modify your own account through this API');
    }
    
    // Define tier hierarchy (higher number = higher tier, users don't access admin)
    $tierHierarchy = [
        'user' => 1,
        'moderator' => 2,
        'admin' => 3,
        'owner' => 4
    ];
    
    $adminTier = $tierHierarchy[$adminGroup] ?? 2; // Default to moderator minimum
    $targetTier = $tierHierarchy[$targetUser['group']] ?? 0;
    
    // Users can modify users of lower tiers or same tier
    if ($adminTier < $targetTier) {
        throw new Exception("Insufficient permissions: {$adminGroup}s can only modify users of same or lower tiers (cannot modify {$targetUser['group']}s)");
    }
}

function getUserStats($pdo) {
    try {
        $stats = [];
        
        // Total users
        $stmt = $pdo->query("SELECT COUNT(*) FROM users");
        $stats['total'] = (int) $stmt->fetchColumn();
        
        // Active users (not locked)
        $stmt = $pdo->query("SELECT COUNT(*) FROM users WHERE locked = 0");
        $stats['active'] = (int) $stmt->fetchColumn();
        
        // Locked users
        $stmt = $pdo->query("SELECT COUNT(*) FROM users WHERE locked = 1");
        $stats['locked'] = (int) $stmt->fetchColumn();
        
        // Verified users
        $stmt = $pdo->query("SELECT COUNT(*) FROM users WHERE verified = 1");
        $stats['verified'] = (int) $stmt->fetchColumn();
        
        // Users by group
        $stmt = $pdo->query("SELECT `group`, COUNT(*) as count FROM users GROUP BY `group`");
        $stats['by_group'] = [];
        while ($row = $stmt->fetch(PDO::FETCH_ASSOC)) {
            $stats['by_group'][$row['group']] = (int) $row['count'];
        }
        
        return $stats;
        
    } catch (Exception $e) {
        // Return empty stats if query fails
        return [
            'total' => 0,
            'active' => 0,
            'locked' => 0,
            'verified' => 0,
            'by_group' => []
        ];
    }
}

function handleBanUser($input) {
    global $pdo, $admin_user_uuid;
    
    try {
        // Validate input
        if (!isset($input['user_id']) || !isset($input['reason'])) {
            throw new Exception('User ID and reason are required');
        }
        
        $userId = intval($input['user_id']);
        $reason = trim($input['reason']);
        
        if ($userId <= 0) {
            throw new Exception('Invalid user ID');
        }
        
        if (empty($reason)) {
            throw new Exception('Ban reason is required');
        }
        
        // Get user details for banning
        $userStmt = $pdo->prepare("SELECT id, uuid, username, email FROM users WHERE id = ?");
        $userStmt->execute([$userId]);
        $user = $userStmt->fetch(PDO::FETCH_ASSOC);
        
        if (!$user) {
            throw new Exception('User not found');
        }
        
        // Check if email is already banned
        $checkBanStmt = $pdo->prepare("SELECT id FROM banned WHERE email = ?");
        $checkBanStmt->execute([$user['email']]);
        
        if ($checkBanStmt->fetch()) {
            throw new Exception('User email is already banned');
        }
        
        // Add user email to banned table
        $banStmt = $pdo->prepare("INSERT INTO banned (address, email, notes, date, executor_uuid) VALUES (?, ?, ?, NOW(), ?)");
        $banStmt->execute([
            $user['email'], // Use email as address for user bans
            $user['email'],
            $reason,
            $admin_user_uuid
        ]);
        
        $banId = $pdo->lastInsertId();
        
        // Optional: Lock the user account as well
        $lockStmt = $pdo->prepare("UPDATE users SET locked = 1 WHERE id = ?");
        $lockStmt->execute([$userId]);
        
        // Log the ban action
        $logNote = "Banned user {$user['username']} ({$user['email']}) - Reason: {$reason}";
        writeLog('user_banned', $logNote, $user['uuid'], $admin_user_uuid);
        
        echo json_encode([
            'success' => true,
            'message' => 'User banned successfully',
            'banned_user' => [
                'id' => $user['id'],
                'username' => $user['username'],
                'email' => $user['email']
            ],
            'ban_id' => $banId
        ]);
        
    } catch (Exception $e) {
        throw new Exception('Failed to ban user: ' . $e->getMessage());
    }
}

function logUserAction($action, $targetUserUuid, $details = '') {
    global $admin_user_uuid;
    
    try {
        // Create a descriptive note for the log
        $note = is_array($details) ? json_encode($details) : (string)$details;
        
        // Use the centralized logging system
        writeLog($action, $note, $targetUserUuid, $admin_user_uuid);
    } catch (Exception $e) {
        // Log the error but don't fail the main operation
        error_log("Failed to log user action: " . $e->getMessage());
    }
}