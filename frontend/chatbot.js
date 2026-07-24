(function() {
            // Wait for the external chatbot module to be ready
            if (window.initChatbot) {
                // optional custom config: you can pass custom bot name, etc.
                window.initChatbot({
                    containerId: 'chatbotRoot',   // root element id
                    messagesId: 'chatMessages',   // where messages appear
                    inputId: 'chatInput',         // textarea id
                    sendBtnId: 'chatSendBtn',     // button id
                    botName: 'Assistant',
                    initialMessages: [
                        { text: '👋 Hello! I\'m your reusable chatbot.', sender: 'bot' },
                        { text: 'Ask me anything — or just say hi.', sender: 'bot' }
                    ]
                });
            } else {
                console.warn('chatbot.js not loaded. Make sure chatbot.js is in the same folder.');
            }
        })();