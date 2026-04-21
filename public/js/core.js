(function () {
  function escapeHtml(value) {
    return String(value ?? '')
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&#39;');
  }

  function apiErrorMessage(data) {
    if (!data || data.message == null) return 'Ошибка запроса';
    return Array.isArray(data.message)
      ? data.message.join(', ')
      : String(data.message);
  }

  function isAuthenticated() {
    return document.body?.dataset?.authenticated === '1';
  }

  function openModal(id) {
    const modal = document.getElementById(id);
    if (modal) modal.classList.add('is-open');
  }

  function closeAllModals() {
    document.querySelectorAll('.modal.is-open').forEach((modal) => {
      modal.classList.remove('is-open');
    });
  }

  function setupModals() {
    document.querySelectorAll('[data-open-modal]').forEach((button) => {
      button.addEventListener('click', () => {
        const modalId = button.dataset.openModal;
        if (modalId) openModal(modalId);
      });
    });

    document.querySelectorAll('[data-close-modal]').forEach((button) => {
      button.addEventListener('click', closeAllModals);
    });

    document.querySelectorAll('.modal').forEach((modal) => {
      modal.addEventListener('click', (event) => {
        if (event.target === modal) closeAllModals();
      });
    });
  }

  function setupAuthForms() {
    const loginForm = document.getElementById('auth-form');
    const registerForm = document.getElementById('register-form');
    const authHint = document.getElementById('auth-hint');
    const registerHint = document.getElementById('register-hint');

    if (loginForm) {
      loginForm.addEventListener('submit', async (event) => {
        event.preventDefault();
        if (authHint) authHint.textContent = '';
        const email = document.getElementById('login-email')?.value?.trim();
        const password = document.getElementById('login-password')?.value ?? '';
        try {
          const response = await fetch('/api/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({ email, password }),
          });
          const data = await response.json().catch(() => ({}));
          if (!response.ok) {
            if (authHint) authHint.textContent = apiErrorMessage(data);
            return;
          }
          closeAllModals();
          window.location.reload();
        } catch (_e) {
          if (authHint) authHint.textContent = 'Ошибка сети.';
        }
      });
    }

    if (registerForm) {
      registerForm.addEventListener('submit', async (event) => {
        event.preventDefault();
        if (registerHint) registerHint.textContent = '';
        const name = document.getElementById('register-name')?.value?.trim();
        const email = document.getElementById('register-email')?.value?.trim();
        const password =
          document.getElementById('register-password')?.value ?? '';
        try {
          const response = await fetch('/api/auth/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({ name, email, password }),
          });
          const data = await response.json().catch(() => ({}));
          if (!response.ok) {
            if (registerHint) registerHint.textContent = apiErrorMessage(data);
            return;
          }
          closeAllModals();
          window.location.reload();
        } catch (_e) {
          if (registerHint) registerHint.textContent = 'Ошибка сети.';
        }
      });
    }

    const logoutBtn = document.getElementById('logout-btn');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', async () => {
        try {
          const response = await fetch('/api/auth/logout', {
            method: 'POST',
            credentials: 'include',
          });
          if (!response.ok) return;
          window.location.href = '/';
        } catch (_e) {
          // noop
        }
      });
    }
  }

  async function setupSessionInfo() {
    if (!isAuthenticated()) return;
    const nameNode = document.getElementById('current-user-name');
    if (!nameNode) return;
    try {
      const response = await fetch('/api/auth/me', { credentials: 'include' });
      if (!response.ok) return;
      const data = await response.json();
      if (data?.authenticated && data?.name) {
        nameNode.textContent = String(data.name);
      }
    } catch (_e) {
      // noop
    }
  }

  window.BlogCore = {
    escapeHtml,
    apiErrorMessage,
    isAuthenticated,
    setupModals,
    setupAuthForms,
    setupSessionInfo,
  };
})();
