(function () {
  'use strict';

  function addChatbotAccess() {
    if (document.querySelector('.chatbot-floating-button')) return;

    var stylesheet = document.createElement('link');
    stylesheet.rel = 'stylesheet';
    stylesheet.href = 'chatbot-access.css';
    document.head.appendChild(stylesheet);

    var button = document.createElement('a');
    button.className = 'chatbot-floating-button';
    button.href = '../components/chatbot.html';
    button.setAttribute('aria-label', 'Open VERA chatbot');
    button.innerHTML = '<i class="fas fa-comment-dots" aria-hidden="true"></i><span>Open Chatbot</span>';
    document.body.appendChild(button);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', addChatbotAccess);
  } else {
    addChatbotAccess();
  }
})();
