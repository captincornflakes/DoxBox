<?php
session_start();
require_once __DIR__ . '/database.php';
header('Content-Type: application/json');

if (!isset($_SESSION['uuid'])) {
    echo json_encode(['error' => 'Not authenticated']);
    exit;
}

$user_uuid = $_SESSION['uuid'];

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    // Check if requesting specific upload by UUID
    $upload_uuid = isset($_GET['uuid']) ? trim($_GET['uuid']) : null;
    
    if ($upload_uuid) {
        // Validate UUID format
        if (!preg_match('/^[a-zA-Z0-9]+-[a-zA-Z0-9]+-[a-zA-Z0-9]+$/', $upload_uuid)) {
            echo json_encode(['error' => 'Invalid UUID format']);
            exit;
        }
        
        // Retrieve specific upload by UUID (must belong to the user)
        $stmt = $pdo->prepare('SELECT * FROM uploads WHERE uuid = ? AND owner = ? LIMIT 1');
        $stmt->execute([$upload_uuid, $user_uuid]);
        $upload = $stmt->fetch(PDO::FETCH_ASSOC);
        
        if (!$upload) {
            echo json_encode(['error' => 'Upload not found or access denied']);
            exit;
        }
        
        // Process upload to decode JSON fields if needed
        if (isset($upload['images']) && is_string($upload['images'])) {
            $upload['images'] = json_decode($upload['images'], true) ?: [];
        }
        if (isset($upload['socials']) && is_string($upload['socials'])) {
            $upload['socials'] = json_decode($upload['socials'], true) ?: [];
        }
        if (isset($upload['review_record']) && is_string($upload['review_record'])) {
            $upload['review_record'] = json_decode($upload['review_record'], true) ?: [];
        }
        
        echo json_encode([
            'success' => true,
            'upload' => $upload
        ]);
        exit;
    }
    
    // Retrieve all uploads for the user's UUID
    // Sort by approved status (pending first: 0, then approved: 1), then by date DESC within each group
    $stmt = $pdo->prepare('SELECT * FROM uploads WHERE owner = ? ORDER BY approved DESC, date DESC');
    $stmt->execute([$user_uuid]);
    $uploads = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    // Process uploads to decode JSON fields if needed
    foreach ($uploads as &$upload) {
        if (isset($upload['images']) && is_string($upload['images'])) {
            $upload['images'] = json_decode($upload['images'], true) ?: [];
        }
        if (isset($upload['socials']) && is_string($upload['socials'])) {
            $upload['socials'] = json_decode($upload['socials'], true) ?: [];
        }
        if (isset($upload['review_record']) && is_string($upload['review_record'])) {
            $upload['review_record'] = json_decode($upload['review_record'], true) ?: [];
        }
    }
    
    echo json_encode([
        'success' => true,
        'uploads' => $uploads
    ]);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    // Update upload data
    $upload_uuid = isset($_POST['upload_uuid']) ? trim(htmlspecialchars($_POST['upload_uuid'], ENT_QUOTES, 'UTF-8')) : '';
    $name = isset($_POST['name']) ? trim(htmlspecialchars($_POST['name'], ENT_QUOTES, 'UTF-8')) : '';
    $email = isset($_POST['email']) ? trim(filter_var($_POST['email'], FILTER_SANITIZE_EMAIL)) : '';
    $city = isset($_POST['city']) ? trim(htmlspecialchars($_POST['city'], ENT_QUOTES, 'UTF-8')) : '';
    $state = isset($_POST['state']) ? trim(htmlspecialchars($_POST['state'], ENT_QUOTES, 'UTF-8')) : '';
    $notes = isset($_POST['notes']) ? trim(htmlspecialchars($_POST['notes'], ENT_QUOTES, 'UTF-8')) : '';
    $socials = isset($_POST['socials']) ? trim($_POST['socials']) : ''; // Don't HTML-escape JSON data
    
    // Validate required fields
    if (empty($upload_uuid) || !preg_match('/^[a-zA-Z0-9]+-[a-zA-Z0-9]+-[a-zA-Z0-9]+$/', $upload_uuid)) {
        echo json_encode(['error' => 'Valid Upload UUID is required']);
        exit;
    }
    
    // Validate email if provided
    if (!empty($email) && !filter_var($email, FILTER_VALIDATE_EMAIL)) {
        echo json_encode(['error' => 'Invalid email format']);
        exit;
    }
    
    // Validate field lengths
    if (strlen($name) > 255) {
        echo json_encode(['error' => 'Name too long (max 255 characters)']);
        exit;
    }
    if (strlen($city) > 100) {
        echo json_encode(['error' => 'City name too long (max 100 characters)']);
        exit;
    }
    if (strlen($state) > 100) {
        echo json_encode(['error' => 'State name too long (max 100 characters)']);
        exit;
    }
    if (strlen($notes) > 1000) {
        echo json_encode(['error' => 'Notes too long (max 1000 characters)']);
        exit;
    }
    
    // Verify the upload belongs to the current user
    $stmt = $pdo->prepare('SELECT owner FROM uploads WHERE uuid = ? LIMIT 1');
    $stmt->execute([$upload_uuid]);
    $upload = $stmt->fetch(PDO::FETCH_ASSOC);
    
    if (!$upload || $upload['owner'] !== $user_uuid) {
        echo json_encode(['error' => 'Upload not found or access denied']);
        exit;
    }
    
    // Process socials if provided as JSON
    $socials_array = [];
    if (!empty($socials)) {
        // Validate socials length
        if (strlen($socials) > 2000) {
            echo json_encode(['error' => 'Socials data too long (max 2000 characters)']);
            exit;
        }
        
        // Try to decode as JSON first (new format)
        $decoded_socials = json_decode($socials, true);
        if (json_last_error() === JSON_ERROR_NONE && is_array($decoded_socials)) {
            // New format: array of {platform, handle} objects
            foreach ($decoded_socials as $social) {
                if (is_array($social) && isset($social['platform']) && isset($social['handle'])) {
                    $platform = trim(htmlspecialchars($social['platform'], ENT_QUOTES, 'UTF-8'));
                    $handle = trim(htmlspecialchars($social['handle'], ENT_QUOTES, 'UTF-8'));
                    if (!empty($platform) && !empty($handle)) {
                        $socials_array[] = [
                            'platform' => $platform,
                            'handle' => $handle
                        ];
                    }
                }
            }
        } else {
            // Fallback: treat as line-separated text (old format)
            $socials_lines = explode('\n', $socials);
            foreach ($socials_lines as $social) {
                $social = trim(htmlspecialchars($social, ENT_QUOTES, 'UTF-8'));
                if (!empty($social)) {
                    $socials_array[] = [
                        'platform' => 'other',
                        'handle' => $social
                    ];
                }
            }
        }
        
        // Limit number of social entries
        if (count($socials_array) > 10) {
            echo json_encode(['error' => 'Too many social entries (max 10)']);
            exit;
        }
    }
    
    // Update the upload
    $stmt = $pdo->prepare('
        UPDATE uploads 
        SET name = ?, email = ?, city = ?, state = ?, notes = ?, socials = ?
        WHERE uuid = ? AND owner = ?
    ');
    
    $result = $stmt->execute([
        $name,
        $email, 
        $city,
        $state,
        $notes,
        json_encode($socials_array),
        $upload_uuid,
        $user_uuid
    ]);
    
    if ($result) {
        echo json_encode(['success' => true, 'message' => 'Upload updated successfully']);
    } else {
        echo json_encode(['error' => 'Failed to update upload']);
    }
    exit;
}

