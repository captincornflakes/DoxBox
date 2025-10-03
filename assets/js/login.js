document.getElementById('loginForm').addEventListener('submit', async function(e) {
    e.preventDefault();
    const username = document.getElementById('login-username').value;
    const password = document.getElementById('login-password').value;
    const res = await fetch('assets/php/login.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
    });
    const data = await res.json();
    const msg = document.getElementById('loginMessage');
    if (data.success) {
        msg.innerHTML = '<span class="text-success">Login successful! Redirecting...</span>';
        setTimeout(() => { window.location.href = '/profile'; }, 1000);
    } else {
        msg.innerHTML = '<span class="text-danger">' + (data.error || 'Login failed.') + '</span>';
    }
});
