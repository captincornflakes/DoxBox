<?php
// Generic PHP Email Test Script
header('Content-Type: text/html; charset=UTF-8');

// Email configuration
$to_email = "ztrevino315@gmail.com";
$from_email = "noreply@" . $_SERVER['HTTP_HOST'];
$subject = "PHP Email Test - " . date('Y-m-d H:i:s');

// HTML email message
$message = "
<html>
<head>
    <title>PHP Email Test</title>
</head>
<body style='font-family: Arial, sans-serif; line-height: 1.6; color: #333;'>
    <div style='max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f9f9f9;'>
        <div style='background-color: #fff; padding: 30px; border-radius: 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1);'>
            <div style='text-align: center; margin-bottom: 30px;'>
                <h1 style='color: #2c3e50; margin-bottom: 10px;'>PHP Email Test</h1>
                <p style='color: #7f8c8d; font-size: 16px;'>Testing email functionality</p>
            </div>
            
            <p style='font-size: 16px; margin-bottom: 20px;'>
                Hello,
            </p>
            
            <p style='font-size: 16px; margin-bottom: 20px;'>
                This is a test email sent from your PHP application to verify that email functionality is working correctly.
            </p>
            
            <div style='background-color: #ecf0f1; padding: 20px; border-radius: 5px; margin: 20px 0;'>
                <h3 style='color: #2c3e50; margin-top: 0;'>Test Details:</h3>
                <ul style='color: #555; font-size: 14px;'>
                    <li><strong>Timestamp:</strong> " . date('Y-m-d H:i:s') . "</li>
                    <li><strong>Server:</strong> " . $_SERVER['HTTP_HOST'] . "</li>
                    <li><strong>PHP Version:</strong> " . phpversion() . "</li>
                    <li><strong>From Email:</strong> " . $from_email . "</li>
                </ul>
            </div>
            
            <p style='font-size: 16px; margin-bottom: 20px;'>
                If you received this email, your PHP mail configuration is working properly! 🎉
            </p>
            
            <div style='text-align: center; margin: 30px 0;'>
                <div style='background-color: #27ae60; color: white; padding: 15px 30px; border-radius: 5px; font-size: 16px; font-weight: bold; display: inline-block;'>
                    ✅ Email Test Successful
                </div>
            </div>
            
            <p style='font-size: 12px; color: #95a5a6; margin-top: 30px; text-align: center;'>
                This is an automated test email. You can safely ignore or delete this message.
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
    'From' => $from_email,
    'Reply-To' => $from_email,
    'X-Mailer' => 'PHP/' . phpversion()
);

$header_string = '';
foreach ($headers as $key => $value) {
    $header_string .= $key . ': ' . $value . "\r\n";
}

echo "<div style='font-family: Arial, sans-serif; max-width: 800px; margin: 50px auto; padding: 20px;'>";
echo "<h1 style='color: #2c3e50;'>📧 PHP Email Test</h1>";

// Send the email
echo "<p><strong>Sending test email to:</strong> " . htmlspecialchars($to_email) . "</p>";
echo "<p><strong>Subject:</strong> " . htmlspecialchars($subject) . "</p>";
echo "<hr style='margin: 20px 0;'>";

$mail_sent = mail($to_email, $subject, $message, $header_string);

if ($mail_sent) {
    echo "<div style='background-color: #d4edda; color: #155724; padding: 15px; border-radius: 5px; border: 1px solid #c3e6cb;'>";
    echo "<strong>✅ SUCCESS:</strong> Email sent successfully!<br>";
    echo "Check your inbox at <strong>" . htmlspecialchars($to_email) . "</strong>";
    echo "</div>";
} else {
    echo "<div style='background-color: #f8d7da; color: #721c24; padding: 15px; border-radius: 5px; border: 1px solid #f5c6cb;'>";
    echo "<strong>❌ FAILED:</strong> Email could not be sent.<br>";
    echo "This could be due to server mail configuration issues.";
    echo "</div>";
    
    // Show some debugging info
    echo "<h3 style='color: #721c24; margin-top: 30px;'>Debug Information:</h3>";
    echo "<div style='background-color: #f8f9fa; padding: 15px; border-radius: 5px; font-family: monospace; font-size: 12px;'>";
    echo "<strong>Server:</strong> " . $_SERVER['HTTP_HOST'] . "<br>";
    echo "<strong>PHP Version:</strong> " . phpversion() . "<br>";
    echo "<strong>Mail Function Available:</strong> " . (function_exists('mail') ? 'Yes' : 'No') . "<br>";
    echo "<strong>From Email:</strong> " . $from_email . "<br>";
    echo "</div>";
}

echo "<hr style='margin: 30px 0;'>";
echo "<h3>Email Preview:</h3>";
echo "<div style='border: 1px solid #ccc; padding: 20px; background-color: #f9f9f9;'>";
echo $message;
echo "</div>";
echo "</div>";
?>