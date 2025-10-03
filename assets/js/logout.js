document.addEventListener('DOMContentLoaded', function() {
    // Support both absolute and relative logout links
    const logoutLink = document.querySelector('a[href$="logout"]');
    if (logoutLink) {
        logoutLink.addEventListener('click', function(e) {
            e.preventDefault();
            fetch('/assets/php/logout.php', { method: 'POST' })
                .then(res => res.json())
                .then(data => {
                    if (data.success) {
                        window.location.href = '/';
                    } else {
                        alert('Logout failed.');
                    }
                })
                .catch(() => {
                    alert('Logout failed.');
                });
        });
    }
});
