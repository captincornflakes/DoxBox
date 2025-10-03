document.getElementById('registerForm').addEventListener('submit', async function(e) {
    e.preventDefault();
    const username = document.getElementById('register-username').value.trim();
    const email = document.getElementById('register-email').value.trim();
    const password = document.getElementById('register-password').value;
    const msg = document.getElementById('registerMessage');
    if (!username || !email || !password) {
        msg.innerHTML = '<span class="text-danger">All fields are required.</span>';
        return;
    }
    if (password.length < 8) {
        msg.innerHTML = '<span class="text-danger">Password must be at least 8 characters long.</span>';
        return;
    }
    const res = await fetch('assets/php/register.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, email, password })
    });
    const data = await res.json();
    if (data.success) {
        msg.innerHTML = '<span class="text-success">Registration successful! You can now <a href="login.php">login</a>.</span>';
        document.getElementById('registerForm').reset();
    } else {
        msg.innerHTML = '<span class="text-danger">' + (data.error || 'Registration failed.') + '</span>';
    }
});
