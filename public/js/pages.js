(function () {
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

  async function setupFeedPage() {
    const root = document.getElementById('posts-feed-root');
    if (!root) return;
    const scope = root.getAttribute('data-feed-scope') || 'all';
    const isAuthenticated = window.BlogCore.isAuthenticated();
    const response = await fetch('/api/posts?page=1&limit=20', {
      credentials: 'include',
    });
    if (!response.ok) {
      root.innerHTML = '<p class="form-hint">Не удалось загрузить публикации.</p>';
      return;
    }
    const data = await response.json();
    const items = Array.isArray(data.items) ? data.items : [];
    const posts =
      scope === 'mine' ? items.filter((post) => post.isAuthor) : items;
    root.innerHTML = posts.length
      ? posts.map((post) => renderPostCard(post, isAuthenticated)).join('')
      : '<p class="form-hint">Публикаций пока нет.</p>';
    window.BlogInteractions.setupLikeButtons();
    window.BlogInteractions.setupPollVoteButtons();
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
        </div>`
      : '';
    const commentsHtml =
      post.comments && post.comments.length
        ? post.comments
            .map(
              (comment) =>
                `<div class="comment-item"><strong>${window.BlogCore.escapeHtml(comment.author)}</strong><span>${window.BlogCore.escapeHtml(comment.text)}</span></div>`,
            )
            .join('')
        : '<p>Комментариев пока нет.</p>';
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
      <div id="comments-list">${commentsHtml}</div>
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
      if (imageFile) image = await readFileAsDataUrl(imageFile);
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
      const patchResp = await fetch(`/api/posts/${postId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          title: document.getElementById('edit-title').value.trim(),
          content: document.getElementById('edit-content').value.trim(),
          image: document.getElementById('edit-image').value.trim(),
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
    refreshFeed: setupFeedPage,
    refreshCurrentPost: setupPostPageFromApi,
  };
})();
