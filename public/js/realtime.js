(function () {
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
      if (
        page === 'post' &&
        (payload.type === 'post_liked' ||
          payload.type === 'post_commented' ||
          payload.type === 'post_voted') &&
        window.BlogPages?.refreshCurrentPost
      ) {
        window.BlogPages.refreshCurrentPost();
        return;
      }
      if (
        (page === 'posts' || page === 'news' || page === 'profile') &&
        window.BlogPages?.refreshFeed
      ) {
        window.BlogPages.refreshFeed();
        return;
      }
      if (reloadTimer) return;
      reloadTimer = setTimeout(() => {
        window.location.reload();
      }, 700);
    };

    source.onerror = () => {
      // EventSource reconnects automatically
    };
  }

  window.BlogRealtime = { setupRealtimeUpdates };
})();
