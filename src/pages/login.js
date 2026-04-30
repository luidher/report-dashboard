import { login } from '../services/auth.js';
import { showToast } from '../components/toast.js';
import { APP_NAME } from '../utils/constants.js';

export function renderLogin(navigateFn) {
  const app = document.getElementById('app');
  app.innerHTML = `
    <div class="login-page">
      <div class="login-card">
        <div class="login-logo">SR</div>
        <h1 class="login-title">${APP_NAME}</h1>
        <p class="login-subtitle">Inicia sesión para continuar</p>
        <div class="login-error" id="login-error"></div>
        <form class="login-form" id="login-form">
          <div class="form-group">
            <label class="form-label" for="login-email">Correo electrónico</label>
            <input class="form-input" type="email" id="login-email" placeholder="tu@email.com" required autocomplete="email" />
          </div>
          <div class="form-group">
            <label class="form-label" for="login-password">Contraseña</label>
            <input class="form-input" type="password" id="login-password" placeholder="••••••••" required autocomplete="current-password" />
          </div>
          <button type="submit" class="btn btn-primary btn-lg" id="login-submit" style="width:100%; margin-top: var(--space-2);">
            Iniciar Sesión
          </button>
        </form>
      </div>
    </div>
  `;

  const form = document.getElementById('login-form');
  const errorEl = document.getElementById('login-error');
  const submitBtn = document.getElementById('login-submit');

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('login-email').value.trim();
    const password = document.getElementById('login-password').value;

    if (!email || !password) {
      errorEl.textContent = 'Por favor completa todos los campos';
      errorEl.classList.add('show');
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = 'Ingresando...';
    errorEl.classList.remove('show');

    try {
      await login(email, password);
      showToast('Bienvenido al sistema', 'success');
      navigateFn('dashboard');
    } catch (err) {
      let msg = 'Error al iniciar sesión';
      if (err.code === 'auth/user-not-found' || err.code === 'auth/wrong-password' || err.code === 'auth/invalid-credential') {
        msg = 'Correo o contraseña incorrectos';
      } else if (err.code === 'auth/too-many-requests') {
        msg = 'Demasiados intentos. Intenta más tarde';
      }
      errorEl.textContent = msg;
      errorEl.classList.add('show');
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Iniciar Sesión';
    }
  });
}
