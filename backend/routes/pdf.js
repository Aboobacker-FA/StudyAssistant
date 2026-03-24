const express = require('express');
const router = express.Router();
const multer = require('multer');
const pdfParse = require('pdf-parse');
const { v4: uuidv4 } = require('uuid');
const { db } = require('../config/firebase');
const path = require('path');
const fs = require('fs');
const { requireAuth } = require('../middleware/auth');

// Configure multer for file uploads
const uploadsDir = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadsDir),
  filename: (req, file, cb) => {
    const uniqueName = `${Date.now()}-${file.originalname}`;
    cb(null, uniqueName);
  },
});

const upload = multer({
  storage,
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'application/pdf') {
      cb(null, true);
    } else {
      cb(new Error('Only PDF files are allowed'), false);
    }
  },
  limits: { fileSize: 20 * 1024 * 1024 }, // 20MB max
});

// POST /api/pdf/upload — Upload and process a PDF
router.post('/upload', requireAuth, upload.single('pdf'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No PDF file uploaded' });
    }

    // Read and parse the PDF
    const pdfBuffer = fs.readFileSync(req.file.path);
    const pdfData = await pdfParse(pdfBuffer);

    const pdfId = uuidv4();
    const pdfDoc = {
      id: pdfId,
      userId: req.user.uid,
      filename: req.file.originalname,
      filepath: req.file.filename,
      fileSize: req.file.size,
      pageCount: pdfData.numpages,
      extractedText: pdfData.text,
      flashcardCount: 0,
      quizCount: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    // Store in Firestore
    await db.collection('pdfs').doc(pdfId).set(pdfDoc);

    res.status(201).json({
      id: pdfId,
      filename: pdfDoc.filename,
      fileSize: pdfDoc.fileSize,
      pageCount: pdfDoc.pageCount,
      flashcardCount: 0,
      quizCount: 0,
      createdAt: pdfDoc.createdAt,
      message: 'PDF uploaded and processed successfully',
    });
  } catch (error) {
    console.error('PDF Upload Error:', error);
    res.status(500).json({ error: 'Failed to process PDF', message: error.message });
  }
});

// GET /api/pdf/list — Get all uploaded PDFs
router.get('/list', requireAuth, async (req, res) => {
  try {
    const snapshot = await db.collection('pdfs').where('userId', '==', req.user.uid).get();
    const pdfs = snapshot.docs.map((doc) => {
      const data = doc.data();
      return {
        id: data.id,
        filename: data.filename,
        fileSize: data.fileSize,
        pageCount: data.pageCount,
        flashcardCount: data.flashcardCount || 0,
        quizCount: data.quizCount || 0,
        createdAt: data.createdAt,
      };
    });
    pdfs.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    res.json(pdfs);
  } catch (error) {
    console.error('List PDFs Error:', error);
    res.status(500).json({ error: 'Failed to fetch PDFs' });
  }
});

// GET /api/pdf/:id — Get a single PDF's details
router.get('/:id', requireAuth, async (req, res) => {
  try {
    const doc = await db.collection('pdfs').doc(req.params.id).get();
    if (!doc.exists || doc.data().userId !== req.user.uid) {
      return res.status(404).json({ error: 'PDF not found' });
    }
    const data = doc.data();
    res.json({
      id: data.id,
      filename: data.filename,
      fileSize: data.fileSize,
      pageCount: data.pageCount,
      extractedText: data.extractedText,
      flashcardCount: data.flashcardCount || 0,
      quizCount: data.quizCount || 0,
      createdAt: data.createdAt,
    });
  } catch (error) {
    console.error('Get PDF Error:', error);
    res.status(500).json({ error: 'Failed to fetch PDF' });
  }
});

// DELETE /api/pdf/:id — Delete a PDF
router.delete('/:id', requireAuth, async (req, res) => {
  try {
    const doc = await db.collection('pdfs').doc(req.params.id).get();
    if (!doc.exists || doc.data().userId !== req.user.uid) {
      return res.status(404).json({ error: 'PDF not found' });
    }

    const data = doc.data();

    // Delete the file from uploads safely
    if (data.filepath) {
      const filePath = path.join(uploadsDir, data.filepath);
      if (fs.existsSync(filePath)) {
        try {
          fs.unlinkSync(filePath);
        } catch (err) {
          console.error('Warning: could not delete file from disk, continuing with DB deletion:', err);
        }
      }
    }

    // Delete related flashcards and quizzes
    const flashcardsSnapshot = await db.collection('flashcards').where('pdfId', '==', req.params.id).get();
    const quizSnapshot = await db.collection('quizzes').where('pdfId', '==', req.params.id).get();
    const chatSnapshot = await db.collection('chats').where('pdfId', '==', req.params.id).get();

    const batch = db.batch();
    flashcardsSnapshot.docs.forEach((doc) => batch.delete(doc.ref));
    quizSnapshot.docs.forEach((doc) => batch.delete(doc.ref));
    chatSnapshot.docs.forEach((doc) => batch.delete(doc.ref));
    batch.delete(db.collection('pdfs').doc(req.params.id));
    await batch.commit();

    res.json({ message: 'PDF and related data deleted successfully' });
  } catch (error) {
    console.error('Delete PDF Error:', error);
    res.status(500).json({ error: 'Failed to delete PDF' });
  }
});

module.exports = router;
