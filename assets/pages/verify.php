<?php
session_start();
require_once __DIR__ . '/../php/database.php';
require_once __DIR__ . '/../php/settings.php';

$message = '';
$messageType = '';

// Check if we have the required parameters
if (isset($_GET['uuid']) && isset($_GET['verification'])) {
    $user_uuid = $_GET['uuid'];
    $verification_code = $_GET['verification'];
    
    try {
        // Find user with matching UUID and verification code
        $stmt = $pdo->prepare('SELECT uuid, username, verified FROM users WHERE uuid = ? AND verified_code = ?');
        $stmt->execute([$user_uuid, $verification_code]);
        $user = $stmt->fetch(PDO::FETCH_ASSOC);
        
        if ($user) {
            if ($user['verified'] == 1) {
                $message = 'Your account is already verified!';
                $messageType = 'info';
            } else {
                // Update user as verified and clear the verification code
                $updateStmt = $pdo->prepare('UPDATE users SET verified = 1, verified_code = NULL WHERE uuid = ?');
                $success = $updateStmt->execute([$user_uuid]);
                
                if ($success) {
                    // Add reputation points for verification
                    $reputationPoints = $reputation_settings['verified'];
                    $repStmt = $pdo->prepare('UPDATE users SET reputation = reputation + ? WHERE uuid = ?');
                    $repStmt->execute([$reputationPoints, $user_uuid]);
                    
                    $message = 'Congratulations! Your account has been successfully verified and you earned ' . $reputationPoints . ' reputation points.';
                    $messageType = 'success';
                } else {
                    $message = 'Verification failed. Please try again or contact support.';
                    $messageType = 'danger';
                }
            }
        } else {
            $message = 'Invalid verification link. The code may have expired or already been used.';
            $messageType = 'danger';
        }
        
    } catch (PDOException $e) {
        error_log('Database error in verify.php: ' . $e->getMessage());
        $message = 'A database error occurred. Please try again later.';
        $messageType = 'danger';
    }
    
} else {
    $message = 'Invalid verification link. Missing required parameters.';
    $messageType = 'danger';
}
?>

<div class="container mt-5 pb-7" style="padding-bottom:6rem !important;">
    <div class="row justify-content-center">
        <div class="col-md-8 col-lg-6">
            <div class="card bg-dark text-white border-secondary">
                <div class="card-header bg-secondary text-white text-center">
                    <h4 class="mb-0">
                        <i class="fas fa-shield-check me-2"></i>
                        Account Verification
                    </h4>
                </div>
                <div class="card-body text-center p-4">
                    
                    <?php if ($messageType === 'success'): ?>
                        <div class="mb-4">
                            <i class="fas fa-check-circle text-success" style="font-size: 4rem;"></i>
                        </div>
                        <div class="alert alert-success">
                            <strong>Success!</strong><br>
                            <?= htmlspecialchars($message) ?>
                        </div>
                        <p class="text-muted">
                            You can now enjoy all the benefits of a verified account, including enhanced security and priority support.
                        </p>
                        
                    <?php elseif ($messageType === 'info'): ?>
                        <div class="mb-4">
                            <i class="fas fa-info-circle text-info" style="font-size: 4rem;"></i>
                        </div>
                        <div class="alert alert-info">
                            <strong>Already Verified!</strong><br>
                            <?= htmlspecialchars($message) ?>
                        </div>
                        <p class="text-muted">
                            Your account is already verified and ready to use with all premium features.
                        </p>
                        
                    <?php else: ?>
                        <div class="mb-4">
                            <i class="fas fa-exclamation-triangle text-danger" style="font-size: 4rem;"></i>
                        </div>
                        <div class="alert alert-danger">
                            <strong>Verification Failed!</strong><br>
                            <?= htmlspecialchars($message) ?>
                        </div>
                        <p class="text-muted">
                            If you continue to have issues, please contact our support team or try generating a new verification code.
                        </p>
                    <?php endif; ?>
                    
                    <div class="d-grid gap-2 d-md-flex justify-content-md-center mt-4">
                        <?php if (isset($_SESSION['uuid'])): ?>
                            <a href="/profile" class="btn btn-primary">
                                <i class="fas fa-user me-2"></i>
                                Go to Profile
                            </a>
                        <?php else: ?>
                            <a href="/login" class="btn btn-primary me-md-2">
                                <i class="fas fa-sign-in-alt me-2"></i>
                                Login
                            </a>
                            <a href="/register" class="btn btn-outline-light">
                                <i class="fas fa-user-plus me-2"></i>
                                Register
                            </a>
                        <?php endif; ?>
                        
                        <a href="/" class="btn btn-outline-secondary">
                            <i class="fas fa-home me-2"></i>
                            Home
                        </a>
                    </div>
                </div>
                
                <div class="card-footer bg-secondary text-center">
                    <small class="text-muted">
                        <i class="fas fa-lock me-1"></i>
                        Secure verification
                    </small>
                </div>
            </div>
        </div>
    </div>
</div>

<script>
// Auto-redirect after successful verification
<?php if ($messageType === 'success' && isset($_SESSION['uuid'])): ?>
setTimeout(() => {
    //window.location.href = '/profile';
}, 5000);
<?php endif; ?>
</script>