const loginForm = document.querySelector('#loginForm');
if (loginForm) {
  loginForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const message = document.querySelector('#message');
    message.textContent = 'Signing in…';
    message.classList.remove('error');
    try {
      const response = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          role: document.querySelector('#role').value,
          userCode: document.querySelector('#userCode').value,
          password: document.querySelector('#password').value
        })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Login failed.');
      window.location.href = data.user.role === 'student' ? '/student.html' : '/lecturer.html';
    } catch (error) {
      message.textContent = error.message;
      message.classList.add('error');
    }
  });
}
