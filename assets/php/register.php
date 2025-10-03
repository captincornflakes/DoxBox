<?php
// register.php: Register a new user
require_once __DIR__ . '/database.php';
require_once __DIR__ . '/helper.php';
require_once __DIR__ . '/settings.php';
require_once __DIR__ . '/logs_api.php';

header('Content-Type: application/json');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['error' => 'Method not allowed']);
    exit;
}

if (isset($allow_register) && !$allow_register) {
    echo json_encode(['error' => 'Registration is currently disabled.']);
    exit;
}

$data = json_decode(file_get_contents('php://input'), true);
if (!isset($data['username'], $data['email'], $data['password'])) {
    echo json_encode(['error' => 'Missing required fields']);
    exit;
}

$username = trim($data['username']);
$email = filter_var(trim($data['email']), FILTER_VALIDATE_EMAIL);
$password = $data['password'];
if (!$email) {
    echo json_encode(['error' => 'Invalid email address.']);
    exit;
}
if (!preg_match('/^[a-zA-Z0-9_\-\.]{3,50}$/', $username)) {
    echo json_encode(['error' => 'Invalid username.']);
    exit;
}
if (strlen($password) < 8) {
    echo json_encode(['error' => 'Password must be at least 8 characters.']);
    exit;
}

$uuid = generateCustomUuid('users', $pdo);
$passwordHash = password_hash($password, PASSWORD_DEFAULT);
$verificationCode = generateVerificationCode();
// Check for duplicate username or email
$check = $pdo->prepare('SELECT COUNT(*) FROM users WHERE username = ? OR email = ?');
$check->execute([$username, $email]);
if ($check->fetchColumn() > 0) {
    echo json_encode(['error' => 'Username or email already exists.']);
    exit;
}
$stmt = $pdo->prepare('INSERT INTO users (uuid, username, email, password, locked, verified, verified_code, reputation) VALUES (?, ?, ?, ?, 0, 0, ?, 0)');
try {
    $stmt->execute([$uuid, $username, $email, $passwordHash, $verificationCode]);
    $ip = $_SERVER['REMOTE_ADDR'] ?? 'unknown';
    
    // Log to custom logger
    customLogger('User registered: ' . $username . ' (' . $email . ') from IP: ' . $ip, 'INFO');
    
    // Log to centralized logging system
    writeLog('user_registered', "User '{$username}' registered with email '{$email}' from IP: {$ip}", $uuid, $ip);
    
    echo json_encode(['success' => true]);
} catch (PDOException $e) {
    echo json_encode(['error' => $e->getMessage()]);
}
