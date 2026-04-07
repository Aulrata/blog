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

  function setupBasicForms() {
    ['auth-form', 'register-form', 'comment-form'].forEach((formId) => {
      const form = document.getElementById(formId);
      if (!form) return;
      form.addEventListener('submit', (event) => {
        event.preventDefault();
        closeAllModals();
      });
    });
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
          body: JSON.stringify({
            title,
            content,
            image,
            hasVote: voteField.checked,
            pollOptions,
          }),
        });

        if (!response.ok) {
          hint.textContent = 'Не удалось создать пост.';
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
          });
          if (!response.ok) return;
          const data = await response.json();
          const countEl = document.querySelector(`[data-like-count="${postId}"]`);
          if (countEl) countEl.textContent = String(data.likes);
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

  setupModals();
  setupBasicForms();
  setupPublishForm();
  setupLikeButtons();
  setupCommentForm();
  setupPostCardNavigation();
})();
