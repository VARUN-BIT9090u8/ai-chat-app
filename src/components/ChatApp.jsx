import { useState, useEffect, useRef, useCallback } from 'react'
import Sidebar from './Sidebar'
import ChatWindow from './ChatWindow'

function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2)
}

function newSession(title = 'New Chat') {
  return { id: generateId(), title, messages: [], createdAt: Date.now() }
}

function ChatApp() {
  const [sessions, setSessions] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('chat_sessions'))
      return Array.isArray(saved) && saved.length > 0 ? saved : [newSession()]
    } catch { return [newSession()] }
  })

  const [activeId, setActiveId] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('chat_sessions'))
      return Array.isArray(saved) && saved.length > 0 ? saved[0].id : null
    } catch { return null }
  })

  const [loading,    setLoading]    = useState(false)
  const [error,      setError]      = useState(null)
  const [darkMode,   setDarkMode]   = useState(() => localStorage.getItem('chat_theme') !== 'light')
  const [sidebarOpen,setSidebarOpen]= useState(true)
  const abortRef = useRef(null)

  useEffect(() => {
    if (!activeId && sessions.length > 0) setActiveId(sessions[0].id)
  }, [sessions, activeId])

  useEffect(() => {
    localStorage.setItem('chat_sessions', JSON.stringify(sessions))
  }, [sessions])

  useEffect(() => {
    localStorage.setItem('chat_theme', darkMode ? 'dark' : 'light')
    document.documentElement.setAttribute('data-theme', darkMode ? 'dark' : 'light')
  }, [darkMode])

  const activeSession = sessions.find(s => s.id === activeId) || sessions[0]

  function createSession() {
    const s = newSession()
    setSessions(prev => [s, ...prev])
    setActiveId(s.id)
  }

  function deleteSession(id) {
    setSessions(prev => {
      const updated = prev.filter(s => s.id !== id)
      if (updated.length === 0) {
        const fresh = newSession()
        setActiveId(fresh.id)
        return [fresh]
      }
      if (activeId === id) setActiveId(updated[0].id)
      return updated
    })
  }

  function renameSession(id, title) {
    setSessions(prev => prev.map(s => s.id === id ? { ...s, title } : s))
  }

  function clearSession(id) {
    setSessions(prev => prev.map(s => s.id === id ? { ...s, messages: [] } : s))
  }

  function autoTitle(text) {
    return text.length > 40 ? text.slice(0, 40) + '…' : text
  }

  const sendMessage = useCallback(async (text) => {
    if (!text.trim() || loading) return
    setError(null)

    const userMsg = { id: generateId(), role: 'user', content: text, ts: Date.now() }
    const assistantId = generateId()

    setSessions(prev => prev.map(s => {
      if (s.id !== activeId) return s
      return {
        ...s,
        title: s.messages.length === 0 ? autoTitle(text) : s.title,
        messages: [...s.messages, userMsg, {
          id: assistantId, role: 'assistant', content: '', ts: Date.now(), typing: true
        }],
      }
    }))

    setLoading(true)

    // Build Gemini conversation history
    const history = (activeSession?.messages || []).map(m => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }]
    }))
    history.push({ role: 'user', parts: [{ text }] })

    try {
      const controller = new AbortController()
      abortRef.current = controller

      const API_KEY = import.meta.env.VITE_GEMINI_KEY
      const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${API_KEY}`

      const res = await fetch(url, {
        method: 'POST',
        signal: controller.signal,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: history,
          generationConfig: {
            maxOutputTokens: 1024,
            temperature: 0.7,
          }
        }),
      })

      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error(err?.error?.message || `API error ${res.status}`)
      }

      const data = await res.json()
      const reply = data.candidates?.[0]?.content?.parts?.[0]?.text || 'No response received.'

      setSessions(prev => prev.map(s =>
        s.id !== activeId ? s : {
          ...s,
          messages: s.messages.map(m =>
            m.id === assistantId ? { ...m, content: reply, typing: false } : m
          )
        }
      ))
    } catch (err) {
      if (err.name === 'AbortError') {
        setSessions(prev => prev.map(s =>
          s.id !== activeId ? s : {
            ...s, messages: s.messages.filter(m => m.id !== assistantId)
          }
        ))
      } else {
        setError(err.message)
        setSessions(prev => prev.map(s =>
          s.id !== activeId ? s : {
            ...s, messages: s.messages.filter(m => m.id !== assistantId)
          }
        ))
      }
    } finally {
      setLoading(false)
      abortRef.current = null
    }
  }, [activeId, activeSession, loading])

  function stopGeneration() { abortRef.current?.abort() }

  return (
    <div className={`app-root ${darkMode ? 'dark' : 'light'}`}>
      <Sidebar
        sessions={sessions}
        activeId={activeId}
        open={sidebarOpen}
        onSelect={setActiveId}
        onCreate={createSession}
        onDelete={deleteSession}
        onRename={renameSession}
        onClear={clearSession}
        onToggle={() => setSidebarOpen(v => !v)}
      />
      <ChatWindow
        session={activeSession}
        loading={loading}
        error={error}
        darkMode={darkMode}
        onSend={sendMessage}
        onStop={stopGeneration}
        onToggleDark={() => setDarkMode(v => !v)}
        onToggleSidebar={() => setSidebarOpen(v => !v)}
        sidebarOpen={sidebarOpen}
      />
    </div>
  )
}

export default ChatApp