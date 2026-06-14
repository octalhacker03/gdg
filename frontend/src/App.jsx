import React, { useState } from 'react';
import { Sparkles, BrainCircuit } from 'lucide-react';
import UploadState from './components/UploadState';
import ChatState from './components/ChatState';

export default function App() {
  const [activeDoc, setActiveDoc] = useState(null);
  const [messages, setMessages] = useState([]);
  const [isGenerating, setIsGenerating] = useState(false);

  const API_URL = import.meta.env.VITE_API_URL || '';

  const handleUploadSuccess = (docInfo) => {
    setActiveDoc(docInfo);
    setMessages([]);
  };

  const handleSendMessage = async (text) => {
    // 1. Create and add user message
    const userMsg = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: text
    };
    setMessages((prev) => [...prev, userMsg]);
    setIsGenerating(true);

    try {
      // 2. Query the backend chat endpoint
      const response = await fetch(`${API_URL}/api/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          documentId: activeDoc.id,
          question: text
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to get answer from Gemini.');
      }

      // 3. Create and add AI assistant response
      const aiMsg = {
        id: `ai-${Date.now()}`,
        role: 'assistant',
        content: data.answer
      };
      setMessages((prev) => [...prev, aiMsg]);
    } catch (error) {
      console.error('Error in chat request:', error);
      // Inject a system notification message into conversation logs
      const errorMsg = {
        id: `err-${Date.now()}`,
        role: 'assistant',
        content: `⚠️ **Error:** ${error.message || 'Connection lost. Please check if backend is running.'}`
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleReset = async () => {
    if (activeDoc) {
      // Proactively clean up backend in-memory storage for this PDF text
      try {
        await fetch(`${API_URL}/api/document/${activeDoc.id}`, { method: 'DELETE' });
      } catch (err) {
        console.warn('Failed to delete document from backend memory:', err);
      }
    }
    setActiveDoc(null);
    setMessages([]);
    setIsGenerating(false);
  };

  return (
    <div className="app-container">
      {/* Premium Header */}
      <header className="app-header">
        <div className="app-logo">
          <BrainCircuit size={28} />
          <span>Gemini <span className="text-gradient">PDF Insight</span></span>
        </div>
        <div style={styles.headerRight}>
          <div style={styles.modelTag}>
            <Sparkles size={12} style={{ color: 'var(--secondary)' }} />
            <span>Gemini 2.5 Flash Model</span>
          </div>
        </div>
      </header>

      {/* Dynamic View States */}
      <main className="app-main">
        {!activeDoc ? (
          <UploadState onUploadSuccess={handleUploadSuccess} />
        ) : (
          <ChatState
            activeDoc={activeDoc}
            messages={messages}
            onSendMessage={handleSendMessage}
            onReset={handleReset}
            isGenerating={isGenerating}
          />
        )}
      </main>
    </div>
  );
}

const styles = {
  headerRight: {
    display: 'flex',
    alignItems: 'center',
    gap: '1rem',
  },
  modelTag: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.4rem',
    padding: '0.4rem 0.8rem',
    borderRadius: '8px',
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    border: '1px solid var(--border-glass)',
    fontSize: '0.8rem',
    color: 'var(--text-secondary)',
    fontWeight: '500',
  }
};
