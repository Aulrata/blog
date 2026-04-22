(function () {
  function getSessionUserId() {
    const raw = document.body?.dataset?.sessionUserId;
    if (raw == null || raw === '') return null;
    const n = Number(raw);
    return Number.isFinite(n) && n > 0 ? n : null;
  }

  function normalizeCommentShape(c) {
    if (!c || c.id == null) return null;
    const authorObj = c.author && typeof c.author === 'object' ? c.author : null;
    const authorId = authorObj?.id ?? c.authorId;
    const author = authorObj?.name ?? c.author ?? '';
    if (authorId == null) return null;
    return { id: c.id, authorId, author, text: c.text ?? '' };
  }

  function renderCommentItem(comment, postId) {
    const sid = getSessionUserId();
    const isOwn = sid != null && comment.authorId === sid;
    const actions = isOwn
      ? `<span class="comment-item__actions">
          <button type="button" class="btn btn-ghost btn-tiny" data-comment-edit data-post-id="${postId}" data-comment-id="${comment.id}">Изменить</button>
          <button type="button" class="btn btn-danger btn-tiny" data-comment-delete data-post-id="${postId}" data-comment-id="${comment.id}">Удалить</button>
        </span>`
      : '';
    return `<div class="comment-item" data-comment-id="${comment.id}">
      <div class="comment-item__head">
        <strong>${window.BlogCore.escapeHtml(comment.author)}</strong>
        ${actions}
      </div>
      <div class="comment-item__text">${window.BlogCore.escapeHtml(comment.text)}</div>
    </div>`;
  }

  function renderCommentsListHtml(comments, postId) {
    const items = (Array.isArray(comments) ? comments : [])
      .map(normalizeCommentShape)
      .filter(Boolean);
    if (!items.length) {
      return '<p>Комментариев пока нет.</p>';
    }
    return items.map((c) => renderCommentItem(c, postId)).join('');
  }

  function renderPostCard(post, isAuthenticated) {
    const image = post.image
      ? `<img class="post-image" src="${window.BlogCore.escapeHtml(post.image)}" alt="${window.BlogCore.escapeHtml(post.title)}">`
      : '';
    const poll = post.hasVote
      ? `<div class="card-poll" data-poll-post="${post.id}">
          <div class="post-meta">Голосование:</div>
          ${post.pollOptions
            .map((option, index) => {
              const optId = post.pollOptionIds[index];
              const count = post.pollVotes[index] || 0;
              if (isAuthenticated) {
                const chosen =
                  post.userPollOptionId === optId ? ' poll-vote-btn--chosen' : '';
                return `<button class="poll-vote-btn${chosen}" type="button" data-poll-vote data-post-id="${post.id}" data-option-id="${optId}">${window.BlogCore.escapeHtml(option)} (<span class="poll-count">${count}</span>)</button>`;
              }
              return `<button class="poll-vote-btn" type="button" disabled>${window.BlogCore.escapeHtml(option)} (${count})</button>`;
            })
            .join('')}
          ${
            isAuthenticated
              ? `<button type="button" class="poll-withdraw-btn btn btn-ghost btn-tiny" data-poll-withdraw data-post-id="${post.id}"${post.votedByUser ? '' : ' hidden'}>Отозвать голос</button>`
              : ''
          }
        </div>`
      : '';
    return `<article class="post-card" data-open-post="${post.id}">
      ${image}
      <div class="post-body">
        <h3 class="post-title">${window.BlogCore.escapeHtml(post.title)}</h3>
        <div class="post-meta">${window.BlogCore.escapeHtml(post.author)}</div>
        <p>${window.BlogCore.escapeHtml(post.content)}</p>
        ${poll}
        <div class="post-footer">
          ${
            isAuthenticated
              ? `<button class="like-btn ${post.likedByUser ? 'like-btn--active' : ''}" type="button" data-like-post="${post.id}"><span class="like-icon" aria-hidden="true">❤️</span> <span data-like-count="${post.id}">${post.likes}</span></button>${post.isAuthor ? `<a class="btn btn-ghost" href="/posts/${post.id}/edit">Редактировать</a>` : ''}`
              : `<span class="like-btn like-btn-readonly"><span class="like-icon" aria-hidden="true">❤️</span> ${post.likes}</span>`
          }
          <a class="btn btn-secondary" href="/posts/${post.id}">Читать</a>
        </div>
      </div>
    </article>`;
  }

  async function setupUserSettingsPage() {
    const root = document.getElementById('user-settings-root');
    if (!root || root.dataset.settingsBound === '1') return;
    const userId = Number(root.getAttribute('data-settings-user-id') || '0');
    if (!userId) return;
    root.dataset.settingsBound = '1';

    const gate = document.getElementById('user-settings-gate');
    const wrap = document.getElementById('user-settings-form-wrap');
    const nameInput = document.getElementById('user-settings-name');
    const newPwdInput = document.getElementById('user-settings-new-password');
    const curPwdInput = document.getElementById('user-settings-current-password');
    const hint = document.getElementById('user-settings-hint');
    const form = document.getElementById('user-settings-form');
    const emailLine = document.getElementById('user-settings-email-line');
    const emailSpan = document.getElementById('user-settings-email');

    let userResp;
    try {
      userResp = await fetch(`/api/users/${userId}`, { credentials: 'include' });
    } catch (_e) {
      root.dataset.settingsBound = '';
      if (gate) gate.innerHTML = '<p class="form-hint">Ошибка сети.</p>';
      return;
    }

    if (!userResp.ok) {
      root.dataset.settingsBound = '';
      if (gate) {
        gate.innerHTML =
          userResp.status === 404
            ? '<p class="form-hint">Пользователь не найден.</p>'
            : '<p class="form-hint">Не удалось загрузить данные.</p>';
      }
      return;
    }

    const userState = await userResp.json().catch(() => null);
    if (!userState || typeof userState.email !== 'string') {
      root.dataset.settingsBound = '';
      window.location.replace(`/user/${userId}`);
      return;
    }

    if (gate) gate.innerHTML = '';
    if (wrap) wrap.hidden = false;

    if (emailLine && emailSpan) {
      emailSpan.textContent = userState.email;
      emailLine.hidden = false;
    }
    if (nameInput) nameInput.value = userState.name || '';

    let profile = { ...userState };

    form?.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (!hint) return;
      hint.textContent = '';

      const body = {};
      const nameVal = nameInput?.value.trim() ?? '';
      if (nameVal && nameVal !== profile.name) {
        body.name = nameVal;
      }
      const newPw = newPwdInput?.value ?? '';
      if (newPw.length > 0) {
        body.newPassword = newPw;
        body.currentPassword = curPwdInput?.value ?? '';
      }

      if (Object.keys(body).length === 0) {
        hint.textContent = 'Нет изменений для сохранения.';
        return;
      }

      try {
        const patchResp = await fetch(`/api/users/${userId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify(body),
        });
        const data = await patchResp.json().catch(() => ({}));
        if (!patchResp.ok) {
          hint.textContent = window.BlogCore.apiErrorMessage(data);
          return;
        }
        profile = { ...profile, ...data };
        if (nameInput) nameInput.value = profile.name || '';
        if (newPwdInput) newPwdInput.value = '';
        if (curPwdInput) curPwdInput.value = '';
        hint.textContent = 'Сохранено.';
        document.title = `Блог | Настройки — ${profile.name || ''}`;
      } catch (_e) {
        hint.textContent = 'Ошибка сети.';
      }
    });

    document.getElementById('user-settings-delete')?.addEventListener('click', async () => {
      if (!hint) return;
      hint.textContent = '';
      if (
        !confirm(
          'Удалить аккаунт безвозвратно? Все ваши посты и комментарии будут удалены.',
        )
      ) {
        return;
      }
      try {
        const delResp = await fetch(`/api/users/${userId}`, {
          method: 'DELETE',
          credentials: 'include',
        });
        const data = await delResp.json().catch(() => ({}));
        if (!delResp.ok) {
          hint.textContent = window.BlogCore.apiErrorMessage(data);
          return;
        }
        window.location.href = '/';
      } catch (_e) {
        hint.textContent = 'Ошибка сети.';
      }
    });
  }

  async function setupFeedPage() {
    const root = document.getElementById('posts-feed-root');
    if (!root) return;
    const scope = root.getAttribute('data-feed-scope') || 'all';
    const profileAttr = root.getAttribute('data-profile-user-id');
    const profileUserId =
      profileAttr != null && profileAttr !== '' ? Number(profileAttr) : NaN;
    const isAuthenticated = window.BlogCore.isAuthenticated();

    if (!Number.isNaN(profileUserId) && profileUserId > 0) {
      const userResp = await fetch(`/api/users/${profileUserId}`, {
        credentials: 'include',
      });
      if (!userResp.ok) {
        if (userResp.status === 404) {
          root.innerHTML = '<p class="form-hint">Пользователь не найден.</p>';
          const h1 = document.querySelector('.page-title h1');
          const desc = document.querySelector('.page-title p');
          if (h1) h1.textContent = 'Не найдено';
          if (desc) desc.textContent = '';
          document.title = 'Блог | Пользователь не найден';
          return;
        }
        root.innerHTML = '<p class="form-hint">Не удалось загрузить профиль.</p>';
        return;
      }
      const user = await userResp.json();
      const h1 = document.querySelector('.page-title h1');
      const desc = document.querySelector('.page-title p');
      if (h1) h1.textContent = user.name || 'Пользователь';
      if (desc) desc.textContent = 'Публикации пользователя.';
      document.title = `Блог | ${user.name || 'Профиль'}`;
    }

    const response = await fetch('/api/posts?page=1&limit=20', {
      credentials: 'include',
    });
    if (!response.ok) {
      root.innerHTML = '<p class="form-hint">Не удалось загрузить публикации.</p>';
      return;
    }
    const data = await response.json();
    const items = Array.isArray(data.items) ? data.items : [];
    let posts = items;
    if (!Number.isNaN(profileUserId) && profileUserId > 0) {
      posts = items.filter((post) => post.authorId === profileUserId);
    } else if (scope === 'mine') {
      posts = items.filter((post) => post.isAuthor);
    }
    root.innerHTML = posts.length
      ? posts.map((post) => renderPostCard(post, isAuthenticated)).join('')
      : '<p class="form-hint">Публикаций пока нет.</p>';
    window.BlogInteractions.setupLikeButtons();
    window.BlogInteractions.setupPollVoteButtons();
    window.BlogInteractions.setupPollWithdrawButtons();
    window.BlogInteractions.setupPostCardNavigation();
  }

  function renderPostPage(post, isAuthenticated) {
    const imageBlock = post.image
      ? `<img class="post-image" src="${window.BlogCore.escapeHtml(post.image)}" alt="${window.BlogCore.escapeHtml(post.title)}">`
      : '';
    const pollBlock = post.hasVote
      ? `<div class="card-poll" data-poll-post="${post.id}">
          <div class="post-meta">Голосование:</div>
          ${post.pollOptions
            .map((option, index) => {
              const optId = post.pollOptionIds[index];
              const count = post.pollVotes[index] || 0;
              if (isAuthenticated) {
                const chosen =
                  post.userPollOptionId === optId ? ' poll-vote-btn--chosen' : '';
                return `<button class="poll-vote-btn${chosen}" type="button" data-poll-vote data-post-id="${post.id}" data-option-id="${optId}">${window.BlogCore.escapeHtml(option)} (<span class="poll-count">${count}</span>)</button>`;
              }
              return `<button class="poll-vote-btn" type="button" disabled>${window.BlogCore.escapeHtml(option)} (${count})</button>`;
            })
            .join('')}
          ${
            isAuthenticated
              ? `<button type="button" class="poll-withdraw-btn btn btn-ghost btn-tiny" data-poll-withdraw data-post-id="${post.id}"${post.votedByUser ? '' : ' hidden'}>Отозвать голос</button>`
              : ''
          }
        </div>`
      : '';
    const commentsHtml = renderCommentsListHtml(post.comments, post.id);
    return `<article class="post-full" data-post-id="${post.id}">
      <h2>${window.BlogCore.escapeHtml(post.title)}</h2>
      <div class="post-meta">Автор: ${window.BlogCore.escapeHtml(post.author)}</div>
      ${imageBlock}
      <p>${window.BlogCore.escapeHtml(post.content)}</p>
      ${pollBlock}
      <div class="post-footer">
      ${
        isAuthenticated
          ? `<button class="like-btn ${post.likedByUser ? 'like-btn--active' : ''}" type="button" data-like-post="${post.id}"><span class="like-icon" aria-hidden="true">❤️</span> <span data-like-count="${post.id}">${post.likes}</span></button>${post.isAuthor ? `<a class="btn btn-ghost" href="/posts/${post.id}/edit">Редактировать</a>` : ''}`
          : `<span class="like-btn like-btn-readonly"><span class="like-icon" aria-hidden="true">❤️</span> ${post.likes}</span>`
      }
      </div>
    </article>
    <section class="comments-box">
      <h2>Комментарии</h2>
      ${
        isAuthenticated
          ? `<form class="comment-form" id="comment-form" data-comment-post="${post.id}">
              <textarea id="comment-text" rows="3" placeholder="Написать комментарий..." required></textarea>
              <button class="btn btn-primary" type="submit">Отправить</button>
            </form>`
          : '<p class="form-hint">Войдите, чтобы оставлять комментарии.</p>'
      }
      <div id="comments-list" data-comments-post="${post.id}">${commentsHtml}</div>
    </section>`;
  }

  async function setupPostPageFromApi() {
    const root = document.getElementById('post-page-root');
    if (!root) return;
    const postId = Number(root.getAttribute('data-post-id') || 0);
    if (!postId) return;
    const response = await fetch(`/api/posts/${postId}`, { credentials: 'include' });
    if (!response.ok) {
      root.innerHTML = '<p class="form-hint">Не удалось загрузить публикацию.</p>';
      return;
    }
    const post = await response.json();
    root.innerHTML = renderPostPage(post, window.BlogCore.isAuthenticated());
    window.BlogInteractions.setupLikeButtons();
    window.BlogInteractions.setupPollVoteButtons();
    window.BlogInteractions.setupPollWithdrawButtons();
    window.BlogInteractions.setupCommentForm();
  }

  function readFileAsDataUrl(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('file_read_error'));
      reader.readAsDataURL(file);
    });
  }

  /** Сначала S3 через API; при 503 (хранилище не настроено) — data URL для локальной разработки. */
  async function imageFromFileInput(file) {
    const formData = new FormData();
    formData.append('file', file);
    const response = await fetch('/api/upload/image', {
      method: 'POST',
      body: formData,
      credentials: 'include',
    });
    const data = await response.json().catch(() => ({}));
    if (response.ok && data.url) return String(data.url);
    if (response.status === 503) return readFileAsDataUrl(file);
    throw new Error(window.BlogCore.apiErrorMessage(data) || 'upload_failed');
  }

  function renderPostAddForm() {
    return `<form id="post-add-form">
      <label>Тема <input id="add-title" type="text" required maxlength="120"></label>
      <label>Текст <textarea id="add-content" rows="6" required></textarea></label>
      <label>Ссылка на фото <input id="add-image-url" type="url" placeholder="https://..."></label>
      <label>Или загрузить фото <input id="add-image-file" type="file" accept="image/*"></label>
      <label class="checkbox-line"><input id="add-vote" type="checkbox">Добавить голосование</label>
      <div class="poll-options" id="add-poll-options-box" hidden>
        <div class="poll-options-head"><span>Варианты ответа</span><button class="btn btn-secondary" id="add-poll-option-btn" type="button">+ Добавить вариант</button></div>
        <div id="add-poll-options-list"></div>
      </div>
      <p class="form-hint" id="add-post-hint"></p>
      <button class="btn btn-primary" type="submit">Создать</button>
    </form>`;
  }

  function setupPostAddPage() {
    const root = document.getElementById('post-add-root');
    if (!root) return;
    if (!window.BlogCore.isAuthenticated()) {
      root.innerHTML = '<p class="form-hint">Войдите, чтобы создать пост.</p>';
      return;
    }
    root.innerHTML = renderPostAddForm();
    const form = document.getElementById('post-add-form');
    const hint = document.getElementById('add-post-hint');
    const voteField = document.getElementById('add-vote');
    const pollBox = document.getElementById('add-poll-options-box');
    const pollList = document.getElementById('add-poll-options-list');
    const addPollOptionBtn = document.getElementById('add-poll-option-btn');
    function createPollOption(value) {
      const row = document.createElement('div');
      row.className = 'poll-option-row';
      row.innerHTML = `<input type="text" class="poll-option-input" placeholder="Вариант ответа" value="${window.BlogCore.escapeHtml(value || '')}"><button class="btn btn-ghost" type="button">Удалить</button>`;
      row.querySelector('button').addEventListener('click', () => row.remove());
      pollList.appendChild(row);
    }
    createPollOption('');
    createPollOption('');
    voteField.addEventListener('change', () => {
      pollBox.hidden = !voteField.checked;
    });
    addPollOptionBtn.addEventListener('click', () => createPollOption(''));
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      hint.textContent = '';
      let image = document.getElementById('add-image-url').value.trim();
      const imageFile = document.getElementById('add-image-file').files?.[0];
      if (imageFile) {
        try {
          image = await imageFromFileInput(imageFile);
        } catch (e) {
          hint.textContent = e.message || 'Не удалось загрузить файл';
          return;
        }
      }
      const pollOptions = Array.from(document.querySelectorAll('.poll-option-input'))
        .map((x) => x.value.trim())
        .filter(Boolean);
      const response = await fetch('/api/posts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          title: document.getElementById('add-title').value.trim(),
          content: document.getElementById('add-content').value.trim(),
          image,
          hasVote: voteField.checked,
          pollOptions,
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        hint.textContent = window.BlogCore.apiErrorMessage(data);
        return;
      }
      window.location.href = `/posts/${data.id}`;
    });
  }

  async function setupPostEditPage() {
    const root = document.getElementById('post-edit-root');
    if (!root) return;
    const postId = Number(root.getAttribute('data-post-id') || 0);
    if (!postId) return;
    const response = await fetch(`/api/posts/${postId}`, { credentials: 'include' });
    if (!response.ok) {
      root.innerHTML = '<p class="form-hint">Не удалось загрузить пост для редактирования.</p>';
      return;
    }
    const post = await response.json();
    if (!post.isAuthor) {
      root.innerHTML = '<p class="form-hint">Редактирование доступно только автору.</p>';
      return;
    }
    root.innerHTML = `<form id="post-edit-form" data-post-id="${post.id}">
      <label>Тема <input id="edit-title" type="text" required maxlength="120" value="${window.BlogCore.escapeHtml(post.title)}"></label>
      <label>Текст <textarea id="edit-content" rows="6" required>${window.BlogCore.escapeHtml(post.content)}</textarea></label>
      <label>Ссылка на фото <input id="edit-image" type="url" placeholder="https://..." value="${window.BlogCore.escapeHtml(post.image || '')}"></label>
      <label>Или новый файл <input id="edit-image-file" type="file" accept="image/*"></label>
      <p class="form-hint" id="edit-post-hint"></p>
      <div class="post-footer">
        <button class="btn btn-primary" type="submit">Сохранить</button>
        <button class="btn btn-ghost" type="button" id="delete-post-btn">Удалить пост</button>
      </div>
    </form>`;
    const form = document.getElementById('post-edit-form');
    const hint = document.getElementById('edit-post-hint');
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      let image = document.getElementById('edit-image').value.trim();
      const imageFile = document.getElementById('edit-image-file').files?.[0];
      if (imageFile) {
        try {
          image = await imageFromFileInput(imageFile);
        } catch (e) {
          hint.textContent = e.message || 'Не удалось загрузить файл';
          return;
        }
      }
      const patchResp = await fetch(`/api/posts/${postId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          title: document.getElementById('edit-title').value.trim(),
          content: document.getElementById('edit-content').value.trim(),
          image,
        }),
      });
      if (!patchResp.ok) {
        const data = await patchResp.json().catch(() => ({}));
        hint.textContent = window.BlogCore.apiErrorMessage(data);
        return;
      }
      window.location.href = `/posts/${postId}`;
    });
    document.getElementById('delete-post-btn').addEventListener('click', async () => {
      if (!confirm('Удалить пост?')) return;
      const delResp = await fetch(`/api/posts/${postId}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      if (!delResp.ok) {
        const data = await delResp.json().catch(() => ({}));
        hint.textContent = window.BlogCore.apiErrorMessage(data);
        return;
      }
      window.location.href = '/posts';
    });
  }

  window.BlogPages = {
    setupFeedPage,
    setupPostPageFromApi,
    setupPostAddPage,
    setupPostEditPage,
    setupUserSettingsPage,
    renderCommentsListHtml,
    refreshFeed: setupFeedPage,
    refreshCurrentPost: setupPostPageFromApi,
  };
})();
