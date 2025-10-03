<?php
// upload_handler.php: Handles image upload and database record
session_start();
require_once __DIR__ . '/settings.php';
require_once __DIR__ . '/database.php';
require_once __DIR__ . '/helper.php';
require_once __DIR__ . '/logs_api.php';

header('Content-Type: application/json');

if (!isset($_SESSION['uuid'])) {
    http_response_code(401);
    echo json_encode(['error' => 'Not authenticated']);
    exit;
}

$user_reputation = isset($_SESSION['reputation']) ? (int)$_SESSION['reputation'] : 0;
$min_reputation = isset($reputation_settings['points_needed_to_upload']) ? (int)$reputation_settings['points_needed_to_upload'] : 0;
if ($user_reputation < $min_reputation) {
    http_response_code(403);
    echo json_encode(['error' => 'You do not have enough reputation to upload.']);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['error' => 'Method not allowed']);
    exit;
}


// Validate and process multiple files
if (!isset($_FILES['images']) || !isset($_FILES['images']['name']) || !is_array($_FILES['images']['name'])) {
    echo json_encode(['error' => 'No images uploaded or upload error.']);
    exit;
}


$uploadDir = __DIR__ . '/../../uploads';
if (!is_dir($uploadDir)) {
    mkdir($uploadDir, 0777, true);
}
$thumbDir = $uploadDir . '/thumbnail';
if (!is_dir($thumbDir)) {
    mkdir($thumbDir, 0777, true);
}

// Use a single uuid for the upload record
$upload_uuid = generateCustomUuid('uploads', $pdo);
$filenames = [];
for ($i = 0, $n = 1; $i < count($_FILES['images']['name']); $i++) {
    if ($_FILES['images']['error'][$i] !== UPLOAD_ERR_OK) {
        continue; // skip errored files
    }
    $ext = strtolower(pathinfo($_FILES['images']['name'][$i], PATHINFO_EXTENSION));
    if (!in_array($ext, $allowed_types)) {
        continue;
    }
    if ($_FILES['images']['size'][$i] > $max_upload_size) {
        continue;
    }
    $filename = $upload_uuid . '-' . $n . '.' . $ext;
    $targetPath = $uploadDir . '/' . $filename;
    if (move_uploaded_file($_FILES['images']['tmp_name'][$i], $targetPath)) {
        // Resize to max 400px height
        resizeImageMaxHeight($targetPath, 400);
        // Generate thumbnail (max 100px height)
        $thumbPath = $thumbDir . '/' . $filename;
        generateThumbnail($targetPath, $thumbPath, 100);
        $filenames[] = $filename;
        $n++;
    }
}

if (empty($filenames)) {
    echo json_encode(['error' => 'No valid images uploaded.']);
    exit;
}

$name = isset($_POST['name']) ? sanitizeString($_POST['name']) : $filenames[0];
$imagesJson = json_encode($filenames);


// Gather additional fields

$uploader = $_SERVER['REMOTE_ADDR'] ?? 'unknown';
$owner = $_SESSION['uuid'];
$approved = 0;
$reputation = 0;
$city = isset($_POST['city']) ? sanitizeString($_POST['city']) : null;
$state = isset($_POST['state']) ? sanitizeString($_POST['state']) : null;
$email = isset($_POST['email']) ? sanitizeEmail($_POST['email']) : null;
$socials = null;
if (isset($_POST['socials']) && trim($_POST['socials']) !== '') {
    $decoded_socials = json_decode($_POST['socials'], true);
    if (json_last_error() === JSON_ERROR_NONE && is_array($decoded_socials)) {
        // Process new format: array of {platform, handle} objects
        $processed_socials = [];
        foreach ($decoded_socials as $social) {
            if (is_array($social) && isset($social['platform']) && isset($social['handle'])) {
                $platform = sanitizeString($social['platform']);
                $handle = sanitizeString($social['handle']);
                if (!empty($platform) && !empty($handle)) {
                    $processed_socials[] = [
                        'platform' => $platform,
                        'handle' => $handle
                    ];
                }
            }
        }
        if (!empty($processed_socials)) {
            $socials = json_encode($processed_socials);
        }
    } else {
        echo json_encode(['error' => 'Invalid socials JSON.']);
        exit;
    }
}
$notes = isset($_POST['notes']) ? sanitizeString($_POST['notes']) : null;
$date = function_exists('getCleanDate') ? getCleanDate() : date('Y-m-d H:i:s');


// Add record to uploads table (now with owner and ip_address)

$stmt = $pdo->prepare('INSERT INTO uploads (uuid, uploader, owner, approved, reputation, images, name, city, state, email, socials, notes, date, flagged) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)');
$stmt->execute([
    $upload_uuid,
    $uploader,
    $owner,
    $approved,
    $reputation,
    $imagesJson,
    $name,
    $city,
    $state,
    $email,
    $socials,
    $notes,
    $date,
]);

// Log the successful upload
$imageCount = count($filenames);
$imageList = implode(', ', $filenames);
writeLog('file_uploaded', "Upload '{$name}' - {$imageCount} image(s): {$imageList} from IP: {$uploader}", $upload_uuid, $owner);

// Update user reputation for upload
if (isset($reputation_settings['upload'])) {
    changeUserReputation($pdo, $owner, (int)$reputation_settings['upload']);
    // Optionally update session value if this user is the current session
    if ($_SESSION['uuid'] === $owner) {
        $_SESSION['reputation'] += (int)$reputation_settings['upload'];
    }
}

echo json_encode(['success' => true, 'message' => 'Upload successful! Once reviewed, your post will show in the gallery.', 'filenames' => $filenames]);
