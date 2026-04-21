(function () {
  window.BlogCore.setupModals();
  window.BlogCore.setupAuthForms();
  window.BlogCore.setupSessionInfo();
  window.BlogInteractions.setupLikeButtons();
  window.BlogInteractions.setupPollVoteButtons();
  window.BlogInteractions.setupPollWithdrawButtons();
  window.BlogInteractions.setupCommentForm();
  window.BlogInteractions.setupCommentThreadDelegation();
  window.BlogInteractions.setupPostCardNavigation();
  window.BlogRealtime.setupRealtimeUpdates();
  window.BlogPages.setupFeedPage();
  window.BlogPages.setupPostPageFromApi();
  window.BlogPages.setupPostAddPage();
  window.BlogPages.setupPostEditPage();
  window.BlogPages.setupUserSettingsPage();
})();
