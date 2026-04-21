(function () {
  function setupLikeButtons() {
    document.querySelectorAll('[data-like-post]').forEach((button) => {
      button.addEventListener('click', async (event) => {
        event.preventDefault();
        event.stopPropagation();
        const postId = button.getAttribute('data-like-post');
        if (!postId) return;
        try {
          const response = await fetch(`/api/posts/${postId}/like`, {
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
          const response = await fetch(`/api/posts/${postId}/poll/vote`, {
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
        const response = await fetch(`/api/posts/${postId}/comments`, {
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
                  `<div class="comment-item"><strong>${window.BlogCore.escapeHtml(comment.author)}</strong><span>${window.BlogCore.escapeHtml(comment.text)}</span></div>`,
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
        window.location.href = `/posts/${postId}`;
      });
    });
  }

  window.BlogInteractions = {
    setupLikeButtons,
    setupPollVoteButtons,
    setupCommentForm,
    setupPostCardNavigation,
  };
})();
