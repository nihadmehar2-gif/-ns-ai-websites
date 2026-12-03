
'use client';

import { useEffect, useRef, useState } from 'react';

const starterPrompts = [
  { icon: '✦', title: 'Write something', detail: 'Draft an email, post or story' },
  { icon: '⌘', title: 'Learn something', detail: 'Explain a topic step by step' },
  { icon: '⌁', title: 'Code with me', detail: 'Debug, build or understand code' },
  { icon: '◎', title: 'Explore ideas', detail: 'Brainstorm your next big idea' },
];

function makeChat(title = 'New chat') {
  return {
    id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
    title,
    messages: [],
    updatedAt: Date.now()
  };
}

function formatText(text) {
  return text.split(/```/g).map((part, index) => {
    if (index % 2 === 1) {
      return (
        <pre className="code-block" key={index}>
          <code>{part.replace(/^\w+\n/, '')}</code>
        </pre>
      );
    }

    const lines = part.split('\n');

    return lines.map((line, lineIndex) => (
      <span key={`${index}-${lineIndex}`}>
        {line}
        {lineIndex < lines.length - 1 && <br />}
      </span>
    ));
  });
}

export default function Home() {
  const [chats, setChats] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [prompt, setPrompt] = useState('');
  const [busy, setBusy] = useState(false);
  const [dark, setDark] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [attachment, setAttachment] = useState(null);
  const [notice, setNotice] = useState('');

  const bottomRef = useRef(null);
  const inputRef = useRef(null);
  const fileRef = useRef(null);

  useEffect(() => {
    try {
      const saved = JSON.parse(
        localStorage.getItem('nsai-chats') || '[]'
      );

      if (saved.length) {
        setChats(saved);
        setActiveId(saved[0].id);
      } else {
        const first = makeChat();
        setChats([first]);
        setActiveId(first.id);
      }

      setDark(localStorage.getItem('nsai-theme') !== 'light');
    } catch {
      const first = makeChat();
      setChats([first]);
      setActiveId(first.id);
    }
  }, []);

  useEffect(() => {
    if (chats.length) {
      localStorage.setItem('nsai-chats', JSON.stringify(chats));
    }
  }, [chats]);

  useEffect(() => {
    localStorage.setItem('nsai-theme', dark ? 'dark' : 'light');
  }, [dark]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chats, activeId, busy]);

  const activeChat = chats.find(chat => chat.id === activeId);
  const messages = activeChat?.messages || [];

  function updateChat(id, updater) {
    setChats(current =>
      current.map(chat =>
        chat.id === id ? updater(chat) : chat
      )
    );
  }

  function newChat() {
    const chat = makeChat();

    setChats(current => [chat, ...current]);
    setActiveId(chat.id);
    setPrompt('');
    setAttachment(null);
    setMobileOpen(false);
    setNotice('');

    inputRef.current?.focus();
  }

  function removeChat(id, event) {
    event?.stopPropagation();

    const remaining = chats.filter(chat => chat.id !== id);

    if (!remaining.length) {
      const fresh = makeChat();
      setChats([fresh]);
      setActiveId(fresh.id);
    } else {
      setChats(remaining);

      if (activeId === id) {
        setActiveId(remaining[0].id);
      }
    }
  }

  async function sendMessage(textOverride) {
    const text = (textOverride ?? prompt).trim();

    if ((!text && !attachment) || busy || !activeChat) return;

    const userContent = attachment
      ? [
          {
            type: 'text',
            text: text || 'Please describe this image.'
          },
          {
            type: 'image_url',
            image_url: { url: attachment.data }
          }
        ]
      : text;

    const userMessage = {
      role: 'user',
      content: userContent,
      displayText: text || 'Image attached',
      image: attachment?.data || null
    };

    const nextMessages = [...messages, userMessage];

    updateChat(activeId, chat => ({
      ...chat,
      title: chat.messages.length
        ? chat.title
        : (text || 'Image chat').slice(0, 34),
      messages: nextMessages,
      updatedAt: Date.now()
    }));

    setPrompt('');
    setAttachment(null);
    setBusy(true);
    setNotice('');

    try {
      const apiMessages = nextMessages.map(message => ({
        role: message.role,
        content: message.content
      }));

      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          messages: apiMessages
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Unable to get a response.');
      }

      updateChat(activeId, chat => ({
        ...chat,
        messages: [
          ...chat.messages,
          {
            role: 'assistant',
            content: data.answer,
            displayText: data.answer
          }
        ],
        updatedAt: Date.now()
      }));
    } catch (error) {
      setNotice(
        error.message || 'Something went wrong. Please try again.'
      );
    } finally {
      setBusy(false);
    }
  }

  async function addFile(file) {
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setNotice('Please choose an image file.');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setNotice('Image must be smaller than 5 MB.');
      return;
    }

    const reader = new FileReader();

    reader.onload = () => {
      setAttachment({
        name: file.name,
        data: reader.result
      });
    };

    reader.readAsDataURL(file);
  }

  function handleKeyDown(event) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      sendMessage();
    }
  }

  return (
    <main className={dark ? 'app dark' : 'app light'}>

      <button
        className="mobile-scrim"
        aria-label="Close menu"
        onClick={() => setMobileOpen(false)}
        data-visible={mobileOpen}
      />

      <aside className={`sidebar ${mobileOpen ? 'sidebar-open' : ''}`}>

        <div className="side-top">

          <a
            className="brand"
            href="#"
            onClick={event => {
              event.preventDefault();
              newChat();
            }}
          >
            <span className="brand-mark">N<span>&</span>S</span>
            <span className="brand-name">N&S Ai</span>
          </a>

          <button
            className="icon-button close-menu"
            onClick={() => setMobileOpen(false)}
            aria-label="Close menu"
          >
            ✕
          </button>

          <button className="new-chat" onClick={newChat}>
            <span className="plus">＋</span>
            New chat
            <span className="shortcut">⌘ K</span>
          </button>

          <div className="side-label">YOUR CHATS</div>

          <div className="chat-list">
            {chats
              .slice()
              .sort((a, b) => b.updatedAt - a.updatedAt)
              .map(chat => (
                <button
                  key={chat.id}
                  className={`chat-item ${chat.id === activeId ? 'selected' : ''}`}
                  onClick={() => {
                    setActiveId(chat.id);
                    setMobileOpen(false);
                  }}
                >
                  <span className="chat-symbol">◷</span>
                  <span className="chat-title">{chat.title}</span>

                  <span
                    className="delete-chat"
                    role="button"
                    aria-label="Delete chat"
                    onClick={event => removeChat(chat.id, event)}
                  >
                    ×
                  </span>
                </button>
              ))}
          </div>

        </div>

        <div className="side-bottom">

          <button
            className="side-action"
            onClick={() => setDark(value => !value)}
          >
            <span>{dark ? '☼' : '☾'}</span>
            {dark ? 'Light mode' : 'Dark mode'}
          </button>

          <div className="profile">
            <div className="avatar">N</div>

            <div className="profile-copy">
              <strong>N&S Ai</strong>
              <small>Personal workspace</small>
            </div>

            <span className="more">•••</span>
          </div>

        </div>
      </aside>

      <section className="main-panel">

        <header className="topbar">

          <button
            className="icon-button menu-button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open menu"
          >
            ☰
          </button>

          <div className="model-picker">
            <span className="model-dot" />
            N&S Ai
            <span className="model-version">Standard</span>
            <span className="chevron">⌄</span>
          </div>

          <div className="top-actions">
            <span className="secure-label">
              <span className="secure-dot" />
              AI workspace
            </span>

            <button
              className="icon-button"
              onClick={() => setNotice(
                'N&S Ai connects securely through your server-side API key.'
              )}
              aria-label="Information"
            >
              ⓘ
            </button>
          </div>

        </header>

        <div className="conversation" key={activeId}>

          {messages.length === 0 ? (

            <div className="welcome">

              <div className="welcome-orb">
                <span>✳</span>
              </div>

              <div className="eyebrow">YOUR AI, YOUR WAY</div>

              <h1>
                What can I help
                <br className="mobile-break" />
                you with <span>today?</span>
              </h1>

              <p>
                Ask anything. Explore ideas, solve problems,
                and make something amazing.
              </p>

              <div className="suggestions">

                {starterPrompts.map(item => (
                  <button
                    className="suggestion"
                    key={item.title}
                    onClick={() => {
                      setPrompt(
                        item.title === 'Write something'
                          ? 'Help me write a professional email.'
                          : item.title === 'Learn something'
                          ? 'Explain an interesting topic to me step by step.'
                          : item.title === 'Code with me'
                          ? 'Help me build a simple web application.'
                          : 'Help me brainstorm some creative ideas.'
                      );

                      inputRef.current?.focus();
                    }}
                  >
                    <span className="suggestion-icon">{item.icon}</span>

                    <span>
                      <strong>{item.title}</strong>
                      <small>{item.detail}</small>
                    </span>

                    <span className="suggestion-arrow">↗</span>
                  </button>
                ))}

              </div>
            </div>

          ) : (

            <div className="messages">

              {messages.map((message, index) => (
                <div
                  className={`message-row ${message.role}`}
                  key={index}
                >

                  <div
                    className={`message-avatar ${
                      message.role === 'assistant'
                        ? 'ai-avatar'
                        : 'user-avatar'
                    }`}
                  >
                    {message.role === 'assistant' ? '✳' : 'N'}
                  </div>

                  <div className="message-body">

                    <div className="message-author">
                      {message.role === 'assistant' ? 'N&S Ai' : 'You'}
                    </div>

                    {message.image && (
                      <img
                        className="attached-image"
                        src={message.image}
                        alt="Uploaded attachment"
                      />
                    )}

                    <div className="message-text">
                      {formatText(
                        message.displayText ||
                        (
                          typeof message.content === 'string'
                            ? message.content
                            : 'Image attached'
                        )
                      )}
                    </div>

                    {message.role === 'assistant' && (
                      <div className="message-tools">
                        <button
                          onClick={() =>
                            navigator.clipboard?.writeText(
                              message.displayText || ''
                            )
                          }
                        >
                          ▢ Copy
                        </button>
                      </div>
                    )}

                  </div>
                </div>
              ))}

            </div>
          )}

          {busy && (
            <div className="message-row assistant">
              <div className="message-avatar ai-avatar">✳</div>

              <div className="message-body">
                <div className="message-author">N&S Ai</div>
                <div className="typing">
                  <i />
                  <i />
                  <i />
                </div>
              </div>
            </div>
          )}

          <div ref={bottomRef} />

        </div>

        <div className="composer-wrap">

          {notice && (
            <div className="notice">
              <span>ⓘ {notice}</span>
              <button onClick={() => setNotice('')}>×</button>
            </div>
          )}

          {attachment && (
            <div className="attachment-preview">
              <img src={attachment.data} alt="Selected upload" />
              <span>{attachment.name}</span>
              <button onClick={() => setAttachment(null)}>×</button>
            </div>
          )}

          <div className="composer">

            <textarea
              ref={inputRef}
              value={prompt}
              onChange={event => setPrompt(event.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Message N&S Ai..."
              rows={1}
              aria-label="Message N&S Ai"
            />

            <div className="composer-bottom">

              <div className="composer-tools">

                <button
                  className="tool-button"
                  onClick={() => fileRef.current?.click()}
                  title="Attach image"
                >
                  ＋ <span>Attach</span>
                </button>

                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  hidden
                  onChange={event =>
                    addFile(event.target.files?.[0])
                  }
                />

                <span className="tool-divider" />
                <span className="composer-hint">Ask anything</span>

              </div>

              <button
                className="send-button"
                disabled={busy || (!prompt.trim() && !attachment)}
                onClick={() => sendMessage()}
                aria-label="Send message"
              >
                ↑
              </button>

            </div>
          </div>

          <div className="disclaimer">
            N&S Ai can make mistakes. Check important information.
          </div>

        </div>
      </section>
    </main>
  );
        }
                  
