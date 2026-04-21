(function () {
  window.BlogInteractions = window.BlogInteractions || {};

  function applyPollVoteUi(container, data) {
    const votes = data.pollVotes;
    const chosenId = data.userPollOptionId;
    const voted =
      typeof data.voted === 'boolean' ? data.voted : chosenId != null;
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
    const withdraw = container.querySelector('[data-poll-withdraw]');
    if (withdraw) {
      withdraw.hidden = !voted;
    }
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
          const response = await fetch(`/api/posts/${postId}/poll/votes/me`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({ optionId: Number(optionId) }),
          });
          if (!response.ok) return;
          const data = await response.json();
          applyPollVoteUi(container, data);
        } catch (_error) {
          // noop
        }
      });
    });
  }

  function setupPollWithdrawButtons() {
    if (document.documentElement.dataset.pollWithdrawBound === '1') return;
    document.documentElement.dataset.pollWithdrawBound = '1';
    document.addEventListener('click', async (event) => {
      const btn = event.target.closest('[data-poll-withdraw]');
      if (!btn) return;
      event.preventDefault();
      event.stopPropagation();
      const postId = btn.getAttribute('data-post-id');
      if (!postId) return;
      const container = btn.closest('[data-poll-post]');
      if (!container) return;
      try {
        const response = await fetch(`/api/posts/${postId}/poll/votes/me`, {
          method: 'DELETE',
          credentials: 'include',
        });
        if (!response.ok) return;
        const data = await response.json();
        applyPollVoteUi(container, data);
      } catch (_error) {
        // noop
      }
    });
  }

  Object.assign(window.BlogInteractions, {
    setupPollVoteButtons,
    setupPollWithdrawButtons,
  });
})();
