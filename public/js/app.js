(function () {
  function escapeHtml(value) {
    return value
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&#39;');
  }

  function readFileAsDataUrl(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('file_read_error'));
      reader.readAsDataURL(file);
    });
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

  function apiErrorMessage(data) {
    if (!data || data.message == null) return 'Ошибка запроса';
    return Array.isArray(data.message)
      ? data.message.join(', ')
      : String(data.message);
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
          const response = await fetch('/auth/login', {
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
          const response = await fetch('/auth/register', {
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
  }

  function setupPublishForm() {
    const form = document.getElementById('publish-form');
    if (!form) return;
    const titleField = document.getElementById('post-title');
    const contentField = document.getElementById('post-content');
    const imageField = document.getElementById('post-image-url');
    const imageFileField = document.getElementById('post-image-file');
    const voteField = document.getElementById('post-vote');
    const pollBox = document.getElementById('poll-options-box');
    const pollList = document.getElementById('poll-options-list');
    const addPollOptionButton = document.getElementById('add-poll-option');
    const hint = document.getElementById('publish-hint');

    function createPollOption(value) {
      const row = document.createElement('div');
      row.className = 'poll-option-row';
      row.innerHTML = `
        <input type="text" class="poll-option-input" placeholder="Вариант ответа" value="${value || ''}">
        <button class="btn btn-ghost" type="button">Удалить</button>
      `;
      row.querySelector('button').addEventListener('click', () => {
        row.remove();
      });
      pollList.appendChild(row);
    }

    function resetPollOptions() {
      pollList.innerHTML = '';
      createPollOption('');
      createPollOption('');
    }

    voteField.addEventListener('change', () => {
      pollBox.hidden = !voteField.checked;
      if (voteField.checked && !pollList.children.length) resetPollOptions();
    });

    addPollOptionButton.addEventListener('click', () => createPollOption(''));

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      hint.textContent = '';
      const title = titleField.value.trim();
      const content = contentField.value.trim();
      if (!title || !content) {
        hint.textContent = 'Тема и текст обязательны.';
        return;
      }

      const pollOptions = Array.from(
        document.querySelectorAll('.poll-option-input'),
      )
        .map((item) => item.value.trim())
        .filter(Boolean);

      if (voteField.checked && pollOptions.length < 2) {
        hint.textContent =
          'Для голосования нужно минимум 2 варианта ответа.';
        return;
      }

      try {
        let image = imageField.value.trim();
        const file = imageFileField.files && imageFileField.files[0];
        if (file) {
          if (file.size > 5 * 1024 * 1024) {
            hint.textContent = 'Файл слишком большой. Максимум 5 МБ.';
            return;
          }
          image = await readFileAsDataUrl(file);
        }

        const response = await fetch('/posts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({
            title,
            content,
            image,
            hasVote: voteField.checked,
            pollOptions,
          }),
        });

        if (response.status === 401) {
          hint.textContent = 'Войдите в аккаунт, чтобы публиковать посты.';
          return;
        }

        if (!response.ok) {
          const data = await response.json().catch(() => ({}));
          hint.textContent = apiErrorMessage(data);
          return;
        }

        const post = await response.json();
        closeAllModals();
        window.location.href = `/post?id=${post.id}`;
      } catch (_error) {
        hint.textContent = 'Ошибка сети при создании поста.';
      }
    });

    resetPollOptions();
  }

  function setupLikeButtons() {
    document.querySelectorAll('[data-like-post]').forEach((button) => {
      button.addEventListener('click', async (event) => {
        event.preventDefault();
        event.stopPropagation();
        const postId = button.getAttribute('data-like-post');
        if (!postId) return;
        try {
          const response = await fetch(`/posts/${postId}/like`, {
            method: 'POST',
            credentials: 'include',
          });
          if (!response.ok) return;
          const data = await response.json();
          const countEl = document.querySelector(`[data-like-count="${postId}"]`);
          if (countEl) countEl.textContent = String(data.likes);
          if (typeof data.liked === 'boolean') {
            button.classList.toggle('like-btn--active', data.liked);
          }
        } catch (_error) {
          // noop
        }
      });
    });
  }

  function setupPollVoteButtons() {
    document.querySelectorAll('[data-poll-vote]').forEach((button) => {
      button.addEventListener('click', async (event) => {
        event.preventDefault();
        event.stopPropagation();
        const postId = button.getAttribute('data-post-id');
        const optionId = button.getAttribute('data-option-id');
        if (!postId || !optionId) return;
        const container = button.closest('[data-poll-post]');
        if (!container) return;
        try {
          const response = await fetch(`/posts/${postId}/poll/vote`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({ optionId: Number(optionId) }),
          });
          if (!response.ok) return;
          const data = await response.json();
          const votes = data.pollVotes;
          const chosenId = data.userPollOptionId;
          if (!Array.isArray(votes)) return;
          const buttons = container.querySelectorAll('[data-poll-vote]');
          buttons.forEach((btn, index) => {
            const span = btn.querySelector('.poll-count');
            if (span && votes[index] != null) {
              span.textContent = String(votes[index]);
            }
            const id = Number(btn.getAttribute('data-option-id'));
            btn.classList.toggle(
              'poll-vote-btn--chosen',
              chosenId != null && id === chosenId,
            );
          });
        } catch (_error) {
          // noop
        }
      });
    });
  }

  function setupCommentForm() {
    const form = document.getElementById('comment-form');
    const textArea = document.getElementById('comment-text');
    const commentsList = document.getElementById('comments-list');
    if (!form || !textArea || !commentsList) return;
    const postId = form.getAttribute('data-comment-post');
    if (!postId) return;

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      const text = textArea.value.trim();
      if (!text) return;
      try {
        const response = await fetch(`/posts/${postId}/comments`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({ text }),
        });
        if (!response.ok) return;
        const data = await response.json();
        commentsList.innerHTML = data.comments.length
          ? data.comments
              .map(
                (comment) =>
                  `<div class="comment-item"><strong>${escapeHtml(comment.author)}</strong><span>${escapeHtml(comment.text)}</span></div>`,
              )
              .join('')
          : '<p>Комментариев пока нет.</p>';
        textArea.value = '';
      } catch (_error) {
        // noop
      }
    });
  }

  function setupPostCardNavigation() {
    document.querySelectorAll('[data-open-post]').forEach((card) => {
      card.addEventListener('click', (event) => {
        if (event.target.closest('a,button,input,textarea,label,form')) return;
        const postId = card.getAttribute('data-open-post');
        if (!postId) return;
        window.location.href = `/post?id=${postId}`;
      });
    });
  }

  function setupRealtimeUpdates() {
    if (typeof EventSource === 'undefined') return;
    const source = new EventSource('/posts/events');
    const page = document.body?.dataset?.page || '';
    const currentPostId = Number(
      document.querySelector('[data-post-id]')?.getAttribute('data-post-id') || 0,
    );
    let toastTimer = null;
    let reloadTimer = null;

    function showToast(message) {
      let toast = document.getElementById('realtime-toast');
      if (!toast) {
        toast = document.createElement('div');
        toast.id = 'realtime-toast';
        toast.className = 'realtime-toast';
        document.body.appendChild(toast);
      }
      toast.textContent = message;
      toast.classList.add('is-visible');
      if (toastTimer) clearTimeout(toastTimer);
      toastTimer = setTimeout(() => {
        toast.classList.remove('is-visible');
      }, 2400);
    }

    function isRelevantEvent(event) {
      const postId = Number(event?.postId || 0);
      if (page === 'post') return currentPostId > 0 && currentPostId === postId;
      return page === 'posts' || page === 'news' || page === 'profile';
    }

    source.onmessage = (e) => {
      const payload = JSON.parse(e.data || '{}');
      if (!isRelevantEvent(payload)) return;

      const labels = {
        post_created: 'Новый пост опубликован',
        post_updated: 'Пост обновлен',
        post_deleted: 'Пост удален',
        post_liked: 'Появился новый лайк',
        post_commented: 'Новый комментарий',
        post_voted: 'Появился новый голос в опросе',
      };
      showToast(labels[payload.type] || 'Данные обновились');

      if (reloadTimer) return;
      reloadTimer = setTimeout(() => {
        window.location.reload();
      }, 700);
    };

    source.onerror = () => {
      // connection will auto-retry by EventSource
    };
  }

  setupModals();
  setupAuthForms();
  setupPublishForm();
  setupLikeButtons();
  setupPollVoteButtons();
  setupCommentForm();
  setupPostCardNavigation();
  setupRealtimeUpdates();
})();
