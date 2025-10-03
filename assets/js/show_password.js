document.addEventListener('DOMContentLoaded', function() {
    const pwdInput = document.getElementById('profilePassword');
    if (!pwdInput) return;
    let toggleBtn = document.createElement('button');
    toggleBtn.type = 'button';
    toggleBtn.className = 'btn btn-sm btn-secondary ms-2';
    toggleBtn.textContent = 'Show';
    toggleBtn.style.position = 'absolute';
    toggleBtn.style.right = '10px';
    toggleBtn.style.top = '50%';
    toggleBtn.style.transform = 'translateY(-50%)';

    const wrapper = document.createElement('div');
    wrapper.style.position = 'relative';
    pwdInput.parentNode.insertBefore(wrapper, pwdInput);
    wrapper.appendChild(pwdInput);
    wrapper.appendChild(toggleBtn);

    toggleBtn.addEventListener('click', function() {
        if (pwdInput.type === 'password') {
            pwdInput.type = 'text';
            toggleBtn.textContent = 'Hide';
        } else {
            pwdInput.type = 'password';
            toggleBtn.textContent = 'Show';
        }
    });
});
