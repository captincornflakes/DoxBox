<?php

if (!isset($_SESSION['uuid'])) {
    header('Location: /login.php');
    exit;
}

$uuid = $_SESSION['uuid'];
$can_upload = false;
// Check user table for can_upload
$stmt = $pdo->prepare('SELECT can_upload FROM users WHERE uuid = ? LIMIT 1');
$stmt->execute([$uuid]);
$row = $stmt->fetch(PDO::FETCH_ASSOC);
if ($row && isset($row['can_upload']) && $row['can_upload']) {
    header('Location: upload');
    exit;
}


?>
<div class="container py-5">
    <div id="review-section" class="mb-5">
        <div id="review-loading" class="text-center my-5">Loading next upload for review...</div>
        <div id="review-card" style="display:none;"></div>
        <div id="review-actions" class="mt-4 text-center" style="display:none;">
            <button class="btn btn-success me-2" onclick="submitReview(100)">Approve</button>
            <button class="btn btn-danger ms-2" onclick="submitReview(-100)">Decline</button>
        </div>
        <div id="review-message" class="mt-4 text-center"></div>
    </div>
</div>
<script src="/assets/js/review.js"></script>