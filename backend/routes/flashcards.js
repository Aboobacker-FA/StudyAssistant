const express = require('express');
const router = express.Router();
const { db } = require('../config/firebase');
const { generateFlashcards } = require('../services/grok');
const { v4: uuidv4 } = require('uuid');
const { requireAuth } = require('../middleware/auth');

// POST /api/flashcards/generate — Generate flashcards from a PDF
router.post('/generate', requireAuth, async (req, res) => {
  try {
    const { pdfId, count = 10 } = req.body;

    if (!pdfId) {
      return res.status(400).json({ error: 'pdfId is required' });
    }

    // Get PDF text from Firestore
    const pdfDoc = await db.collection('pdfs').doc(pdfId).get();
    if (!pdfDoc.exists || pdfDoc.data().userId !== req.user.uid) {
      return res.status(404).json({ error: 'PDF not found or unauthorized' });
    }

    const pdfData = pdfDoc.data();
    if (!pdfData.extractedText) {
      return res.status(400).json({ error: 'No text extracted from this PDF' });
    }

    // Generate flashcards using Gemini
    const flashcards = await generateFlashcards(pdfData.extractedText, count);

    // Save flashcard set to Firestore
    const setId = uuidv4();
    const flashcardSet = {
      id: setId,
      pdfId,
      pdfName: pdfData.filename,
      cards: flashcards,
      cardCount: flashcards.length,
      createdAt: new Date().toISOString(),
    };

    await db.collection('flashcards').doc(setId).set(flashcardSet);

    // Update PDF flashcard count
    const flashcardSnapshot = await db.collection('flashcards').where('pdfId', '==', pdfId).get();
    await db.collection('pdfs').doc(pdfId).update({
      flashcardCount: flashcardSnapshot.size,
      updatedAt: new Date().toISOString(),
    });

    res.status(201).json(flashcardSet);
  } catch (error) {
    console.error('Generate Flashcards Error:', error);
    res.status(500).json({ error: 'Failed to generate flashcards', message: error.message });
  }
});

// GET /api/flashcards/:pdfId — Get all flashcard sets for a PDF
router.get('/:pdfId', requireAuth, async (req, res) => {
  try {
    // Verify PDF ownership first
    const pdfDoc = await db.collection('pdfs').doc(req.params.pdfId).get();
    if (!pdfDoc.exists || pdfDoc.data().userId !== req.user.uid) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    const snapshot = await db
      .collection('flashcards')
      .where('pdfId', '==', req.params.pdfId)
      .get();

    const flashcardSets = snapshot.docs.map((doc) => doc.data());
    flashcardSets.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    res.json(flashcardSets);
  } catch (error) {
    console.error('Get Flashcards Error:', error);
    res.status(500).json({ error: 'Failed to fetch flashcards' });
  }
});

// DELETE /api/flashcards/set/:setId — Delete a flashcard set
router.delete('/set/:setId', requireAuth, async (req, res) => {
  try {
    const doc = await db.collection('flashcards').doc(req.params.setId).get();
    if (!doc.exists) {
      return res.status(404).json({ error: 'Flashcard set not found' });
    }

    const data = doc.data();
    
    // Verify PDF ownership
    const pdfDoc = await db.collection('pdfs').doc(data.pdfId).get();
    if (!pdfDoc.exists || pdfDoc.data().userId !== req.user.uid) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    await db.collection('flashcards').doc(req.params.setId).delete();

    // Update PDF flashcard count
    const flashcardSnapshot = await db.collection('flashcards').where('pdfId', '==', data.pdfId).get();
    await db.collection('pdfs').doc(data.pdfId).update({
      flashcardCount: flashcardSnapshot.size,
      updatedAt: new Date().toISOString(),
    });

    res.json({ message: 'Flashcard set deleted successfully' });
  } catch (error) {
    console.error('Delete Flashcard Set Error:', error);
    res.status(500).json({ error: 'Failed to delete flashcard set' });
  }
});

module.exports = router;
