const express = require('express');
const router = express.Router();
const { db } = require('../config/firebase');
const { generateQuiz } = require('../services/grok');
const { v4: uuidv4 } = require('uuid');
const { requireAuth } = require('../middleware/auth');

// POST /api/quiz/generate — Generate a quiz from a PDF
router.post('/generate', requireAuth, async (req, res) => {
  try {
    const { pdfId, count = 10 } = req.body;

    if (!pdfId) {
      return res.status(400).json({ error: 'pdfId is required' });
    }

    const pdfDoc = await db.collection('pdfs').doc(pdfId).get();
    if (!pdfDoc.exists || pdfDoc.data().userId !== req.user.uid) {
      return res.status(404).json({ error: 'PDF not found or unauthorized' });
    }

    const pdfData = pdfDoc.data();
    if (!pdfData.extractedText) {
      return res.status(400).json({ error: 'No text extracted from this PDF' });
    }

    // Generate quiz using Gemini
    const questions = await generateQuiz(pdfData.extractedText, count);

    const quizId = uuidv4();
    const quiz = {
      id: quizId,
      pdfId,
      pdfName: pdfData.filename,
      questions,
      questionCount: questions.length,
      createdAt: new Date().toISOString(),
    };

    await db.collection('quizzes').doc(quizId).set(quiz);

    // Update PDF quiz count
    const quizSnapshot = await db.collection('quizzes').where('pdfId', '==', pdfId).get();
    await db.collection('pdfs').doc(pdfId).update({
      quizCount: quizSnapshot.size,
      updatedAt: new Date().toISOString(),
    });

    res.status(201).json(quiz);
  } catch (error) {
    console.error('Generate Quiz Error:', error);
    res.status(500).json({ error: 'Failed to generate quiz', message: error.message });
  }
});

// GET /api/quiz/:pdfId — Get all quizzes for a PDF
router.get('/:pdfId', requireAuth, async (req, res) => {
  try {
    // Verify PDF ownership first
    const pdfDoc = await db.collection('pdfs').doc(req.params.pdfId).get();
    if (!pdfDoc.exists || pdfDoc.data().userId !== req.user.uid) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    const snapshot = await db
      .collection('quizzes')
      .where('pdfId', '==', req.params.pdfId)
      .get();

    const quizzes = snapshot.docs.map((doc) => doc.data());
    quizzes.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    res.json(quizzes);
  } catch (error) {
    console.error('Get Quizzes Error:', error);
    res.status(500).json({ error: 'Failed to fetch quizzes' });
  }
});

// DELETE /api/quiz/:quizId — Delete a quiz
router.delete('/:quizId', requireAuth, async (req, res) => {
  try {
    const doc = await db.collection('quizzes').doc(req.params.quizId).get();
    if (!doc.exists) {
      return res.status(404).json({ error: 'Quiz not found' });
    }

    const data = doc.data();

    // Verify PDF ownership
    const pdfDoc = await db.collection('pdfs').doc(data.pdfId).get();
    if (!pdfDoc.exists || pdfDoc.data().userId !== req.user.uid) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    await db.collection('quizzes').doc(req.params.quizId).delete();

    // Update PDF quiz count
    const quizSnapshot = await db.collection('quizzes').where('pdfId', '==', data.pdfId).get();
    await db.collection('pdfs').doc(data.pdfId).update({
      quizCount: quizSnapshot.size,
      updatedAt: new Date().toISOString(),
    });

    res.json({ message: 'Quiz deleted successfully' });
  } catch (error) {
    console.error('Delete Quiz Error:', error);
    res.status(500).json({ error: 'Failed to delete quiz' });
  }
});

module.exports = router;