if ($_SERVER['REQUEST_METHOD'] === 'DELETE') {
    // Delete upload
    $input = json_decode(file_get_contents('php://input'), true);
    
    // Validate JSON input
    if (!is_array($input)) {
        echo json_encode(['error' => 'Invalid JSON input']);
        exit;
    }
    
    $upload_uuid = isset($input['upload_uuid']) ? trim(htmlspecialchars($input['upload_uuid'], ENT_QUOTES, 'UTF-8')) : '';
    
    // Validate required fields
    if (empty($upload_uuid) || !preg_match('/^[a-zA-Z0-9]+-[a-zA-Z0-9]+-[a-zA-Z0-9]+$/', $upload_uuid)) {
        echo json_encode(['error' => 'Valid Upload UUID is required']);
        exit;
    }
    
    // Verify the upload belongs to the current user
    $stmt = $pdo->prepare('SELECT owner, images FROM uploads WHERE uuid = ? LIMIT 1');
    $stmt->execute([$upload_uuid]);
    $upload = $stmt->fetch(PDO::FETCH_ASSOC);
    
    if (!$upload || $upload['owner'] !== $user_uuid) {
        echo json_encode(['error' => 'Upload not found or access denied']);
        exit;
    }
    
    // Delete associated image files
    if (!empty($upload['images'])) {
        $images = is_string($upload['images']) ? json_decode($upload['images'], true) : $upload['images'];
        if (is_array($images)) {
            foreach ($images as $image) {
                $file_path = __DIR__ . '/../../uploads/' . $image;
                if (file_exists($file_path)) {
                    unlink($file_path);
                }
            }
        }
    }
    
    // Delete the upload record
    $stmt = $pdo->prepare('DELETE FROM uploads WHERE uuid = ? AND owner = ?');
    $result = $stmt->execute([$upload_uuid, $user_uuid]);
    
    if ($result) {
        echo json_encode(['success' => true, 'message' => 'Upload deleted successfully']);
    } else {
        echo json_encode(['error' => 'Failed to delete upload']);
    }
    exit;
}

// If not GET, POST, or DELETE
http_response_code(405);
echo json_encode(['error' => 'Method not allowed']);
exit;