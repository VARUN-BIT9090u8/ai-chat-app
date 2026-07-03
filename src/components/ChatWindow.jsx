import { useState, useRef, useEffect } from 'react'
import Message from './Message'

const SUGGESTIONS = [
  "Explain React hooks with examples",
  "Write a Python function to sort a list",
  "What is machine learning?",
  "Help me debug my JavaScript code",
  "Explain the difference between SQL and NoSQL",
  "Write a responsive CSS navbar",
]

function ChatWindow({ session, loading, error, darkMode, onSend, onStop, onToggleDark, onToggleSidebar, sidebarOpen }) {
  const [input,    setInput]    = useState('')
  const [rows,     setRows]     = useState(1)
  const bottomRef  = useRef(null)
  const textareaRef = useRef(null)

  const messages = session?.messages || []

  // Auto scroll to bottom
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading])

  // Auto resize textarea
  function handleInput(e) {
    setInput(e.target.value)
    const lines = e.target.value.split('\n').length
    setRows(Math.min(lines, 6))
  }

  function handleKeyDown(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      submit()
    }
  }

  function submit() {
    if (!input.trim() || loading) return
    onSend(input.trim())
    setInput('')
    setRows(1)
  }

  return (
    <main className="chat-window">
      {/* Top bar */}
      <div className="chat-topbar">
        <div className="topbar-left">
          {!sidebarOpen && (
            <button className="icon-btn" onClick={onToggleSidebar} title="Open sidebar">☰</button>
          )}
          <div className="topbar-title">
            <span className="topbar-model">✦ Gemini 1.5 Flash</span>
          </div>
        </div>
        <div className="topbar-right">
          <button className="icon-btn" onClick={onToggleDark} title="Toggle theme">
            {darkMode ? '☀️' : '🌙'}
          </button>
        </div>
      </div>

      {/* Messages area */}
      <div className="messages-area">
        {messages.length === 0 && (
          <div className="welcome-screen">
            <div className="welcome-icon">✦</div>
            <h1 className="welcome-title">How can I help you today?</h1>
            <p className="welcome-sub">Powered by Claude · Built by Varun Bandi</p>
            <div className="suggestions-grid">
              {SUGGESTIONS.map((s, i) => (
                <button key={i} className="suggestion-btn" onClick={() => onSend(s)}>
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map(msg => (
          <Message key={msg.id} message={msg} />
        ))}

        {/* Typing indicator */}
        {loading && messages[messages.length - 1]?.typing && (
          <div className="typing-indicator">
            <span></span><span></span><span></span>
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="error-banner">
            ⚠️ {error}
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Input area */}
      <div className="input-area">
        <div className="input-box">
          <textarea
            ref={textareaRef}
            className="chat-textarea"
            placeholder="Message Varun's AI... (Shift+Enter for new line)"
            value={input}
            rows={rows}
            onChange={handleInput}
            onKeyDown={handleKeyDown}
            disabled={loading}
          />
          <div className="input-actions">
            {loading ? (
              <button className="stop-btn" onClick={onStop} title="Stop generating">
                ⏹ Stop
              </button>
            ) : (
              <button
                className={`send-btn ${input.trim() ? 'active' : ''}`}
                onClick={submit}
                disabled={!input.trim()}
                title="Send (Enter)"
              >
                ➤
              </button>
            )}
          </div>
        </div>
        <div className="input-hint">
          Claude may make mistakes. Verify important information.
        </div>
      </div>
    </main>
  )
}

export default ChatWindow