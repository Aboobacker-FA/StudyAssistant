import axios from 'axios';
import { Platform } from 'react-native';
import { auth } from '../config/firebase';

// Auto-detect the correct backend URL based on platform
const getBaseUrl = () => {
  if (Platform.OS === 'android') return 'http://10.0.2.2:3000/api'; // Android emulator
  return 'http://localhost:3000/api'; // Web & iOS
};

const API_BASE_URL = getBaseUrl();

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 60000, // 60s timeout for AI operations
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add a request interceptor to attach Firebase ID token
api.interceptors.request.use(
  async (config) => {
    if (auth && auth.currentUser) {
      const token = await auth.currentUser.getIdToken();
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// ============ PDF APIs ============

export const uploadPDF = async (file, fileName) => {
  const formData = new FormData();

  if (Platform.OS === 'web') {
    // Web: file is a File/Blob object from the document picker
    formData.append('pdf', file, fileName || 'document.pdf');
  } else {
    // Native: file is a URI string
    formData.append('pdf', {
      uri: file,
      type: 'application/pdf',
      name: fileName || 'document.pdf',
    });
  }

  const response = await api.post('/pdf/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: 120000,
  });
  return response.data;
};

export const getPDFList = async () => {
  const response = await api.get('/pdf/list');
  return response.data;
};

export const getPDFDetail = async (pdfId) => {
  const response = await api.get(`/pdf/${pdfId}`);
  return response.data;
};

export const deletePDF = async (pdfId) => {
  const response = await api.delete(`/pdf/${pdfId}`);
  return response.data;
};

// ============ Flashcard APIs ============

export const generateFlashcards = async (pdfId, count = 10) => {
  const response = await api.post('/flashcards/generate', { pdfId, count });
  return response.data;
};

export const getFlashcards = async (pdfId) => {
  const response = await api.get(`/flashcards/${pdfId}`);
  return response.data;
};

export const deleteFlashcardSet = async (setId) => {
  const response = await api.delete(`/flashcards/set/${setId}`);
  return response.data;
};

// ============ Quiz APIs ============

export const generateQuizApi = async (pdfId, count = 10) => {
  const response = await api.post('/quiz/generate', { pdfId, count });
  return response.data;
};

export const getQuizzes = async (pdfId) => {
  const response = await api.get(`/quiz/${pdfId}`);
  return response.data;
};

export const deleteQuiz = async (quizId) => {
  const response = await api.delete(`/quiz/${quizId}`);
  return response.data;
};

// ============ Chat APIs ============

export const sendChatMessage = async (pdfId, message) => {
  const response = await api.post('/chat', { pdfId, message });
  return response.data;
};

export const getChatHistory = async (pdfId) => {
  const response = await api.get(`/chat/${pdfId}`);
  return response.data;
};

export const summarizePDF = async (pdfId) => {
  const response = await api.post('/chat/summarize', { pdfId });
  return response.data;
};

export const explainConceptApi = async (pdfId, concept) => {
  const response = await api.post('/chat/explain', { pdfId, concept });
  return response.data;
};

export const clearChatHistory = async (pdfId) => {
  const response = await api.delete(`/chat/${pdfId}`);
  return response.data;
};

export default api;
