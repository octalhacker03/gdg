import React, { useState, useRef } from 'react';
import { UploadCloud, FileText, AlertCircle, Loader2 } from 'lucide-react';

export default function UploadState({ onUploadSuccess }) {
  const [isDragging, setIsDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadingStage, setLoadingStage] = useState(''); // 'Uploading...' or 'Extracting text...'
  const [error, setError] = useState(null);
  const [selectedFileName, setSelectedFileName] = useState('');
  const fileInputRef = useRef(null);

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const file = e.dataTransfer.files[0];
      processFile(file);
    }
  };

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files.length > 0) {
      const file = e.target.files[0];
      processFile(file);
    }
  };

  const triggerFileInput = () => {
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  const processFile = async (file) => {
    // Validation
    if (file.type !== 'application/pdf') {
      setError('Invalid file format. Please upload a PDF file.');
      return;
    }

    const maxSize = 20 * 1024 * 1024; // 20MB
    if (file.size > maxSize) {
      setError('File size too large. Maximum size is 20MB.');
      return;
    }

    setError(null);
    setLoading(true);
    setSelectedFileName(file.name);
    setLoadingStage('Uploading PDF document...');

    const formData = new FormData();
    formData.append('file', file);

    const API_URL = import.meta.env.VITE_API_URL || '';

    try {
      // Small artificial timeout update to show processing phase
      const timeoutPromise = new Promise((resolve) => {
        setTimeout(() => {
          setLoadingStage('Gemini parsing content & mapping context...');
          resolve();
        }, 1200);
      });

      const uploadPromise = fetch(`${API_URL}/api/upload`, {
        method: 'POST',
        body: formData,
      });

      const [response] = await Promise.all([uploadPromise, timeoutPromise]);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to upload document.');
      }

      console.log('Upload success:', data);
      onUploadSuccess({
        id: data.documentId,
        name: data.fileName,
        pages: data.pageCount
      });
    } catch (err) {
      console.error('Error uploading file:', err);
      setError(err.message || 'Server connection failed. Make sure the backend is running.');
      setLoading(false);
    }
  };

  return (
    <div style={styles.container}>
      <div style={styles.card} className="glass-panel">
        <h1 style={styles.title}>
          Talk to Your <span className="text-gradient">PDFs</span>
        </h1>
        <p style={styles.subtitle}>
          Upload your document and let Gemini analyze, summarize, and answer questions about its content instantly. No chunking, no text cutting.
        </p>

        {error && (
          <div style={styles.errorBanner}>
            <AlertCircle size={20} style={{ flexShrink: 0 }} />
            <span>{error}</span>
          </div>
        )}

        {loading ? (
          <div style={styles.loaderContainer}>
            <Loader2 size={48} style={styles.spinner} />
            <div style={styles.loaderDetails}>
              <FileText size={24} style={{ color: 'var(--secondary)' }} />
              <span style={styles.fileName}>{selectedFileName}</span>
            </div>
            <p style={styles.loadingText} className="pulse">{loadingStage}</p>
            <span style={styles.subLoadingText}>This might take a moment depending on the document length.</span>
          </div>
        ) : (
          <div
            style={{
              ...styles.dropZone,
              borderColor: isDragging ? 'var(--secondary)' : 'var(--border-glass)',
              backgroundColor: isDragging ? 'rgba(6, 182, 212, 0.05)' : 'rgba(16, 22, 47, 0.3)',
              boxShadow: isDragging ? '0 0 20px rgba(6, 182, 212, 0.15)' : 'none',
            }}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onClick={triggerFileInput}
          >
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              accept="application/pdf"
              style={{ display: 'none' }}
            />
            <div style={styles.dropZoneContent}>
              <div style={styles.iconContainer}>
                <UploadCloud size={40} style={{ color: isDragging ? 'var(--secondary)' : 'var(--text-secondary)' }} />
              </div>
              <h3 style={styles.dropZoneTitle}>Drag & drop your PDF file here</h3>
              <p style={styles.dropZoneSubtitle}>or click to browse from your computer</p>
              <span style={styles.limitLabel}>Supports files up to 20MB</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

const styles = {
  container: {
    width: '100%',
    maxWidth: '640px',
    margin: '2rem auto',
    animation: 'slideUp 0.6s cubic-bezier(0.16, 1, 0.3, 1)',
  },
  card: {
    padding: '3rem 2.5rem',
    textAlign: 'center',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
  },
  title: {
    fontSize: '2.5rem',
    fontWeight: '800',
    marginBottom: '1rem',
    letterSpacing: '-0.03em',
  },
  subtitle: {
    color: 'var(--text-secondary)',
    fontSize: '1rem',
    lineHeight: '1.6',
    marginBottom: '2.5rem',
    maxWidth: '500px',
  },
  errorBanner: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    padding: '1rem 1.25rem',
    borderRadius: '10px',
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    border: '1px solid rgba(239, 68, 68, 0.2)',
    color: '#fca5a5',
    width: '100%',
    textAlign: 'left',
    marginBottom: '1.5rem',
    fontSize: '0.9rem',
    animation: 'fadeIn 0.3s ease-out',
  },
  dropZone: {
    width: '100%',
    height: '240px',
    border: '2px dashed var(--border-glass)',
    borderRadius: '16px',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    cursor: 'pointer',
    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
  },
  dropZoneContent: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    pointerEvents: 'none',
  },
  iconContainer: {
    width: '72px',
    height: '72px',
    borderRadius: '50%',
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: '1.25rem',
    border: '1px solid var(--border-glass)',
  },
  dropZoneTitle: {
    fontSize: '1.15rem',
    fontWeight: '600',
    marginBottom: '0.25rem',
  },
  dropZoneSubtitle: {
    color: 'var(--text-secondary)',
    fontSize: '0.95rem',
    marginBottom: '1rem',
  },
  limitLabel: {
    color: 'var(--text-muted)',
    fontSize: '0.8rem',
  },
  loaderContainer: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    padding: '2.5rem 0',
    width: '100%',
  },
  spinner: {
    color: 'var(--primary)',
    animation: 'spin 1.5s linear infinite',
    marginBottom: '1.5rem',
  },
  loaderDetails: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    padding: '0.5rem 1rem',
    borderRadius: '8px',
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    border: '1px solid var(--border-glass)',
    marginBottom: '1rem',
    maxWidth: '85%',
  },
  fileName: {
    color: 'var(--text-primary)',
    fontWeight: '500',
    fontSize: '0.9rem',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  },
  loadingText: {
    color: 'var(--text-primary)',
    fontWeight: '600',
    fontSize: '1.1rem',
    marginBottom: '0.25rem',
  },
  subLoadingText: {
    color: 'var(--text-secondary)',
    fontSize: '0.85rem',
  },
};

// Add standard keyframe spin to header or handle in index.css if not standard
const styleSheet = document.createElement("style");
styleSheet.innerText = `
@keyframes spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}
`;
document.head.appendChild(styleSheet);
