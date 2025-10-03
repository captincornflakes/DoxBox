<div class="container mt-5 pb-7" style="padding-bottom:6rem !important;">
    <div class="row justify-content-center">
        <div class="col-md-6 col-lg-5">
            <?php if (empty($allow_login) && empty($allow_register)): ?>
            <div class="card shadow mb-4">
                <div class="card-body text-center">
                    <h4 class="card-title text-danger mb-3">Login & Registration Suspended</h4>
                    <p class="mb-0">Further login or account creation is temporarily suspended. Please check back later.</p>
                </div>
            </div>
            <?php endif; ?>
            <div class="card shadow" id="authCard"<?php if (empty($allow_login) && empty($allow_register)) echo ' style="display:none;"'; ?>>
                <div class="card-body">
                    <!-- Login Form -->
                    <div id="loginSection">
                        <h2 class="card-title mb-4 text-center">Login</h2>
                        <form id="loginForm">
                            <div class="mb-3">
                                <label for="login-username" class="form-label">Username</label>
                                <input type="text" class="form-control" id="login-username" name="username" required>
                            </div>
                            <div class="mb-3">
                                <label for="login-password" class="form-label">Password</label>
                                <input type="password" class="form-control" id="login-password" name="password" required>
                            </div>
                            <button type="submit" class="btn btn-primary w-100">Login</button>
                        </form>
                        <div id="loginMessage" class="mt-3"></div>
                        <?php if (!empty($allow_register)): ?>
                        <button class="btn btn-link mt-3 w-100" id="showRegister">Don't have an account? Register</button>
                        <?php endif; ?>
                    </div>
                    <!-- Register Form -->
                    <div id="registerSection" style="display:none;">
                        <h2 class="card-title mb-4 text-center">Register</h2>
                        <form id="registerForm">
                            <div class="mb-3">
                                <label for="register-username" class="form-label">Username</label>
                                <input type="text" class="form-control" id="register-username" name="username" required>
                            </div>
                            <div class="mb-3">
                                <label for="register-email" class="form-label">Email</label>
                                <input type="email" class="form-control" id="register-email" name="email" required>
                            </div>
                            <div class="mb-3">
                                <label for="register-password" class="form-label">Password</label>
                                <input type="password" class="form-control" id="register-password" name="password" required>
                            </div>
                            <button type="submit" class="btn btn-primary w-100">Register</button>
                        </form>
                        <div id="registerMessage" class="mt-3"></div>
                        <?php if (!empty($allow_login)): ?>
                        <button class="btn btn-link mt-3 w-100" id="showLogin">Already have an account? Login</button>
                        <?php endif; ?>
                    </div>
                </div>
            </div>
        </div>
    </div>
</div>
<script src="assets/js/login.js"></script>
<script src="assets/js/register.js"></script>
<script>
// Flip between login and register
const loginSection = document.getElementById('loginSection');
const registerSection = document.getElementById('registerSection');
document.getElementById('showRegister').onclick = function() {
    loginSection.style.display = 'none';
    registerSection.style.display = '';
};
document.getElementById('showLogin').onclick = function() {
    registerSection.style.display = 'none';
    loginSection.style.display = '';
};
</script>
