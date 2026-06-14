import express from 'express';
import multer from 'multer';
import pdf from 'pdf-parse/lib/pdf-parse.js'; // Use the direct entry point for better ESM compatibility if needed, or standard 'pdf-parse'
import cors from 'cors';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';
import crypto from 'crypto';

// Load environment variables
dotenv.config();

const app = express();
const port = process.env.PORT || 5000;

// Enable CORS for frontend communication
app.use(cors());
app.use(express.json());

// In-memory store for parsed PDF text
// Key: documentId, Value: { fileName, text, pageCount }
const documentStore = new Map();

// Configure multer for memory storage (files stored as buffer)
const storage = multer.memoryStorage();
const upload = multer({
  storage: storage,
  limits: { fileSize: 20 * 1024 * 1024 } // Limit PDF files to 20MB
});

// Root check endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'healthy', documentsStored: documentStore.size });
});

// Upload Endpoint
app.post('/api/upload', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded. Please upload a PDF file.' });
    }

    if (req.file.mimetype !== 'application/pdf') {
      return res.status(400).json({ error: 'Invalid file type. Only PDF files are allowed.' });
    }

    console.log(`Received file: ${req.file.originalname} (${req.file.size} bytes). Parsing...`);

    // Parse the PDF buffer
    let pdfData;
    try {
      // Some environments have trouble with default ESM import of pdf-parse.
      // We import it dynamically or run it directly. Let's run it.
      // pdf-parse library exports a function by default.
      // We will try importing it dynamically or using the imported 'pdf' object.
      const parsePdf = typeof pdf === 'function' ? pdf : (await import('pdf-parse')).default;
      pdfData = await parsePdf(req.file.buffer);
    } catch (parseErr) {
      console.error('PDF Parse Error:', parseErr);
      return res.status(500).json({
        error: 'Failed to extract text from the PDF file. The document might be password-protected or corrupted.'
      });
    }

    const textContent = pdfData.text || '';
    if (!textContent.trim()) {
      return res.status(400).json({
        error: 'The uploaded PDF appears to be empty or contains only images (scanned PDF without OCR).'
      });
    }

    // Generate a unique ID for the document
    const documentId = crypto.randomUUID();

    // Store in memory
    documentStore.set(documentId, {
      fileName: req.file.originalname,
      text: textContent,
      pageCount: pdfData.numpages || 1
    });

    console.log(`Successfully parsed ${req.file.originalname}. Stored with ID: ${documentId}`);

    // Return the metadata back to the client
    res.json({
      documentId,
      fileName: req.file.originalname,
      pageCount: pdfData.numpages || 1,
      message: 'PDF successfully uploaded and parsed.'
    });
  } catch (error) {
    console.error('Upload handler error:', error);
    res.status(500).json({ error: 'An unexpected error occurred during file upload.' });
  }
});

// Chat / Query Endpoint
app.post('/api/chat', async (req, res) => {
  try {
    const { documentId, question } = req.body;

    if (!documentId) {
      return res.status(400).json({ error: 'Document ID is required.' });
    }

    if (!question || !question.trim()) {
      return res.status(400).json({ error: 'Question is required.' });
    }

    // Retrieve document text from memory
    const document = documentStore.get(documentId);
    if (!document) {
      return res.status(404).json({ error: 'Document not found. Please upload the PDF again.' });
    }

    // Initialize Gemini Client
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      console.error('GEMINI_API_KEY is not defined in environment variables.');
      return res.status(500).json({
        error: 'Gemini API Key is missing on the server. Please set the GEMINI_API_KEY environment variable.'
      });
    }

    console.log(`Processing question for document: "${document.fileName}"`);

    const ai = new GoogleGenAI({ apiKey });

    // Construct prompt placing the whole document text into the context window
    const combinedPrompt = `You are a precise document-analysis assistant. Below is the text extracted from the document "${document.fileName}".

Your task is to answer the user's question strictly using the information from the document.
Follow these guidelines:
1. Provide a detailed, accurate answer based ONLY on the provided text.
2. If the text does not contain the answer, state: "I cannot find the answer to this question in the uploaded document." Do not try to make up information.
3. Keep your answers clear, well-structured, and helpful. Use formatting (bullet points, bold text) if it improves readability.

--- START OF DOCUMENT TEXT ---
${document.text}
--- END OF DOCUMENT TEXT ---

User Question: ${question}

Provide your answer below:`;

    // Call Gemini API using gemini-2.5-flash for its massive context window
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: combinedPrompt
    });

    const answer = response.text;
    console.log(`Generated answer successfully for query: "${question.substring(0, 40)}..."`);

    res.json({ answer });
  } catch (error) {
    console.error('Chat handler error:', error);
    res.status(500).json({
      error: 'Failed to generate a response from Gemini. Please check your API key and network connection.'
    });
  }
});

// Route for deleting a document (clean up memory if user switches or closes)
app.delete('/api/document/:id', (req, res) => {
  const { id } = req.params;
  if (documentStore.has(id)) {
    const doc = documentStore.get(id);
    documentStore.delete(id);
    console.log(`Cleaned up document memory for ID: ${id} ("${doc.fileName}")`);
    return res.json({ message: 'Document cleared from memory.' });
  }
  res.status(404).json({ error: 'Document not found.' });
});

// Start the Express server
app.listen(port, () => {
  console.log(`===============================================`);
  console.log(`  PDF Chat Backend server is running!`);
  console.log(`  Local Address: http://localhost:${port}`);
  console.log(`  Health Check:  http://localhost:${port}/api/health`);
  console.log(`===============================================`);
});
