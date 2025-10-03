<?php
// get_upload.php: Return info for a specific upload by UUID
require_once __DIR__ . '/settings.php';
require_once __DIR__ . '/database.php';
require_once __DIR__ . '/helper.php';
header('Content-Type: application/json');

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    http_response_code(405);
    echo json_encode(['error' => 'Method not allowed']);
    exit;
}

$uuid = isset($_GET['uuid']) ? preg_replace('/[^A-Za-z0-9-]/', '', $_GET['uuid']) : '';
if (!$uuid) {
    echo json_encode(['error' => 'Missing or invalid uuid']);
    exit;
}

$stmt = $pdo->prepare('SELECT * FROM uploads WHERE uuid = ? AND approved = 1');
$stmt->execute([$uuid]);
$upload = $stmt->fetch(PDO::FETCH_ASSOC);
if (!$upload) {
    echo json_encode(['error' => 'Upload not found']);
    exit;
}

// Decode vote_record if present
if (isset($upload['vote_record'])) {
    $decoded = json_decode($upload['vote_record'], true);
    $upload['vote_record'] = is_array($decoded) ? $decoded : [];
}

// Decode images and socials if stored as JSON
if (isset($upload['images']) && is_string($upload['images'])) {
    $decoded = json_decode($upload['images'], true);
    $upload['images'] = is_array($decoded) ? $decoded : [];
}
if (isset($upload['socials']) && is_string($upload['socials'])) {
    $decoded = json_decode($upload['socials'], true);
    $upload['socials'] = is_array($decoded) ? $decoded : [];
}

echo json_encode(['success' => true, 'upload' => $upload]);
