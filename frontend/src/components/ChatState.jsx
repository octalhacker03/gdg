import React, { useState, useEffect, useRef } from 'react';
import { FileText, Send, Sparkles, User, RefreshCw, AlertTriangle, ArrowLeft } from 'lucide-react';

export default function ChatState({ activeDoc, messages, onSendMessage, onReset, isGenerating }) {
  const [question, setQuestion] = useState('');
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  // Auto scroll to bottom
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isGenerating]);

  // Focus input on mount and when generator completes
  useEffect(() => {
    if (!isGenerating && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isGenerating]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!question.trim() || isGenerating) return;

    onSendMessage(question.trim());
    setQuestion('');
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  // Helper to parse simple markdown formatting (Bold, Bullet Lists, Headers, Numbered Lists)
  const parseBoldText = (text) => {
    const parts = text.split(/(\*\*.*?\*\*)/g);
    return parts.map((part, i) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return <strong key={i} style={{ color: '#ffffff', fontWeight: '600' }}>{part.slice(2, -2)}</strong>;
      }
      return part;
    });
  };

  const renderFormattedContent = (content) => {
    if (!content) return null;

    const lines = content.split('\n');
    let inList = false;
    let listType = null; // 'ul' or 'ol'
    const elements = [];

    const closeList = (key) => {
      if (inList) {
        inList = false;
        listType = null;
      }
    };

    lines.forEach((line, index) => {
      const trimmedLine = line.trim();

      // H3 headers
      if (trimmedLine.startsWith('### ')) {
        closeList(index);
        elements.push(
          <h4 key={index} style={{ margin: '1rem 0 0.5rem 0', color: '#ffffff', fontSize: '1rem', fontWeight: '600' }}>
            {parseBoldText(trimmedLine.substring(4))}
          </h4>
        );
        return;
      }

      // H2 headers
      if (trimmedLine.startsWith('## ')) {
        closeList(index);
        elements.push(
          <h3 key={index} style={{ margin: '1.25rem 0 0.75rem 0', color: '#ffffff', fontSize: '1.15rem', fontWeight: '600' }}>
            {parseBoldText(trimmedLine.substring(3))}
          </h3>
        );
        return;
      }

      // Bullet lists
      if (trimmedLine.startsWith('- ') || trimmedLine.startsWith('* ')) {
        if (!inList || listType !== 'ul') {
          closeList(index);
          inList = true;
          listType = 'ul';
        }
        elements.push(
          <ul key={index} style={{ marginLeft: '1.25rem', marginBottom: '0.25rem', color: 'var(--text-primary)' }}>
            <li style={{ paddingLeft: '0.25rem' }}>{parseBoldText(trimmedLine.substring(2))}</li>
          </ul>
        );
        return;
      }

      // Numbered lists
      const numMatch = trimmedLine.match(/^(\d+)\.\s(.*)/);
      if (numMatch) {
        if (!inList || listType !== 'ol') {
          closeList(index);
          inList = true;
          listType = 'ol';
        }
        elements.push(
          <ol key={index} start={numMatch[1]} style={{ marginLeft: '1.25rem', marginBottom: '0.25rem', color: 'var(--text-primary)' }}>
            <li style={{ paddingLeft: '0.25rem' }}>{parseBoldText(numMatch[2])}</li>
          </ol>
        );
        return;
      }

      // Regular paragraph or empty line
      closeList(index);
      if (trimmedLine === '') {
        elements.push(<div key={index} style={{ height: '0.75rem' }} />);
      } else {
        elements.push(
          <p key={index} style={{ marginBottom: '0.5rem', wordBreak: 'break-word' }}>
            {parseBoldText(line)}
          </p>
        );
      }
    });

    return <div className="chat-answer-md">{elements}</div>;
  };

  return (
    <div style={styles.chatLayout}>
      {/* Sidebar: Document Details */}
      <div style={styles.sidebar} className="glass-panel">
        <div style={styles.sidebarHeader}>
          <div style={styles.docIconWrapper}>
            <FileText size={28} style={{ color: 'var(--secondary)' }} />
          </div>
          <div>
            <h4 style={styles.docTitle} title={activeDoc.name}>{activeDoc.name}</h4>
            <span style={styles.docSubtitle}>{activeDoc.pages} {activeDoc.pages === 1 ? 'page' : 'pages'}</span>
          </div>
        </div>

        <div style={styles.sidebarDivider} />

        <div style={styles.sidebarInstructions}>
          <h5 style={styles.instructionsHeading}>Gemini Context Window</h5>
          <p style={styles.instructionText}>
            The backend loaded <strong>100%</strong> of this PDF's extracted text directly into the LLM context.
          </p>
          <div style={styles.badge}>
            <Sparkles size={12} style={{ color: 'var(--secondary)' }} />
            <span>gemini-2.5-flash active</span>
          </div>
          <p style={styles.instructionText}>
            Ask specific questions, ask for summaries, key bullet points, or structure checks.
          </p>
        </div>

        <button onClick={onReset} style={styles.resetBtn} className="btn btn-secondary">
          <ArrowLeft size={16} />
          <span>Upload Another PDF</span>
        </button>
      </div>

      {/* Main Chat Interface */}
      <div style={styles.chatContainer}>
        {/* Chat Header */}
        <div style={styles.chatHeader} className="glass-panel">
          <div style={styles.headerInfo}>
            <span style={styles.statusDot} />
            <div>
              <h3 style={styles.headerTitle}>Active Document Session</h3>
              <span style={styles.headerSubtitle}>{activeDoc.name}</span>
            </div>
          </div>
        </div>

        {/* Message Thread */}
        <div style={styles.messageThread}>
          {messages.length === 0 ? (
            <div style={styles.welcomeState}>
              <div style={styles.welcomeIconWrapper}>
                <Sparkles size={32} style={{ color: 'var(--primary)' }} />
              </div>
              <h2 style={styles.welcomeTitle}>Ask Gemini about this PDF</h2>
              <p style={styles.welcomeSubtitle}>
                The entire content is loaded in the context. Ask questions like:
              </p>
              <div style={styles.suggestionsContainer}>
                {[
                  "Provide a comprehensive summary of this document.",
                  "What are the main key takeaways or arguments?",
                  "Are there any discrepancies or missing details in the text?"
                ].map((s, idx) => (
                  <button
                    key={idx}
                    onClick={() => {
                      if (!isGenerating) {
                        setQuestion(s);
                        if (inputRef.current) inputRef.current.focus();
                      }
                    }}
                    style={styles.suggestionCard}
                    className="glass-panel-interactive"
                    disabled={isGenerating}
                  >
                    "{s}"
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg) => (
              <div
                key={msg.id}
                style={{
                  ...styles.messageRow,
                  justifyContent: msg.role === 'user' ? 'flex-end' : 'flex-start',
                }}
              >
                <div
                  style={{
                    ...styles.messageBubble,
                    background: msg.role === 'user' 
                      ? 'linear-gradient(135deg, rgba(139, 92, 246, 0.4) 0%, rgba(109, 40, 217, 0.4) 100%)' 
                      : 'rgba(25, 30, 56, 0.5)',
                    border: msg.role === 'user'
                      ? '1px solid rgba(139, 92, 246, 0.3)'
                      : '1px solid var(--border-glass)',
                    borderTopRightRadius: msg.role === 'user' ? '4px' : '16px',
                    borderTopLeftRadius: msg.role === 'user' ? '16px' : '4px',
                  }}
                  className="glass-panel"
                >
                  <div style={styles.bubbleHeader}>
                    {msg.role === 'user' ? (
                      <>
                        <span style={styles.roleName}>You</span>
                        <div style={{ ...styles.avatar, backgroundColor: 'rgba(255, 255, 255, 0.1)' }}>
                          <User size={12} style={{ color: '#fff' }} />
                        </div>
                      </>
                    ) : (
                      <>
                        <div style={{ ...styles.avatar, backgroundColor: 'rgba(6, 182, 212, 0.15)' }}>
                          <Sparkles size={12} style={{ color: 'var(--secondary)' }} />
                        </div>
                        <span style={{ ...styles.roleName, color: 'var(--secondary)' }}>Gemini</span>
                      </>
                    )}
                  </div>
                  <div style={styles.bubbleText}>
                    {msg.role === 'user' ? msg.content : renderFormattedContent(msg.content)}
                  </div>
                </div>
              </div>
            ))
          )}

          {isGenerating && (
            <div style={{ ...styles.messageRow, justifyContent: 'flex-start' }}>
              <div style={styles.generatingBubble} className="glass-panel">
                <div style={styles.bubbleHeader}>
                  <div style={{ ...styles.avatar, backgroundColor: 'rgba(6, 182, 212, 0.15)' }}>
                    <Sparkles size={12} style={{ color: 'var(--secondary)' }} />
                  </div>
                  <span style={{ ...styles.roleName, color: 'var(--secondary)' }}>Gemini</span>
                </div>
                <div style={styles.generatingContainer}>
                  <div style={styles.typingIndicator}>
                    <div className="typing-dot" />
                    <div className="typing-dot" />
                    <div className="typing-dot" />
                  </div>
                  <span style={styles.generatingText}>Gemini is reading the document...</span>
                </div>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input Bar */}
        <form onSubmit={handleSubmit} style={styles.inputForm} className="glass-panel">
          <textarea
            ref={inputRef}
            rows={1}
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask a question about the uploaded document..."
            style={styles.chatInput}
            disabled={isGenerating}
          />
          <button
            type="submit"
            disabled={!question.trim() || isGenerating}
            style={{
              ...styles.sendBtn,
              backgroundColor: question.trim() && !isGenerating ? 'var(--primary)' : 'rgba(255, 255, 255, 0.03)',
              color: question.trim() && !isGenerating ? '#ffffff' : 'var(--text-muted)',
              borderColor: question.trim() && !isGenerating ? 'var(--primary)' : 'var(--border-glass)',
            }}
          >
            <Send size={18} />
          </button>
        </form>
      </div>
    </div>
  );
}

const styles = {
  chatLayout: {
    display: 'grid',
    gridTemplateColumns: '280px 18fr',
    gap: '1.5rem',
    width: '100%',
    height: 'calc(100vh - 180px)',
    minHeight: '500px',
    animation: 'slideUp 0.6s cubic-bezier(0.16, 1, 0.3, 1)',
    position: 'relative',
    boxSizing: 'border-box',
  },
  sidebar: {
    padding: '1.5rem',
    display: 'flex',
    flexDirection: 'column',
    height: '100%',
  },
  sidebarHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
  },
  docIconWrapper: {
    width: '44px',
    height: '44px',
    borderRadius: '10px',
    backgroundColor: 'rgba(6, 182, 212, 0.08)',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    border: '1px solid rgba(6, 182, 212, 0.15)',
  },
  docTitle: {
    fontSize: '0.95rem',
    fontWeight: '600',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    maxWidth: '160px',
  },
  docSubtitle: {
    fontSize: '0.8rem',
    color: 'var(--text-secondary)',
  },
  sidebarDivider: {
    height: '1px',
    backgroundColor: 'var(--border-glass)',
    margin: '1.5rem 0',
  },
  sidebarInstructions: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    gap: '0.75rem',
  },
  instructionsHeading: {
    fontSize: '0.85rem',
    fontWeight: '700',
    color: 'var(--text-secondary)',
    textTransform: 'uppercase',
    letterSpacing: '0.05em',
  },
  instructionText: {
    fontSize: '0.85rem',
    color: 'var(--text-secondary)',
    lineHeight: '1.5',
  },
  badge: {
    display: 'inline-flex',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: '0.35rem',
    padding: '0.25rem 0.6rem',
    borderRadius: '9999px',
    backgroundColor: 'rgba(6, 182, 212, 0.08)',
    border: '1px solid rgba(6, 182, 212, 0.2)',
    fontSize: '0.75rem',
    fontWeight: '500',
    color: 'var(--secondary)',
  },
  resetBtn: {
    marginTop: 'auto',
    width: '100%',
  },
  chatContainer: {
    display: 'flex',
    flexDirection: 'column',
    height: '100%',
    position: 'relative',
  },
  chatHeader: {
    padding: '1rem 1.5rem',
    marginBottom: '1rem',
    borderRadius: '12px',
  },
  headerInfo: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
  },
  statusDot: {
    width: '8px',
    height: '8px',
    borderRadius: '50%',
    backgroundColor: '#10b981',
    boxShadow: '0 0 10px #10b981',
  },
  headerTitle: {
    fontSize: '0.95rem',
    fontWeight: '600',
  },
  headerSubtitle: {
    fontSize: '0.8rem',
    color: 'var(--text-secondary)',
  },
  messageThread: {
    flex: 1,
    overflowY: 'auto',
    padding: '0.5rem 0.25rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '1rem',
    marginBottom: '1rem',
  },
  welcomeState: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
    textAlign: 'center',
    padding: '2rem',
  },
  welcomeIconWrapper: {
    width: '64px',
    height: '64px',
    borderRadius: '50%',
    backgroundColor: 'rgba(139, 92, 246, 0.08)',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    border: '1px solid rgba(139, 92, 246, 0.15)',
    marginBottom: '1.5rem',
  },
  welcomeTitle: {
    fontSize: '1.75rem',
    fontWeight: '700',
    marginBottom: '0.5rem',
  },
  welcomeSubtitle: {
    color: 'var(--text-secondary)',
    marginBottom: '1.5rem',
    fontSize: '0.95rem',
  },
  suggestionsContainer: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.75rem',
    width: '100%',
    maxWidth: '450px',
  },
  suggestionCard: {
    width: '100%',
    padding: '0.85rem 1.25rem',
    textAlign: 'left',
    fontSize: '0.88rem',
    color: 'var(--text-secondary)',
    cursor: 'pointer',
    background: 'rgba(16, 22, 47, 0.4)',
    border: '1px solid var(--border-glass)',
    borderRadius: '10px',
    transition: 'var(--transition-smooth)',
  },
  messageRow: {
    display: 'flex',
    width: '100%',
  },
  messageBubble: {
    maxWidth: '78%',
    padding: '1rem 1.25rem',
    borderRadius: '16px',
  },
  generatingBubble: {
    maxWidth: '78%',
    padding: '1rem 1.25rem',
    borderRadius: '16px',
    background: 'rgba(25, 30, 56, 0.3)',
    border: '1px solid var(--border-glass)',
    borderTopRightRadius: '16px',
    borderTopLeftRadius: '4px',
  },
  bubbleHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    marginBottom: '0.5rem',
  },
  avatar: {
    width: '20px',
    height: '20px',
    borderRadius: '50%',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
  },
  roleName: {
    fontSize: '0.78rem',
    fontWeight: '700',
    color: 'var(--text-secondary)',
    textTransform: 'uppercase',
    letterSpacing: '0.05em',
  },
  bubbleText: {
    fontSize: '0.95rem',
    color: '#e2e8f0',
  },
  generatingContainer: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
  },
  typingIndicator: {
    display: 'flex',
    gap: '4px',
    alignItems: 'center',
    height: '18px',
  },
  generatingText: {
    fontSize: '0.88rem',
    color: 'var(--text-secondary)',
    fontStyle: 'italic',
  },
  inputForm: {
    display: 'flex',
    alignItems: 'center',
    padding: '0.5rem 0.75rem',
    borderRadius: '14px',
    backgroundColor: 'rgba(16, 22, 47, 0.8)',
    position: 'relative',
    boxShadow: '0 4px 24px rgba(0, 0, 0, 0.4)',
  },
  chatInput: {
    flex: 1,
    background: 'transparent',
    border: 'none',
    color: 'var(--text-primary)',
    fontSize: '0.95rem',
    fontFamily: 'var(--font-body)',
    padding: '0.6rem 0.5rem',
    resize: 'none',
    outline: 'none',
    maxHeight: '120px',
    lineHeight: '1.5',
  },
  sendBtn: {
    width: '40px',
    height: '40px',
    borderRadius: '10px',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    cursor: 'pointer',
    border: '1px solid transparent',
    transition: 'var(--transition-smooth)',
    flexShrink: 0,
  },
};

// Add CSS support for desktop/mobile responsive view structure and grid layouts
const cssRules = `
@media (max-content-width: 900px) {
  /* Dynamic grid behavior fallback to column flow */
}
`;
