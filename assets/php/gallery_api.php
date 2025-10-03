<?php
// assets/php/gallery_api.php: Returns gallery uploads as JSON for JS
require_once __DIR__ . '/settings.php';
require_once __DIR__ . '/database.php';
require_once __DIR__ . '/helper.php';
header('Content-Type: application/json');

$filters = [
    'name' => isset($_GET['name']) ? sanitizeString($_GET['name']) : '',
    'city' => isset($_GET['city']) ? sanitizeString($_GET['city']) : '',
    'state' => isset($_GET['state']) ? sanitizeString($_GET['state']) : '',
    'email' => isset($_GET['email']) ? sanitizeEmail($_GET['email']) : '',
    'socials' => isset($_GET['socials']) ? sanitizeString($_GET['socials']) : '',
];
// If all filters are empty, show all (approved) uploads
$allFiltersEmpty = true;
foreach ($filters as $val) {
    if ($val !== '') {
        $allFiltersEmpty = false;
        break;
    }
}
if ($allFiltersEmpty) {
    $where = ['approved = 1'];
    $params = [];
} else {
    $where = ['approved = 1'];
    $params = [];
    foreach ($filters as $key => $val) {
        if ($val !== '') {
            if ($key === 'socials') {
                // Handle new JSON format: [{"handle": "@username", "platform": "twitter"}]
                // Search in both handle and platform fields within the JSON
                $where[] = "(JSON_EXTRACT(socials, '$[*].handle') LIKE ? OR JSON_EXTRACT(socials, '$[*].platform') LIKE ?)";
                $params[] = '%' . $val . '%';
                $params[] = '%' . $val . '%';
            } else {
                $where[] = "$key LIKE ?";
                $params[] = '%' . $val . '%';
            }
        }
    }
}

// Pagination
$page = isset($_GET['page']) && is_numeric($_GET['page']) && $_GET['page'] > 0 ? (int)$_GET['page'] : 1;
$per_page = isset($gallery_per_page) ? (int)$gallery_per_page : 30;
$offset = ($page - 1) * $per_page;

// Get total count for pagination
$count_sql = 'SELECT COUNT(*) FROM uploads WHERE ' . implode(' AND ', $where);
$count_stmt = $pdo->prepare($count_sql);
$count_stmt->execute($params);
$total_records = (int)$count_stmt->fetchColumn();

$max_total = 500;
if ($total_records > $max_total) {
    $total_records = $max_total;
}
$max_pages = ceil($max_total / $per_page);
if ($page > $max_pages) {
    $page = $max_pages;
    $offset = ($page - 1) * $per_page;
}

// Get paginated results
$sql = 'SELECT * FROM uploads WHERE ' . implode(' AND ', $where) . ' ORDER BY date DESC LIMIT ? OFFSET ?';
$stmt = $pdo->prepare($sql);
$exec_params = array_merge($params, [$per_page, $offset]);
$stmt->execute($exec_params);
$uploads = $stmt->fetchAll(PDO::FETCH_ASSOC);
foreach ($uploads as &$upload) {
    $upload['images'] = json_decode($upload['images'], true);
    $upload['socials'] = $upload['socials'] ? json_decode($upload['socials'], true) : [];
    $upload['vote_record'] = $upload['vote_record'] ? json_decode($upload['vote_record'], true) : [];
}
echo json_encode([
    'success' => true,
    'uploads' => $uploads,
    'total' => $total_records,
    'page' => $page,
    'per_page' => $per_page
]);
