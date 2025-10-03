<?php
// testdata.php: Populate database with test users and uploads
require_once __DIR__ . '/assets/php/settings.php';
require_once __DIR__ . '/assets/php/database.php';
require_once __DIR__ . '/assets/php/helper.php';

echo "<br>Test data inserted successfully.\n";
echo "<br><br>";
echo '<div style="margin-top:2em;"><a href="/" class="btn btn-primary">Return to Home</a></div>';

function randomString($length = 8) {
    $chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    $str = '';
    for ($i = 0; $i < $length; $i++) {
        $str .= $chars[random_int(0, strlen($chars) - 1)];
    }
    return $str;
}

$cities = [
    'New York', 'Los Angeles', 'Chicago', 'Houston', 'Phoenix',
    'Philadelphia', 'San Antonio', 'San Diego', 'Dallas', 'San Jose',
    'Austin', 'Jacksonville', 'Fort Worth', 'Columbus', 'Charlotte',
    'San Francisco', 'Indianapolis', 'Seattle', 'Denver', 'Washington',
    'Boston', 'El Paso', 'Nashville', 'Detroit', 'Oklahoma City',
    'Portland', 'Las Vegas', 'Memphis', 'Louisville', 'Baltimore',
    'Milwaukee', 'Albuquerque', 'Tucson', 'Fresno', 'Sacramento',
    'Mesa', 'Kansas City', 'Atlanta', 'Omaha', 'Colorado Springs',
    'Raleigh', 'Miami', 'Long Beach', 'Virginia Beach', 'Oakland',
    'Minneapolis', 'Tulsa', 'Arlington', 'Tampa', 'New Orleans'
];
$states = [
    'NY', 'CA', 'IL', 'TX', 'AZ', 'PA', 'OH', 'FL', 'GA', 'NC',
    'MI', 'NJ', 'VA', 'WA', 'MA', 'IN', 'TN', 'MO', 'MD', 'WI',
    'CO', 'MN', 'SC', 'AL', 'LA', 'KY', 'OR', 'OK', 'CT', 'IA',
    'MS', 'AR', 'KS', 'UT', 'NV', 'NM', 'NE', 'WV', 'ID', 'HI',
    'NH', 'ME', 'MT', 'RI', 'DE', 'SD', 'ND', 'AK', 'VT', 'WY'
];
$firstNames = ['Alex', 'Jordan', 'Taylor', 'Morgan', 'Casey', 'Riley', 'Jamie', 'Avery', 'Peyton', 'Skyler', 'Drew', 'Quinn', 'Reese', 'Rowan', 'Sawyer', 'Emerson', 'Finley', 'Harper', 'Jules', 'Kai'];
$lastNames = ['Smith', 'Johnson', 'Lee', 'Brown', 'Garcia', 'Martinez', 'Davis', 'Miller', 'Wilson', 'Moore', 'Taylor', 'Anderson', 'Thomas', 'Jackson', 'White', 'Harris', 'Martin', 'Thompson', 'Young', 'King'];
$socialPlatforms = ['twitter', 'instagram', 'tiktok', 'facebook', 'mastodon', 'threads', 'bluesky'];

// Insert 5 test users
for ($i = 1; $i <= 10; $i++) {
    $first = $firstNames[array_rand($firstNames)];
    $last = $lastNames[array_rand($lastNames)];
    $username = strtolower($first . $last . randomString(3));
    $email = $username . '@example.com';
    $password = randomString(10);
    $passwordHash = password_hash($password, PASSWORD_DEFAULT);
    $uuid = generateCustomUuid('users', $pdo);
    $stmt = $pdo->prepare("INSERT INTO users (uuid, username, email, password, locked, verified, reputation, can_upload) VALUES (?, ?, ?, ?, 0, 1, ?, 0)");
    $stmt->execute([$uuid, $username, $email, $passwordHash, random_int(0, 100)]);
    echo "<br>Inserted user: $username / $password\n";
}

// Get all user UUIDs
$userUuids = $pdo->query("SELECT uuid FROM users")->fetchAll(PDO::FETCH_COLUMN);

