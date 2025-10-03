<?php
session_start();
// get_pending_uploads.php: Return uploads where approved = 0 and uploader is not the current user
require_once __DIR__ . '/settings.php';
require_once __DIR__ . '/database.php';
require_once __DIR__ . '/helper.php';
header('Content-Type: application/json');

if (!isset($_SESSION['uuid'])) {
    echo json_encode(['error' => 'Not authenticated']);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $current_uuid = $_SESSION['uuid'];
    // Always set reviewing_upload_uuid to the next available upload
    $stmt = $pdo->prepare('SELECT * FROM uploads WHERE approved = 0 AND owner != ? ORDER BY RAND()');
    $stmt->execute([$current_uuid]);
    $uploads = $stmt->fetchAll(PDO::FETCH_ASSOC);
    // Only include selected fields in the response
    $filtered_uploads = [];
    foreach ($uploads as $upload) {
        $reviewed = false;
        $review_record = isset($upload['review_record']) ? (is_array(json_decode($upload['review_record'], true)) ? json_decode($upload['review_record'], true) : []) : [];
        foreach ($review_record as $r) {
            if (isset($r['uuid']) && $r['uuid'] === $current_uuid) {
                $reviewed = true;
                break;
            }
        }
        if ($reviewed) {
            continue;
        }
        // Set session for reviewing uuid and limit to 1
        $_SESSION['reviewing_upload_uuid'] = $upload['uuid'];
        $filtered_uploads[] = [
            'name' => $upload['name'] ?? '',
            'city' => $upload['city'] ?? '',
            'state' => $upload['state'] ?? '',
            'email' => $upload['email'] ?? '',
            'date' => $upload['date'] ?? '',
            'notes' => $upload['notes'] ?? '',
            'images' => isset($upload['images']) ? (is_array($upload['images']) ? $upload['images'] : (json_decode($upload['images'], true) ?: [])) : [],
            'socials' => isset($upload['socials']) ? (is_array($upload['socials']) ? $upload['socials'] : (json_decode($upload['socials'], true) ?: [])) : [],
            'review_record' => $review_record,
        ];
        // Only allow one at a time
        break;
    }
    echo json_encode([
        'success' => true,
        'uploads' => $filtered_uploads
    ]);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $reviewer_uuid = $_SESSION['uuid'];
    $upload_uuid = isset($_SESSION['reviewing_upload_uuid']) ? $_SESSION['reviewing_upload_uuid'] : '';
    $score = isset($_POST['score']) ? (int)$_POST['score'] : null;
    if (!$upload_uuid || !is_int($score)) {
        echo json_encode(['error' => 'Missing or invalid uuid or score']);
        exit;
    }
    $stmt = $pdo->prepare('SELECT review_record FROM uploads WHERE uuid = ?');
    $stmt->execute([$upload_uuid]);
    $upload = $stmt->fetch(PDO::FETCH_ASSOC);
    if (!$upload) {
        echo json_encode(['error' => 'Upload not found']);
        exit;
    }
    $review_record = [];
    if (!empty($upload['review_record'])) {
        $decoded = json_decode($upload['review_record'], true);
        if (is_array($decoded)) {
            $review_record = $decoded;
        }
    }

    // Remove any previous review by this reviewer
    $review_record = array_filter($review_record, function($r) use ($reviewer_uuid) {
        return $r['uuid'] !== $reviewer_uuid;
    });
    // Add new review
    $review_record[] = [
        'uuid' => $reviewer_uuid,
        'date' => date('c'),
        'score' => $score
    ];
    $stmt = $pdo->prepare('UPDATE uploads SET review_record = ? WHERE uuid = ?');
    $stmt->execute([json_encode(array_values($review_record)), $upload_uuid]);

    // Add review reputation to current user
    if (isset($reputation_settings['review'])) {
        $stmt = $pdo->prepare('UPDATE users SET reputation = reputation + ? WHERE uuid = ?');
        $stmt->execute([$reputation_settings['review'], $reviewer_uuid]);
        // Optionally update session reputation if stored
        if (isset($_SESSION['reputation'])) {
            $_SESSION['reputation'] += $reputation_settings['review'];
        }
    }

    // Track reviews completed in session
    if (!isset($_SESSION['reviews_complete'])) {
        $_SESSION['reviews_complete'] = 0;
    }
    $_SESSION['reviews_complete']++;

    // Check if user should be allowed to upload
    if (isset($reviews_required_to_upload)) {
        if ($_SESSION['reviews_complete'] >= $reviews_required_to_upload) {
            $stmt = $pdo->prepare('UPDATE users SET can_upload = 1 WHERE uuid = ?');
            $stmt->execute([$reviewer_uuid]);
        }
    }

    // Check for auto-approve or auto-decline
    $review_count = count($review_record);
    $all_scores_leq_approve = true;
    $total_score = 0;
    foreach ($review_record as $r) {
        $total_score += (int)$r['score'];
        if ((int)$r['score'] > $approve_score) {
            $all_scores_leq_approve = false;
        }
    }
    $action = null;
    if ($review_count >= $review_record_approve_limit && $all_scores_leq_approve) {
        // Approve the upload
        $stmt = $pdo->prepare('UPDATE uploads SET approved = 1 WHERE uuid = ?');
        $stmt->execute([$upload_uuid]);
        $action = 'approved';
    } elseif ($review_count >= $review_record_approve_limit && $total_score <= $decline_score) {
        // Decline (delete) the upload
        $stmt = $pdo->prepare('DELETE FROM uploads WHERE uuid = ?');
        $stmt->execute([$upload_uuid]);
        $action = 'deleted';
    }

    // Clear the reviewing_upload_uuid session after review
    unset($_SESSION['reviewing_upload_uuid']);

    echo json_encode(['success' => true, 'review_record' => $review_record, 'action' => $action]);
    exit;
}

// If not GET or POST
http_response_code(405);
echo json_encode(['error' => 'Method not allowed']);
exit;
