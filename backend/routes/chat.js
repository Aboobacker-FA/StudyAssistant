const express = require('express');
const router = express.Router();
const { db } = require('../config/firebase');
const { chatWithContext, generateSummary, explainConcept } = require('../services/grok');
const { requireAuth } = require('../middleware/auth');

// POST /api/chat — Send a message and get AI response
router.post('/', requireAuth, async (req, res) => {
  try {
    const { pdfId, message } = req.body;

    if (!pdfId || !message) {
      return res.status(400).json({ error: 'pdfId and message are required' });
    }

    // Get PDF text
    const pdfDoc = await db.collection('pdfs').doc(pdfId).get();
    if (!pdfDoc.exists || pdfDoc.data().userId !== req.user.uid) {
      return res.status(404).json({ error: 'PDF not found or unauthorized' });
    }

    const pdfData = pdfDoc.data();

    // Get existing chat history
    const chatRef = db.collection('chats').doc(pdfId);
    const chatDoc = await chatRef.get();
    let chatHistory = chatDoc.exists ? chatDoc.data().messages || [] : [];

    // Get AI response
    const aiResponse = await chatWithContext(pdfData.extractedText, message, chatHistory);

    // Update chat history
    chatHistory.push(
      { role: 'user', content: message, timestamp: new Date().toISOString() },
      { role: 'assistant', content: aiResponse, timestamp: new Date().toISOString() }
    );

    // Save to Firestore (keep last 50 messages)
    await chatRef.set({
      pdfId,
      pdfName: pdfData.filename,
      messages: chatHistory.slice(-50),
      updatedAt: new Date().toISOString(),
    });

    res.json({
      response: aiResponse,
      messageCount: chatHistory.length,
    });
  } catch (error) {
    console.error('Chat Error:', error);
    res.status(500).json({ error: 'Failed to get AI response', message: error.message });
  }
});

// GET /api/chat/:pdfId — Get chat history for a PDF
router.get('/:pdfId', requireAuth, async (req, res) => {
  try {
    // Verify PDF ownership first
    const pdfDoc = await db.collection('pdfs').doc(req.params.pdfId).get();
    if (!pdfDoc.exists || pdfDoc.data().userId !== req.user.uid) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    const chatDoc = await db.collection('chats').doc(req.params.pdfId).get();
    if (!chatDoc.exists) {
      return res.json({ messages: [] });
    }
    res.json(chatDoc.data());
  } catch (error) {
    console.error('Get Chat History Error:', error);
    res.status(500).json({ error: 'Failed to fetch chat history' });
  }
});

// POST /api/chat/summarize — Generate summary of a PDF
router.post('/summarize', requireAuth, async (req, res) => {
  try {
    const { pdfId } = req.body;
    if (!pdfId) {
      return res.status(400).json({ error: 'pdfId is required' });
    }

    const pdfDoc = await db.collection('pdfs').doc(pdfId).get();
    if (!pdfDoc.exists || pdfDoc.data().userId !== req.user.uid) {
      return res.status(404).json({ error: 'PDF not found or unauthorized' });
    }

    const summary = await generateSummary(pdfDoc.data().extractedText);
    res.json({ summary });
  } catch (error) {
    console.error('Summary Error:', error);
    res.status(500).json({ error: 'Failed to generate summary', message: error.message });
  }
});

// POST /api/chat/explain — Explain a concept from a PDF
router.post('/explain', requireAuth, async (req, res) => {
  try {
    const { pdfId, concept } = req.body;
    if (!pdfId || !concept) {
      return res.status(400).json({ error: 'pdfId and concept are required' });
    }

    const pdfDoc = await db.collection('pdfs').doc(pdfId).get();
    if (!pdfDoc.exists || pdfDoc.data().userId !== req.user.uid) {
      return res.status(404).json({ error: 'PDF not found or unauthorized' });
    }

    const explanation = await explainConcept(pdfDoc.data().extractedText, concept);
    res.json({ explanation });
  } catch (error) {
    console.error('Explain Error:', error);
    res.status(500).json({ error: 'Failed to explain concept', message: error.message });
  }
});

// DELETE /api/chat/:pdfId — Clear chat history
router.delete('/:pdfId', requireAuth, async (req, res) => {
  try {
    // Verify PDF ownership first
    const pdfDoc = await db.collection('pdfs').doc(req.params.pdfId).get();
    if (!pdfDoc.exists || pdfDoc.data().userId !== req.user.uid) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    await db.collection('chats').doc(req.params.pdfId).delete();
    res.json({ message: 'Chat history cleared' });
  } catch (error) {
    console.error('Clear Chat Error:', error);
    res.status(500).json({ error: 'Failed to clear chat history' });
  }
});

module.exports = router;
