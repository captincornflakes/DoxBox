document.addEventListener('DOMContentLoaded', function() {
    const profileContainer = document.getElementById('profileContainer');
    const updateForm = document.getElementById('profileUpdateForm');
    const deleteBtn = document.getElementById('deleteProfileBtn');
    const msg = document.getElementById('profileMessage');

    // Load profile data
    fetch('assets/php/profile_api.php')
        .then(res => res.json())
        .then(data => {
            if (data.error) {
                profileContainer.innerHTML = '<div class="alert alert-danger">' + data.error + '</div>';
            } else {
                document.getElementById('profileUsername').value = data.username;
                document.getElementById('profileEmail').value = data.email;
                document.getElementById('profileReputation').textContent = data.reputation;
                if (data.verified) {
                    document.getElementById('profileVerified').textContent = 'Yes';
                    document.getElementById('getVerifiedBtn').style.display = 'none';
                } else {
                    document.getElementById('profileVerified').textContent = 'No (Verify email)';
                    const getVerifiedBtn = document.getElementById('getVerifiedBtn');
                    getVerifiedBtn.style.display = 'block';
                    
                    // Set button text based on whether verification code exists
                    if (data.has_verification_code) {
                        getVerifiedBtn.textContent = 'Resend Link';
                        getVerifiedBtn.setAttribute('data-action', 'resend');
                    } else {
                        getVerifiedBtn.textContent = 'Get Verified';
                        getVerifiedBtn.setAttribute('data-action', 'generate');
                    }
                }
                document.getElementById('profileCreated').textContent = data.created_at;
            }
        });

    // Delete profile
    if (deleteBtn) {
        updateForm.addEventListener('submit', function(e) {
            e.preventDefault();
            const username = document.getElementById('profileUsername').value.trim();
            const email = document.getElementById('profileEmail').value.trim();
            const password = document.getElementById('profilePassword').value;
            const payload = { username, email };
            if (password) {
                if (password.length < 8) {
                    msg.innerHTML = '<span class="text-danger">Password must be at least 8 characters long.</span>';
                    return;
                }
                payload.password = password;
            }
            fetch('assets/php/profile_api.php', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            })
            .then(res => res.json())
            .then(data => {
                if (data.success) {
                    msg.innerHTML = '<span class="text-success">Profile updated successfully.</span>';
                    document.getElementById('profilePassword').value = '';
                } else {
                    msg.innerHTML = '<span class="text-danger">' + (data.error || 'Update failed.') + '</span>';
                }
            });
        });
    }

    // Delete profile
    if (deleteBtn) {
        deleteBtn.addEventListener('click', function() {
            if (confirm('Are you sure you want to delete your profile? This action cannot be undone.')) {
                fetch('assets/php/profile_api.php', { method: 'DELETE' })
                    .then(res => res.json())
                    .then(data => {
                        if (data.success) {
                            window.location.href = '/';
                        } else {
                            msg.innerHTML = '<span class="text-danger">Delete failed.</span>';
                        }
                    });
            }
        });
    }

    // Get Verified button
    const getVerifiedBtn = document.getElementById('getVerifiedBtn');
    if (getVerifiedBtn) {
        getVerifiedBtn.addEventListener('click', function() {
            const btn = this;
            const originalText = btn.textContent;
            const action = btn.getAttribute('data-action') || 'generate';
            
            // Show loading state
            btn.disabled = true;
            btn.textContent = action === 'resend' ? 'Resending...' : 'Generating...';
            
            fetch('assets/php/generate_verification.php', {
                method: 'POST'
            })
            .then(res => res.json())
            .then(data => {
                if (data.status === 'success') {
                    const message = action === 'resend' 
                        ? 'Verification link resent to your email!' 
                        : 'Verification code generated and sent to your email!';
                    msg.innerHTML = '<div class="alert alert-success">' + message + '</div>';
                    btn.textContent = action === 'resend' ? 'Link Sent' : 'Code Sent';
                    
                    // Update button to show "Resend Link" after successful generation
                    if (action === 'generate') {
                        btn.setAttribute('data-action', 'resend');
                    }
                    
                    setTimeout(() => {
                        btn.disabled = false;
                        btn.textContent = 'Resend Link'; // Always becomes "Resend Link" after successful send
                    }, 5000);
                } else {
                    const errorMessage = action === 'resend'
                        ? 'Failed to resend verification link. Please try again.'
                        : 'Failed to generate verification code. Please try again.';
                    msg.innerHTML = '<div class="alert alert-danger">' + errorMessage + '</div>';
                    btn.disabled = false;
                    btn.textContent = originalText;
                }
            })
            .catch(error => {
                console.error('Error:', error);
                msg.innerHTML = '<div class="alert alert-danger">An error occurred. Please try again.</div>';
                btn.disabled = false;
                btn.textContent = originalText;
            });
        });
    }
});
