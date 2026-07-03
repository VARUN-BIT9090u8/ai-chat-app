import { useState } from 'react'

function Sidebar({ sessions, activeId, open, onSelect, onCreate, onDelete, onRename, onClear, onToggle }) {
  const [editingId, setEditingId] = useState(null)
  const [editVal,   setEditVal]   = useState('')

  function startRename(s) {
    setEditingId(s.id)
    setEditVal(s.title)
  }

  function commitRename(id) {
    if (editVal.trim()) onRename(id, editVal.trim())
    setEditingId(null)
  }

  return (
    <aside className={`sidebar ${open ? 'open' : 'closed'}`}>
      <div className="sidebar-header">
        <div className="sidebar-logo">
          <span className="logo-icon">✦</span>
          <span className="logo-text">Varun's AI</span>
        </div>
        <button className="icon-btn" onClick={onToggle} title="Close sidebar">✕</button>
      </div>

      <button className="new-chat-btn" onClick={onCreate}>
        <span>＋</span> New Chat
      </button>

      <div className="session-list">
        {sessions.length === 0 && (
          <div className="no-sessions">No chats yet</div>
        )}
        {sessions.map(s => (
          <div
            key={s.id}
            className={`session-item ${s.id === activeId ? 'active' : ''}`}
            onClick={() => onSelect(s.id)}
          >
            <span className="session-icon">💬</span>

            {editingId === s.id ? (
              <input
                className="rename-input"
                value={editVal}
                autoFocus
                onChange={e => setEditVal(e.target.value)}
                onBlur={() => commitRename(s.id)}
                onKeyDown={e => {
                  if (e.key === 'Enter') commitRename(s.id)
                  if (e.key === 'Escape') setEditingId(null)
                }}
                onClick={e => e.stopPropagation()}
              />
            ) : (
              <span className="session-title">{s.title}</span>
            )}

            <div className="session-actions">
              <button
                className="session-btn"
                title="Rename"
                onClick={e => { e.stopPropagation(); startRename(s) }}
              >✏️</button>
              <button
                className="session-btn"
                title="Clear"
                onClick={e => { e.stopPropagation(); onClear(s.id) }}
              >🗑</button>
              {sessions.length > 1 && (
                <button
                  className="session-btn danger"
                  title="Delete"
                  onClick={e => { e.stopPropagation(); onDelete(s.id) }}
                >✕</button>
              )}
            </div>
          </div>
        ))}
      </div>

      <div className="sidebar-footer">
        <div className="footer-info">
          <span className="footer-dot"></span>
          Gemini 1.5 Flash
        </div>
      </div>
    </aside>
  )
}

export default Sidebar