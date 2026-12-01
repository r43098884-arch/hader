import { apiRequest } from './api.js';

const loginForm = document.getElementById('loginForm');
const passwordInput = document.getElementById('passwordInput');
const togglePasswordBtn = document.getElementById('togglePasswordBtn');
const loginError = document.getElementById('loginError');
const loginBtn = document.getElementById('loginBtn');

async function checkExistingSession() {
  try {
    const data = await apiRequest('/api/admin/session');
    if (data && data.authenticated) {
      window.location.href = '/admin-dashboard.html';
    }
  } catch {
    // Stay on login page if session check fails
  }
}

togglePasswordBtn.addEventListener('click', () => {
  const isHidden = passwordInput.type === 'password';
  passwordInput.type = isHidden ? 'text' : 'password';
  togglePasswordBtn.textContent = isHidden ? 'إخفاء' : 'إظهار';
});

loginForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  loginError.classList.add('hidden');

  const password = passwordInput.value;
  if (!password) {
    loginError.textContent = 'يرجى إدخال كلمة المرور.';
    loginError.classList.remove('hidden');
    return;
  }

  loginBtn.disabled = true;
  loginBtn.textContent = 'جاري التحقق...';

  try {
    await apiRequest('/api/admin/login', {
      method: 'POST',
      body: { password }
    });
    window.location.href = '/admin-dashboard.html';
  } catch (err) {
    loginError.textContent = err.message || 'فشل تسجيل الدخول. تأكد من كلمة المرور.';
    loginError.classList.remove('hidden');
    loginBtn.disabled = false;
    loginBtn.textContent = 'دخول إلى لوحة التحكم';
  }
});

checkExistingSession();
