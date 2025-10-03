<?php
// vote.php: Handle upvote/downvote actions for uploads
require_once __DIR__ . '/settings.php';
require_once __DIR__ . '/database.php';
require_once __DIR__ . '/helper.php';
session_start();
header('Content-Type: application/json');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['error' => 'Method not allowed']);
    exit;
}

$data = json_decode(file_get_contents('php://input'), true);
if (!isset($data['upload_uuid'], $data['vote_type'])) {
    echo json_encode(['error' => 'Missing required fields']);
    exit;
}

$upload_uuid = isset($data['upload_uuid']) ? preg_replace('/[^A-Za-z0-9-]/', '', $data['upload_uuid']) : '';
$vote_type = isset($data['vote_type']) ? strtolower(trim($data['vote_type'])) : '';

$user_id = null;
$ip = $_SERVER['REMOTE_ADDR'] ?? 'unknown';

if (!isset($_SESSION['uuid']) || !$_SESSION['uuid']) {
    echo json_encode(['error' => 'You must be logged in to vote.']);
    exit;
}
$user_id = $_SESSION['uuid'];

// Fetch upload (need uuid, reputation, and uploader uuid)
// Fetch upload (need uuid, reputation, and owner uuid)
$stmt = $pdo->prepare('SELECT uuid, upvotes, downvotes, vote_record, reputation, owner FROM uploads WHERE uuid = ?');
$stmt->execute([$upload_uuid]);
$upload = $stmt->fetch(PDO::FETCH_ASSOC);
if (!$upload) {
    echo json_encode(['error' => 'Upload not found.']);
    exit;
}

// Parse vote record
$vote_record = $upload['vote_record'] ? json_decode($upload['vote_record'], true) : [];
if (!is_array($vote_record)) { $vote_record = []; }

// Prevent double voting

// If user has already voted, handle vote change or removal
if (isset($vote_record[$user_id])) {
    $prev_vote = $vote_record[$user_id];
    $rep_delta = 0;
    if ($prev_vote === $vote_type) {
        // Clicking the same vote removes it
        unset($vote_record[$user_id]);
        if ($prev_vote === 'up' && $upload['upvotes'] > 0) {
            $upload['upvotes']--;
            $rep_delta -= isset($reputation_settings['positive_review']) ? (int)$reputation_settings['positive_review'] : 0;
        } elseif ($prev_vote === 'down' && $upload['downvotes'] > 0) {
            $upload['downvotes']--;
            $rep_delta += isset($reputation_settings['negative_review']) ? (int)$reputation_settings['negative_review'] : 0;
        }
        // Update DB
        $stmt = $pdo->prepare('UPDATE uploads SET upvotes = ?, downvotes = ?, vote_record = ?, reputation = reputation + ? WHERE uuid = ?');
        $stmt->execute([
            $upload['upvotes'],
            $upload['downvotes'],
            json_encode($vote_record),
            $rep_delta,
            $upload_uuid
        ]);
        // Update uploader's reputation (owner is user uuid)
        if (!empty($upload['owner']) && $rep_delta !== 0) {
            changeUserReputation($pdo, $upload['owner'], $rep_delta);
        }
        echo json_encode([
            'success' => true,
            'upvotes' => $upload['upvotes'],
            'downvotes' => $upload['downvotes'],
            'removed_vote' => $prev_vote
        ]);
        exit;
    } else {
        // Switching vote: remove previous, add new
        if ($prev_vote === 'up' && $upload['upvotes'] > 0) {
            $upload['upvotes']--;
            $rep_delta -= isset($reputation_settings['positive_review']) ? (int)$reputation_settings['positive_review'] : 0;
        } elseif ($prev_vote === 'down' && $upload['downvotes'] > 0) {
            $upload['downvotes']--;
            $rep_delta += isset($reputation_settings['negative_review']) ? (int)$reputation_settings['negative_review'] : 0;
        }
    // Now add the new vote below (fall through)
    }
}

// Update vote counts

$rep_delta = isset($rep_delta) ? $rep_delta : 0;
if ($vote_type === 'up') {
    $upload['upvotes']++;
    $vote_record[$user_id] = 'up';
    $rep_delta += isset($reputation_settings['positive_review']) ? (int)$reputation_settings['positive_review'] : 0;
} elseif ($vote_type === 'down') {
    $upload['downvotes']++;
    $vote_record[$user_id] = 'down';
    $rep_delta -= isset($reputation_settings['negative_review']) ? (int)$reputation_settings['negative_review'] : 0;
} else {
    echo json_encode(['error' => 'Invalid vote type.']);
    exit;
}


// Update DB
$stmt = $pdo->prepare('UPDATE uploads SET upvotes = ?, downvotes = ?, vote_record = ?, reputation = reputation + ? WHERE uuid = ?');
$stmt->execute([
    $upload['upvotes'],
    $upload['downvotes'],
    json_encode($vote_record),
    $rep_delta,
    $upload_uuid
]);
// Update uploader's reputation (owner is user uuid)
if (!empty($upload['owner']) && $rep_delta !== 0) {
    changeUserReputation($pdo, $upload['owner'], $rep_delta);
}

echo json_encode([
    'success' => true,
    'upvotes' => $upload['upvotes'],
    'downvotes' => $upload['downvotes']
]);