// Insert 40 uploads
for ($i = 1; $i <= 40; $i++) {
    try {
        $uuid = generateCustomUuid('uploads', $pdo);
        $owner = $userUuids[array_rand($userUuids)];
        $uploader = '127.0.0.' . random_int(1, 254);
        $approved = random_int(0, 1);
        $reputation = random_int(0, 100);
        $numImages = random_int(2, 5);
        $images = array_fill(0, $numImages, 'placeholder.svg');
        $imagesJson = json_encode($images);
        $video_url = null;
        $first = $firstNames[array_rand($firstNames)];
        $last = $lastNames[array_rand($lastNames)];
        $name = $first . ' ' . $last;
        $city = $cities[array_rand($cities)];
        $state = $states[array_rand($states)];
        $email = strtolower($first . '.' . $last . $i . '@example.com');
        // Generate 1-3 random socials
        $numSocials = random_int(1, 3);
        $socialsArr = [];
        for ($s = 0; $s < $numSocials; $s++) {
            $platform = $socialPlatforms[array_rand($socialPlatforms)];
            $handle = '' . strtolower($first . $last . randomString(2));
            $socialsArr[] = [
                'platform' => $platform,
                'handle' => $handle
            ];
        }
        $socials = json_encode($socialsArr);
        $date = date('Y-m-d H:i:s', strtotime("-" . random_int(0, 365) . " days"));
        $flagged = 0;
        $notes = 'This is a test upload record #' . $i;
        $upvotes = random_int(0, 50);
        $downvotes = random_int(0, 20);
        $vote_record = json_encode([]);
        $review_record = json_encode([]);
        $stmt = $pdo->prepare("INSERT INTO uploads (uuid, uploader, owner, approved, reputation, images, video_url, name, city, state, email, socials, date, flagged, notes, upvotes, downvotes, vote_record, review_record) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)");
        $success = $stmt->execute([
            $uuid, $uploader, $owner, $approved, $reputation, $imagesJson, $video_url, $name, $city, $state, $email, $socials, $date, $flagged, $notes, $upvotes, $downvotes, $vote_record, $review_record
        ]);
        if ($success) {
            echo "<br>Inserted upload: $name\n";
        } else {
            $errorInfo = $stmt->errorInfo();
            echo "<br>Failed to insert upload $name: " . $errorInfo[2] . "\n";
        }
    } catch (Exception $e) {
        echo "Exception inserting upload $name: " . $e->getMessage() . "\n";
    }
}

// Insert test banned entries
$bannedAddresses = [
    '192.168.1.100',
    '10.0.0.1',
    '172.16.0.50',
    '203.0.113.5',
    'spam@badactor.com',
    'abuse@malicious.net',
    'bot@spammer.org'
];

$banReasons = [
    'Spamming uploads',
    'Abusive content',
    'Multiple policy violations',
    'Copyright infringement',
    'Harassment of other users',
    'Automated bot activity',
    'Inappropriate content uploads',
    'Terms of service violation'
];

for ($i = 0; $i < 7; $i++) {
    $address = $bannedAddresses[$i];
    $email = filter_var($address, FILTER_VALIDATE_EMAIL) ? $address : strtolower($firstNames[array_rand($firstNames)]) . '@banned.com';
    $notes = $banReasons[array_rand($banReasons)];
    $date = date('Y-m-d H:i:s', strtotime("-" . random_int(1, 30) . " days"));
    $executor_uuid = $userUuids[array_rand($userUuids)]; // Random admin user
    
    $stmt = $pdo->prepare("INSERT INTO banned (address, email, date, notes, executor_uuid) VALUES (?, ?, ?, ?, ?)");
    $success = $stmt->execute([$address, $email, $date, $notes, $executor_uuid]);
    
    if ($success) {
        echo "<br>Inserted ban: $address ($notes)\n";
    }
}

// Insert test logs entries
$logEvents = [
    'user_login',
    'user_logout',
    'upload_created',
    'upload_updated',
    'upload_deleted',
    'upload_approved',
    'upload_rejected',
    'ban_added',
    'ban_removed',
    'user_promoted',
    'user_demoted',
    'system_maintenance',
    'database_backup'
];

$logNotes = [
    'User logged in successfully',
    'User logged out',
    'New upload created and submitted for review',
    'Upload information updated by moderator',
    'Upload removed due to policy violation',
    'Upload approved and made public',
    'Upload rejected - inappropriate content',
    'User banned for policy violations',
    'Ban lifted after appeal review',
    'User promoted to moderator status',
    'User demoted due to misconduct',
    'Scheduled system maintenance completed',
    'Database backup completed successfully'
];

for ($i = 0; $i < 25; $i++) {
    $event = $logEvents[array_rand($logEvents)];
    $note = $logNotes[array_rand($logNotes)];
    $date = date('Y-m-d H:i:s', strtotime("-" . random_int(0, 60) . " days"));
    $relative_uuid = (random_int(0, 3) === 0) ? $userUuids[array_rand($userUuids)] : null; // 25% chance of having related UUID
    $executer_uuid = $userUuids[array_rand($userUuids)]; // Random admin user
    
    $stmt = $pdo->prepare("INSERT INTO logs (date, event, note, relative_uuid, executer_uuid) VALUES (?, ?, ?, ?, ?)");
    $success = $stmt->execute([$date, $event, $note, $relative_uuid, $executer_uuid]);
    
    if ($success) {
        echo "<br>Inserted log: $event ($note)\n";
    }
}
