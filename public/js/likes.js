(function () {
  window.BlogInteractions = window.BlogInteractions || {};

  function setupLikeButtons() {
    document.querySelectorAll('[data-like-post]').forEach((button) => {
      button.addEventListener('click', async (event) => {
        event.preventDefault();
        event.stopPropagation();
        const postId = button.getAttribute('data-like-post');
        if (!postId) return;
        try {
          const liked = button.classList.contains('like-btn--active');
          const response = await fetch(`/api/posts/${postId}/likes/me`, {
            method: liked ? 'DELETE' : 'PUT',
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

  Object.assign(window.BlogInteractions, { setupLikeButtons });
})();
