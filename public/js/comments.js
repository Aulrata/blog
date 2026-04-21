(function () {
  window.BlogInteractions = window.BlogInteractions || {};

  async function refreshCommentsList(postId) {
    try {
      const r = await fetch(`/api/posts/${postId}/comments`, { credentials: 'include' });
      if (!r.ok) return;
      const comments = await r.json();
      const list = document.getElementById('comments-list');
      if (list && window.BlogPages?.renderCommentsListHtml) {
        list.innerHTML = window.BlogPages.renderCommentsListHtml(comments, postId);
      }
    } catch (_e) {
      // noop
    }
  }

  function setupCommentForm() {
    const form = document.getElementById('comment-form');
    const textArea = document.getElementById('comment-text');
    const commentsList = document.getElementById('comments-list');
    if (!form || !textArea || !commentsList) return;
    if (form.dataset.commentFormBound === '1') return;
    form.dataset.commentFormBound = '1';

    const postId = form.getAttribute('data-comment-post');
    if (!postId) return;

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      const text = textArea.value.trim();
      if (!text) return;
      try {
        const response = await fetch(`/api/posts/${postId}/comments`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({ text }),
        });
        if (!response.ok) return;
        const data = await response.json();
        if (window.BlogPages?.renderCommentsListHtml) {
          commentsList.innerHTML = window.BlogPages.renderCommentsListHtml(
            data.comments,
            postId,
          );
        }
        textArea.value = '';
      } catch (_error) {
        // noop
      }
    });
  }

  function setupCommentThreadDelegation() {
    if (document.documentElement.dataset.commentThreadDelegation === '1') return;
    document.documentElement.dataset.commentThreadDelegation = '1';

    document.addEventListener('click', async (e) => {
      const list = e.target.closest('#comments-list');
      if (!list) return;
      const postId = list.getAttribute('data-comments-post');
      if (!postId) return;

      const delBtn = e.target.closest('[data-comment-delete]');
      if (delBtn) {
        e.preventDefault();
        e.stopPropagation();
        const commentId = delBtn.getAttribute('data-comment-id');
        if (!commentId) return;
        if (!confirm('Удалить этот комментарий?')) return;
        try {
          const response = await fetch(`/api/posts/${postId}/comments/${commentId}`, {
            method: 'DELETE',
            credentials: 'include',
          });
          if (!response.ok) return;
          await refreshCommentsList(postId);
        } catch (_err) {
          // noop
        }
        return;
      }

      const editBtn = e.target.closest('[data-comment-edit]');
      if (editBtn) {
        e.preventDefault();
        e.stopPropagation();
        const commentId = editBtn.getAttribute('data-comment-id');
        const row = editBtn.closest('.comment-item');
        if (!commentId || !row || row.querySelector('.comment-item__edit')) return;
        const textEl = row.querySelector('.comment-item__text');
        if (!textEl) return;
        const current = textEl.textContent ?? '';
        textEl.hidden = true;
        const wrap = document.createElement('div');
        wrap.className = 'comment-item__edit';
        const ta = document.createElement('textarea');
        ta.className = 'comment-edit-input';
        ta.rows = 3;
        ta.value = current;
        const bar = document.createElement('div');
        bar.className = 'comment-edit-bar';
        const save = document.createElement('button');
        save.type = 'button';
        save.className = 'btn btn-primary btn-tiny';
        save.textContent = 'Сохранить';
        save.setAttribute('data-comment-save', '');
        save.setAttribute('data-post-id', postId);
        save.setAttribute('data-comment-id', String(commentId));
        const cancel = document.createElement('button');
        cancel.type = 'button';
        cancel.className = 'btn btn-ghost btn-tiny';
        cancel.textContent = 'Отмена';
        cancel.setAttribute('data-comment-cancel', '');
        bar.appendChild(save);
        bar.appendChild(cancel);
        wrap.appendChild(ta);
        wrap.appendChild(bar);
        row.appendChild(wrap);
        return;
      }

      const cancelBtn = e.target.closest('[data-comment-cancel]');
      if (cancelBtn) {
        e.preventDefault();
        e.stopPropagation();
        const row = cancelBtn.closest('.comment-item');
        const editWrap = row?.querySelector('.comment-item__edit');
        const textEl = row?.querySelector('.comment-item__text');
        if (editWrap) editWrap.remove();
        if (textEl) textEl.hidden = false;
        return;
      }

      const saveBtn = e.target.closest('[data-comment-save]');
      if (saveBtn) {
        e.preventDefault();
        e.stopPropagation();
        const pid = saveBtn.getAttribute('data-post-id');
        const cid = saveBtn.getAttribute('data-comment-id');
        const row = saveBtn.closest('.comment-item');
        const wrap = row?.querySelector('.comment-item__edit');
        const ta = wrap?.querySelector('.comment-edit-input');
        const textEl = row?.querySelector('.comment-item__text');
        if (!pid || !cid || !ta || !textEl) return;
        const next = ta.value.trim();
        if (!next) return;
        try {
          const response = await fetch(`/api/posts/${pid}/comments/${cid}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({ text: next }),
          });
          if (!response.ok) return;
          if (wrap) wrap.remove();
          textEl.textContent = next;
          textEl.hidden = false;
        } catch (_err) {
          // noop
        }
      }
    });
  }

  Object.assign(window.BlogInteractions, {
    setupCommentForm,
    setupCommentThreadDelegation,
  });
})();
