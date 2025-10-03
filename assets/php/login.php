<?php
// login.php: User login
session_start();
require_once __DIR__ . '/database.php';
require_once __DIR__ . '/helper.php';
require_once __DIR__ . '/settings.php';
require_once __DIR__ . '/logs_api.php';

header('Content-Type: application/json');

if (isset($allow_login) && !$allow_login) {
    echo json_encode(['error' => 'Login is currently disabled.']);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['error' => 'Method not allowed']);
    exit;
}

$data = json_decode(file_get_contents('php://input'), true);
if (!isset($data['username'], $data['password'])) {
    echo json_encode(['error' => 'Missing required fields']);
    exit;
}

$stmt = $pdo->prepare('SELECT uuid, password, locked, reputation, `group` FROM users WHERE username = ?');
$stmt->execute([$data['username']]);
$user = $stmt->fetch();
if ($user && password_verify($data['password'], $user['password'])) {
    if (!empty($user['locked'])) {
        echo json_encode(['error' => 'Account is locked. Please contact support.']);
        exit;
    }
    $_SESSION['uuid'] = $user['uuid'];
    $_SESSION['reputation'] = isset($user['reputation']) ? (int)$user['reputation'] : 0;
    $_SESSION['group'] = isset($user['group']) ? $user['group'] : 'user';
    $ip = $_SERVER['REMOTE_ADDR'] ?? 'unknown';
    
    // Log to custom logger
    customLogger('User logged in: ' . $data['username'] . ' from IP: ' . $ip, 'INFO');
    
    // Log successful login to centralized logging system
    writeLog('user_login_success', "User '{$data['username']}' logged in successfully from IP: {$ip}", $user['uuid'], $user['uuid']);
    
    echo json_encode(['success' => true]);
} else {
    $ip = $_SERVER['REMOTE_ADDR'] ?? 'unknown';
    
    // Log failed login attempt to centralized logging system
    writeLog('user_login_failed', "Failed login attempt for username '{$data['username']}' from IP: {$ip}", null, $ip);
    
    echo json_encode(['error' => 'Invalid credentials']);
}
