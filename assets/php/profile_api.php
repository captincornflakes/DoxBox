<?php
// profile_api.php: Handle profile load, update, and delete
session_start();
require_once __DIR__ . '/database.php';
require_once __DIR__ . '/helper.php';
require_once __DIR__ . '/logs_api.php';

header('Content-Type: application/json');

if (!isset($_SESSION['uuid'])) {
    http_response_code(401);
    echo json_encode(['error' => 'Not authenticated']);
    exit;
}

$uuid = $_SESSION['uuid'];

switch ($_SERVER['REQUEST_METHOD']) {
    case 'GET':
        $stmt = $pdo->prepare('SELECT username, email, verified, reputation, created_at, verified_code FROM users WHERE uuid = ?');
        $stmt->execute([$uuid]);
        $user = $stmt->fetch();
        if ($user) {
            // Add a flag to indicate if verification code exists
            $user['has_verification_code'] = !empty($user['verified_code']);
            // Don't send the actual verification code to the client for security
            unset($user['verified_code']);
            echo json_encode($user);
        } else {
            http_response_code(404);
            echo json_encode(['error' => 'User not found']);
        }
        break;
    case 'POST':
        $data = json_decode(file_get_contents('php://input'), true);
        $fields = [];
        $params = [];
        if (isset($data['email'])) {
            $email = filter_var(trim($data['email']), FILTER_VALIDATE_EMAIL);
            if (!$email) {
                echo json_encode(['error' => 'Invalid email address.']);
                exit;
            }
            $fields[] = 'email = ?';
            $params[] = $email;
        }
        if (isset($data['username'])) {
            $username = trim($data['username']);
            if (!preg_match('/^[a-zA-Z0-9_\-\.]{3,50}$/', $username)) {
                echo json_encode(['error' => 'Invalid username.']);
                exit;
            }
            $fields[] = 'username = ?';
            $params[] = $username;
        }
        if (isset($data['password']) && strlen($data['password']) > 0) {
            $password = $data['password'];
            if (strlen($password) < 8) {
                echo json_encode(['error' => 'Password must be at least 8 characters.']);
                exit;
            }
            $fields[] = 'password = ?';
            $params[] = password_hash($password, PASSWORD_DEFAULT);
        }
        if (empty($fields)) {
            echo json_encode(['error' => 'No fields to update']);
            exit;
        }
        $params[] = $uuid;
        $sql = 'UPDATE users SET ' . implode(', ', $fields) . ' WHERE uuid = ?';
        $stmt = $pdo->prepare($sql);
        $stmt->execute($params);
        
        // Prepare detailed logging information
        $updatedFields = [];
        if (isset($data['email'])) $updatedFields[] = 'email';
        if (isset($data['username'])) $updatedFields[] = 'username';
        if (isset($data['password']) && strlen($data['password']) > 0) $updatedFields[] = 'password';
        
        $fieldsUpdated = implode(', ', $updatedFields);
        $ip = $_SERVER['REMOTE_ADDR'] ?? 'unknown';
        
        // Log to custom logger
        customLogger('User updated profile: ' . $uuid, 'INFO');
        
        // Log to centralized logging system
        writeLog('profile_updated', "User profile updated - fields: {$fieldsUpdated} from IP: {$ip}", $uuid, $uuid);
        
        echo json_encode(['success' => true]);
        break;
    case 'DELETE':
        $ip = $_SERVER['REMOTE_ADDR'] ?? 'unknown';
        
        $stmt = $pdo->prepare('DELETE FROM users WHERE uuid = ?');
        $stmt->execute([$uuid]);
        
        // Log to custom logger
        customLogger('User deleted profile: ' . $uuid, 'INFO');
        
        // Log to centralized logging system
        writeLog('profile_deleted', "User profile deleted from IP: {$ip}", $uuid, $uuid);
        
        session_destroy();
        echo json_encode(['success' => true]);
        break;
    default:
        http_response_code(405);
        echo json_encode(['error' => 'Method not allowed']);
}
