import React, { createContext, useContext, useReducer, useEffect } from 'react';
import { auth } from '../config/firebase';
import { onAuthStateChanged } from 'firebase/auth';

const AppContext = createContext();

const initialState = {
  user: null,
  authInitialized: false,
  pdfs: [],
  currentPdf: null,
  flashcards: {},
  quizzes: {},
  chatMessages: {},
  loading: false,
};

function appReducer(state, action) {
  switch (action.type) {
    case 'SET_USER':
      return { 
        ...state, 
        user: action.payload, 
        authInitialized: true,
        // Reset data when user logs out
        ...(action.payload === null ? { pdfs: [], flashcards: {}, quizzes: {}, chatMessages: {}, currentPdf: null } : {})
      };
    case 'SET_LOADING':
      return { ...state, loading: action.payload };
    case 'SET_PDFS':
      return { ...state, pdfs: action.payload };
    case 'ADD_PDF':
      return { ...state, pdfs: [action.payload, ...state.pdfs] };
    case 'REMOVE_PDF':
      return {
        ...state,
        pdfs: state.pdfs.filter((p) => p.id !== action.payload),
      };
    case 'SET_CURRENT_PDF':
      return { ...state, currentPdf: action.payload };
    case 'SET_FLASHCARDS':
      return {
        ...state,
        flashcards: { ...state.flashcards, [action.pdfId]: action.payload },
      };
    case 'SET_QUIZZES':
      return {
        ...state,
        quizzes: { ...state.quizzes, [action.pdfId]: action.payload },
      };
    case 'SET_CHAT_MESSAGES':
      return {
        ...state,
        chatMessages: { ...state.chatMessages, [action.pdfId]: action.payload },
      };
    case 'ADD_CHAT_MESSAGE':
      const existing = state.chatMessages[action.pdfId] || [];
      return {
        ...state,
        chatMessages: {
          ...state.chatMessages,
          [action.pdfId]: [...existing, action.payload],
        },
      };
    default:
      return state;
  }
}

export function AppProvider({ children }) {
  const [state, dispatch] = useReducer(appReducer, initialState);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      dispatch({ type: 'SET_USER', payload: user });
    });
    return unsubscribe;
  }, []);

  return (
    <AppContext.Provider value={{ state, dispatch }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
}
