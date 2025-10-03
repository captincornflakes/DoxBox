
<?php
// -------------------------------------------------------------
// 1. Fill in your database connection info below.
// 2. Save this file as 'database.php' in the same directory.
//    (This file is ignored by .gitignore for security.)
// -------------------------------------------------------------

$host = 'localhost'; // Database host, e.g. 'localhost' or '127.0.0.1'
$db   = 'YOUR_DATABASE_NAME'; // Database name
$user = 'YOUR_DATABASE_USER'; // Database username
$pass = 'YOUR_DATABASE_PASSWORD'; // Database password
$charset = 'utf8mb4';

$dsn = "mysql:host=$host;dbname=$db;charset=$charset";
$options = [
    PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
    PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
    PDO::ATTR_EMULATE_PREPARES   => false,
];

try {
    $pdo = new PDO($dsn, $user, $pass, $options);
} catch (PDOException $e) {
    throw new PDOException($e->getMessage(), (int)$e->getCode());
}
