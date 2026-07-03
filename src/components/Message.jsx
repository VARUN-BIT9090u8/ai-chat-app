import { useState } from 'react'

// Simple but effective markdown + code block parser
function parseContent(text) {
  if (!text) return []

  const blocks = []
  const codeBlockRegex = /```(\w*)\n?([\s\S]*?)```/g
  let lastIndex = 0
  let match

  while ((match = codeBlockRegex.exec(text)) !== null) {
    // Text before code block
    if (match.index > lastIndex) {
      blocks.push({ type: 'text', content: text.slice(lastIndex, match.index) })
    }
    // Code block
    blocks.push({ type: 'code', lang: match[1] || 'text', content: match[2].trim() })
    lastIndex = match.index + match[0].length
  }

  // Remaining text
  if (lastIndex < text.length) {
    blocks.push({ type: 'text', content: text.slice(lastIndex) })
  }

  return blocks.length > 0 ? blocks : [{ type: 'text', content: text }]
}

// Render inline markdown: bold, italic, inline code, links
function renderInline(text) {
  // Split on inline code first
  const parts = text.split(/(`[^`]+`)/)
  return parts.map((part, i) => {
    if (part.startsWith('`') && part.endsWith('`')) {
      return <code key={i} className="inline-code">{part.slice(1, -1)}</code>
    }
    // Bold
    const boldParts = part.split(/(\*\*[^*]+\*\*)/)
    return boldParts.map((bp, j) => {
      if (bp.startsWith('**') && bp.endsWith('**')) {
        return <strong key={`${i}-${j}`}>{bp.slice(2, -2)}</strong>
      }
      return bp
    })
  })
}

// Render text block with basic markdown
function TextBlock({ content }) {
  const lines = content.split('\n')
  const elements = []
  let i = 0

  while (i < lines.length) {
    const line = lines[i]

    if (!line.trim()) {
      elements.push(<br key={i} />)
    } else if (line.startsWith('### ')) {
      elements.push(<h3 key={i} className="md-h3">{line.slice(4)}</h3>)
    } else if (line.startsWith('## ')) {
      elements.push(<h2 key={i} className="md-h2">{line.slice(3)}</h2>)
    } else if (line.startsWith('# ')) {
      elements.push(<h1 key={i} className="md-h1">{line.slice(2)}</h1>)
    } else if (line.match(/^[-*] /)) {
      elements.push(
        <div key={i} className="md-li">
          <span className="md-bullet">•</span>
          <span>{renderInline(line.slice(2))}</span>
        </div>
      )
    } else if (line.match(/^\d+\. /)) {
      const num = line.match(/^(\d+)\. /)[1]
      elements.push(
        <div key={i} className="md-li">
          <span className="md-bullet">{num}.</span>
          <span>{renderInline(line.replace(/^\d+\. /, ''))}</span>
        </div>
      )
    } else {
      elements.push(<p key={i} className="md-p">{renderInline(line)}</p>)
    }
    i++
  }

  return <div className="text-block">{elements}</div>
}

// Code block with language label + copy button
function CodeBlock({ lang, content }) {
  const [copied, setCopied] = useState(false)

  function copy() {
    navigator.clipboard.writeText(content).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    })
  }

  return (
    <div className="code-block">
      <div className="code-header">
        <span className="code-lang">{lang || 'code'}</span>
        <button className="copy-btn" onClick={copy}>
          {copied ? '✓ Copied!' : '⎘ Copy'}
        </button>
      </div>
      <pre className="code-pre"><code>{content}</code></pre>
    </div>
  )
}

function Message({ message }) {
  const [copied, setCopied] = useState(false)
  const isUser = message.role === 'user'
  const blocks = parseContent(message.content)

  function copyMessage() {
    navigator.clipboard.writeText(message.content).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    })
  }

  return (
    <div className={`message-row ${isUser ? 'user' : 'assistant'}`}>
      <div className="message-avatar">
        {isUser ? '👤' : '✦'}
      </div>
      <div className="message-content">
        <div className="message-role">{isUser ? 'You' : "Varun's AI"}</div>
        <div className="message-body">
          {message.typing && !message.content ? (
            <div className="typing-dots">
              <span></span><span></span><span></span>
            </div>
          ) : (
            blocks.map((block, i) =>
              block.type === 'code'
                ? <CodeBlock key={i} lang={block.lang} content={block.content} />
                : <TextBlock key={i} content={block.content} />
            )
          )}
        </div>
        {!isUser && message.content && (
          <div className="message-actions">
            <button className="msg-action-btn" onClick={copyMessage} title="Copy response">
              {copied ? '✓ Copied' : '⎘ Copy'}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

export default Message