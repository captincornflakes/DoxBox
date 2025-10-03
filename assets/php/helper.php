<?php
// helper.php: Utility functions
require_once __DIR__ . '/database.php';

/**
 * Generate a unique custom UUID for a given table.
 * Format: XXXX-XXXX-XXXX (X = letter or number, 4 chars per group, 3 groups)
 * @param string $table Table name to check for uniqueness
 * @param PDO|null $pdo Optional PDO instance (uses global if not provided)
 * @return string Unique UUID
 */
function generateCustomUuid($table, $pdo = null) {
    if ($pdo === null) {
        global $pdo;
    }
    $chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    do {
        $uuid = '';
        for ($i = 0; $i < 3; $i++) {
            $part = '';
            for ($j = 0; $j < 4; $j++) {
                $part .= $chars[random_int(0, strlen($chars) - 1)];
            }
            $uuid .= $part;
            if ($i < 2) $uuid .= '-';
        }
        $stmt = $pdo->prepare("SELECT COUNT(*) FROM `$table` WHERE uuid = ?");
        $stmt->execute([$uuid]);
        $exists = $stmt->fetchColumn() > 0;
    } while ($exists);
    return $uuid;
}
/**
/**
 * Get the current date in MySQL DATETIME format (Y-m-d H:i:s).
 * @return string
 */
function getCleanDate() {
    return date('Y-m-d H:i:s');
}

/**
 * Write a log message to a file in the log directory.
 * @param string $message The message to log
 * @param string $level The log level (e.g., INFO, ERROR)
 * @param string $fileName The log file name (default: app.log)
 */
function customLogger($message, $level = 'INFO', $fileName = 'app.log') {
    $logDir = __DIR__ . '/../../log';
    if (!is_dir($logDir)) {
        mkdir($logDir, 0777, true);
    }
    $date = date('Y-m-d H:i:s');
    $logMessage = "[$date][$level] $message\n";
    file_put_contents($logDir . '/' . $fileName, $logMessage, FILE_APPEND);
}

/**
 * Generate a 12-digit numeric verification code.
 * @return string
 */
function generateVerificationCode() {
    $code = '';
    for ($i = 0; $i < 12; $i++) {
        $code .= random_int(0, 9);
    }
    return $code;
}

/**
 * Sanitize a string for safe DB and output use.
 * @param string|null $str
 * @return string|null
 */
function sanitizeString($str) {
    if ($str === null) return null;
    $str = trim($str);
    $str = strip_tags($str);
    $str = htmlspecialchars($str, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
    return $str;
}

/**
 * Sanitize an email address.
 * @param string|null $email
 * @return string|null
 */
function sanitizeEmail($email) {
    if ($email === null) return null;
    $email = trim($email);
    $email = filter_var($email, FILTER_SANITIZE_EMAIL);
    return $email;
}

/**
 * Sanitize an array of strings.
 * @param array|null $arr
 * @return array|null
 */
function sanitizeStringArray($arr) {
    if (!is_array($arr)) return null;
    return array_map('sanitizeString', $arr);
}

/**
 * Resize an image to a max height, keeping aspect ratio. Overwrites original.
 * @param string $filePath
 * @param int $maxHeight
 * @return bool
 */
function resizeImageMaxHeight($filePath, $maxHeight = 400) {
    $info = getimagesize($filePath);
    if (!$info) return false;
    list($width, $height) = $info;
    if ($height <= $maxHeight) return true; // No resize needed
    $ratio = $width / $height;
    $newHeight = $maxHeight;
    $newWidth = round($maxHeight * $ratio);
    switch ($info[2]) {
        case IMAGETYPE_JPEG:
            $src = imagecreatefromjpeg($filePath);
            break;
        case IMAGETYPE_PNG:
            $src = imagecreatefrompng($filePath);
            break;
        case IMAGETYPE_GIF:
            $src = imagecreatefromgif($filePath);
            break;
        default:
            return false;
    }
    $dst = imagecreatetruecolor($newWidth, $newHeight);
    if ($info[2] === IMAGETYPE_PNG) {
        imagealphablending($dst, false);
        imagesavealpha($dst, true);
    }
    imagecopyresampled($dst, $src, 0, 0, 0, 0, $newWidth, $newHeight, $width, $height);
    switch ($info[2]) {
        case IMAGETYPE_JPEG:
            imagejpeg($dst, $filePath, 90);
            break;
        case IMAGETYPE_PNG:
            imagepng($dst, $filePath, 6);
            break;
        case IMAGETYPE_GIF:
            imagegif($dst, $filePath);
            break;
    }
    imagedestroy($src);
    imagedestroy($dst);
    return true;
}

/**
 * Generate a thumbnail (max height) for an image.
 * @param string $filePath
 * @param string $thumbPath
 * @param int $maxHeight
 * @return bool
 */
function generateThumbnail($filePath, $thumbPath, $maxHeight = 100) {
    $info = getimagesize($filePath);
    if (!$info) return false;
    list($width, $height) = $info;
    $ratio = $width / $height;
    $newHeight = $height > $maxHeight ? $maxHeight : $height;
    $newWidth = round($newHeight * $ratio);
    switch ($info[2]) {
        case IMAGETYPE_JPEG:
            $src = imagecreatefromjpeg($filePath);
            break;
        case IMAGETYPE_PNG:
            $src = imagecreatefrompng($filePath);
            break;
        case IMAGETYPE_GIF:
            $src = imagecreatefromgif($filePath);
            break;
        default:
            return false;
    }
    $dst = imagecreatetruecolor($newWidth, $newHeight);
    if ($info[2] === IMAGETYPE_PNG) {
        imagealphablending($dst, false);
        imagesavealpha($dst, true);
    }
    imagecopyresampled($dst, $src, 0, 0, 0, 0, $newWidth, $newHeight, $width, $height);
    switch ($info[2]) {
        case IMAGETYPE_JPEG:
            imagejpeg($dst, $thumbPath, 90);
            break;
        case IMAGETYPE_PNG:
            imagepng($dst, $thumbPath, 6);
            break;
        case IMAGETYPE_GIF:
            imagegif($dst, $thumbPath);
            break;
    }
    imagedestroy($src);
    imagedestroy($dst);
    return true;
}

/**
 * Change a user's reputation by a set value (positive or negative).
 * @param PDO $pdo PDO connection
 * @param string $uuid User UUID
 * @param int $delta Amount to change reputation by
 * @return bool True on success, false on failure
 */
function changeUserReputation($pdo, $uuid, $delta) {
    $stmt = $pdo->prepare('UPDATE users SET reputation = reputation + ? WHERE uuid = ?');
    return $stmt->execute([$delta, $uuid]);
}
