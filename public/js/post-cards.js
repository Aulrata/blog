(function () {
  window.BlogInteractions = window.BlogInteractions || {};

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

  Object.assign(window.BlogInteractions, { setupPostCardNavigation });
})();
