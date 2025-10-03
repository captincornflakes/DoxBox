<?php
// generate_verification.php: Generate verification code for user
session_start();
require_once __DIR__ . '/database.php';
require_once __DIR__ . '/settings.php';

header('Content-Type: application/json');

// Check if user is authenticated
if (!isset($_SESSION['uuid'])) {
    http_response_code(401);
    echo json_encode(['error' => 'Not authenticated']);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['error' => 'Method not allowed']);
    exit;
}

// Get the user UUID from session
$user_uuid = $_SESSION['uuid'];

try {
    // First, get user's email address
    $userStmt = $pdo->prepare('SELECT email, username FROM users WHERE uuid = ?');
    $userStmt->execute([$user_uuid]);
    $user = $userStmt->fetch(PDO::FETCH_ASSOC);
    
    if (!$user) {
        echo json_encode(['error' => 'User not found']);
        exit;
    }
    
    $verification_code = bin2hex(random_bytes(16));
    
    // Update user with verification code
    $stmt = $pdo->prepare('UPDATE users SET verified_code = ? WHERE uuid = ?');
    $success = $stmt->execute([$verification_code, $user_uuid]);
    
    if ($success) {
        // Send verification email
        $verification_link = "https://" . $_SERVER['HTTP_HOST'] . "/verify?uuid=" . urlencode($user_uuid) . "&verification=" . urlencode($verification_code);
        
        $to = $user['email'];
        $subject = "Verify Your Account - " . $site_name;
        
        $message = "
        <html>
        <head>
            <title>Account Verification</title>
        </head>
        <body style='font-family: Arial, sans-serif; line-height: 1.6; color: #333;'>
            <div style='max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f9f9f9;'>
                <div style='background-color: #fff; padding: 30px; border-radius: 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1);'>
                    <div style='text-align: center; margin-bottom: 30px;'>
                        <h1 style='color: #2c3e50; margin-bottom: 10px;'>Account Verification</h1>
                        <p style='color: #7f8c8d; font-size: 16px;'>" . $site_name . "</p>
                    </div>
                    
                    <p style='font-size: 16px; margin-bottom: 20px;'>
                        Hello " . htmlspecialchars($user['username']) . ",
                    </p>
                    
                    <p style='font-size: 16px; margin-bottom: 20px;'>
                        Thank you for registering with " . $site_name . "! To complete your account setup and unlock all features, please verify your email address by clicking the button below:
                    </p>
                    
                    <div style='text-align: center; margin: 30px 0;'>
                        <a href='" . $verification_link . "' 
                           style='background-color: #3498db; color: white; padding: 15px 30px; text-decoration: none; border-radius: 5px; font-size: 16px; font-weight: bold; display: inline-block;'>
                            Verify My Account
                        </a>
                    </div>
                    
                    <p style='font-size: 14px; color: #7f8c8d; margin-top: 30px;'>
                        If the button doesn't work, you can also copy and paste this link into your browser:<br>
                        <a href='" . $verification_link . "' style='color: #3498db; word-break: break-all;'>" . $verification_link . "</a>
                    </p>
                    
                    <p style='font-size: 12px; color: #95a5a6; margin-top: 30px; text-align: center;'>
                        This verification link will expire in 24 hours for security purposes.<br>
                        If you didn't request this verification, please ignore this email.
                    </p>
                </div>
            </div>
        </body>
        </html>
        ";
        
        // Email headers
        $headers = array(
            'MIME-Version' => '1.0',
            'Content-type' => 'text/html; charset=UTF-8',
            'From' => 'noreply@' . $_SERVER['HTTP_HOST'],
            'Reply-To' => 'noreply@' . $_SERVER['HTTP_HOST'],
            'X-Mailer' => 'PHP/' . phpversion()
        );
        
        $header_string = '';
        foreach ($headers as $key => $value) {
            $header_string .= $key . ': ' . $value . "\r\n";
        }
        
        // Send the email
        $mail_sent = mail($to, $subject, $message, $header_string);
        
        if ($mail_sent) {
            echo json_encode(['status' => 'success', 'message' => 'Verification code generated and email sent']);
        } else {
            // Code was saved but email failed - still report success since the code exists
            error_log('Failed to send verification email to: ' . $to);
            echo json_encode(['status' => 'success', 'message' => 'Verification code generated but email delivery failed']);
        }
    } else {
        echo json_encode(['status' => 'fail']);
    }
    
} catch (PDOException $e) {
    error_log('Database error in generate_verification.php: ' . $e->getMessage());
    echo json_encode(['error' => 'Database error occurred']);
} catch (Exception $e) {
    error_log('Error in generate_verification.php: ' . $e->getMessage());
    echo json_encode(['error' => 'An error occurred while generating verification code']);
}