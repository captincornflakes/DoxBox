<?php
// community_notes_api.php: API for retrieving and submitting community notes
session_start();

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST');
header('Access-Control-Allow-Headers: Content-Type');

require_once __DIR__ . '/settings.php';
require_once __DIR__ . '/database.php';
require_once __DIR__ . '/helper.php';
require_once __DIR__ . '/logs_api.php';

// Route to appropriate function based on request method
switch ($_SERVER['REQUEST_METHOD']) {
    case 'GET':
        getCommunityNotes();
        break;
    case 'POST':
        submitCommunityNote();
        break;
    default:
        http_response_code(405);
        echo json_encode(['success' => false, 'error' => 'Method not allowed']);
        exit;
}

// Function to get approved community notes for a given UUID
function getCommunityNotes() {
    global $pdo;
    
    // Get UUID parameter
    $uuid = $_GET['uuid'] ?? '';

    if (empty($uuid)) {
        http_response_code(400);
        echo json_encode(['success' => false, 'error' => 'UUID parameter is required']);
        exit;
    }

    // Validate UUID format (custom format: 4-4-4 characters)
    if (!preg_match('/^[A-Za-z0-9]{4}-[A-Za-z0-9]{4}-[A-Za-z0-9]{4}$/', $uuid)) {
        http_response_code(400);
        echo json_encode(['success' => false, 'error' => 'Invalid UUID format']);
        exit;
    }

    try {
        // First verify the upload exists
        $uploadCheck = $pdo->prepare("SELECT COUNT(*) FROM uploads WHERE uuid = ?");
        $uploadCheck->execute([$uuid]);
        
        if ($uploadCheck->fetchColumn() == 0) {
            http_response_code(404);
            echo json_encode(['success' => false, 'error' => 'Upload not found']);
            exit;
        }

        // Get approved community notes for the upload
        $stmt = $pdo->prepare("
            SELECT 
                id,
                date,
                note
            FROM community_notes 
            WHERE uuid = ? AND status = 'approved'
            ORDER BY date DESC
        ");
        
        $stmt->execute([$uuid]);
        $notes = $stmt->fetchAll(PDO::FETCH_ASSOC);

        // Format the response
        $response = [
            'success' => true,
            'upload_uuid' => $uuid,
            'notes_count' => count($notes),
            'notes' => $notes
        ];

        echo json_encode($response, JSON_PRETTY_PRINT);

    } catch (PDOException $e) {
        http_response_code(500);
        echo json_encode([
            'success' => false, 
            'error' => 'Database error occurred'
        ]);
        error_log("Community Notes API Error: " . $e->getMessage());
    }
}

// Function to submit a new community note
function submitCommunityNote() {
    global $pdo;
    
    // Get JSON input
    $input = json_decode(file_get_contents('php://input'), true);
    
    if (!$input) {
        http_response_code(400);
        echo json_encode(['success' => false, 'error' => 'Invalid JSON input']);
        exit;
    }

    // Required fields
    $uuid = $input['uuid'] ?? '';
    $note = $input['note'] ?? '';
    
    // Validation
    if (empty($uuid)) {
        http_response_code(400);
        echo json_encode(['success' => false, 'error' => 'UUID is required']);
        exit;
    }
    
    if (empty($note)) {
        http_response_code(400);
        echo json_encode(['success' => false, 'error' => 'Note content is required']);
        exit;
    }

    // Validate UUID format (custom format: 4-4-4 characters)
    if (!preg_match('/^[A-Za-z0-9]{4}-[A-Za-z0-9]{4}-[A-Za-z0-9]{4}$/', $uuid)) {
        http_response_code(400);
        echo json_encode(['success' => false, 'error' => 'Invalid UUID format']);
        exit;
    }
    
    // Validate note length
    if (strlen($note) > 1000) {
        http_response_code(400);
        echo json_encode(['success' => false, 'error' => 'Note too long (max 1000 characters)']);
        exit;
    }

    // Get user's IP address
    $ip_address = $_SERVER['REMOTE_ADDR'] ?? '127.0.0.1';

    try {
        // First verify the upload exists
        $uploadCheck = $pdo->prepare("SELECT COUNT(*) FROM uploads WHERE uuid = ?");
        $uploadCheck->execute([$uuid]);
        
        if ($uploadCheck->fetchColumn() == 0) {
            http_response_code(404);
            echo json_encode(['success' => false, 'error' => 'Upload not found']);
            exit;
        }

        // Insert the community note
        $stmt = $pdo->prepare("
            INSERT INTO community_notes (uuid, ip_address, note, status, date) 
            VALUES (?, ?, ?, 'pending', NOW())
        ");
        
        $stmt->execute([$uuid, $ip_address, $note]);
        $noteId = $pdo->lastInsertId();

        // Log the community note submission
        $notePreview = substr($note, 0, 25);
        if (strlen($note) > 25) {
            $notePreview .= '...';
        }
        
        // Use session UUID if available, otherwise use IP address as executor
        $executor_uuid = isset($_SESSION['uuid']) ? $_SESSION['uuid'] : $ip_address;
        
        writeLog('community_note_submitted', "\"{$notePreview}\" for upload {$uuid}", $uuid, $executor_uuid);

        // Success response
        echo json_encode([
            'success' => true,
            'message' => 'Community note submitted successfully',
            'note_id' => $noteId,
            'status' => 'pending'
        ]);

    } catch (PDOException $e) {
        http_response_code(500);
        echo json_encode([
            'success' => false, 
            'error' => 'Database error occurred'
        ]);
        error_log("Community Notes Submit Error: " . $e->getMessage());
    }
}
?>