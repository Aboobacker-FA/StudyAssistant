const { GoogleGenerativeAI } = require('@google/generative-ai');

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });

/**
 * Helper: call Gemini with automatic retry on 429 rate limit errors
 */
async function callWithRetry(prompt, maxRetries = 3) {
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const result = await model.generateContent(prompt);
      return result.response.text();
    } catch (error) {
      const is429 = error.message && error.message.includes('429');
      if (is429 && attempt < maxRetries) {
        // Extract retry delay from error or use exponential backoff
        const waitMs = Math.min((attempt + 1) * 15000, 60000); // 15s, 30s, 45s
        console.log(`Rate limited, waiting ${waitMs / 1000}s before retry (attempt ${attempt + 1}/${maxRetries})...`);
        await new Promise((resolve) => setTimeout(resolve, waitMs));
      } else {
        throw error;
      }
    }
  }
}

/**
 * Generate flashcards from PDF text
 */
async function generateFlashcards(text, count = 10) {
  const prompt = `You are an educational assistant. Based on the following text content, generate exactly ${count} flashcards for studying.

Each flashcard should have a "question" (front of card) and an "answer" (back of card).
Focus on key concepts, definitions, and important facts.
Make questions clear and specific. Keep answers concise but complete.

Return ONLY a valid JSON array with this exact format, no other text:
[
  {"question": "What is...?", "answer": "It is..."},
  {"question": "Define...", "answer": "..."}
]

Text content:
${text.substring(0, 30000)}`;

  const response = await callWithRetry(prompt);

  // Extract JSON from response
  const jsonMatch = response.match(/\[[\s\S]*\]/);
  if (!jsonMatch) {
    throw new Error('Failed to parse flashcards from AI response');
  }

  return JSON.parse(jsonMatch[0]);
}

/**
 * Generate MCQ quiz from PDF text
 */
async function generateQuiz(text, count = 10) {
  const prompt = `You are an educational quiz generator. Based on the following text content, generate exactly ${count} multiple choice questions.

Each question should have:
- "question": the question text
- "options": array of exactly 4 answer choices
- "correctAnswer": index of the correct answer (0-3)
- "explanation": brief explanation of why the answer is correct

Return ONLY a valid JSON array with this exact format, no other text:
[
  {
    "question": "What is...?",
    "options": ["Option A", "Option B", "Option C", "Option D"],
    "correctAnswer": 0,
    "explanation": "Because..."
  }
]

Text content:
${text.substring(0, 30000)}`;

  const response = await callWithRetry(prompt);

  const jsonMatch = response.match(/\[[\s\S]*\]/);
  if (!jsonMatch) {
    throw new Error('Failed to parse quiz from AI response');
  }

  return JSON.parse(jsonMatch[0]);
}

/**
 * Chat with AI about PDF content
 */
async function chatWithContext(pdfText, userMessage, chatHistory = []) {
  const chat = model.startChat({
    history: chatHistory.map((msg) => ({
      role: msg.role === 'user' ? 'user' : 'model',
      parts: [{ text: msg.content }],
    })),
  });

  const contextPrompt = `You are a helpful study assistant. You are helping a student understand a document they uploaded. 
Answer their questions based on the document content below. Be clear, concise, and educational.
If the question is not related to the document content, politely let them know and try to help anyway.

Document content:
${pdfText.substring(0, 30000)}

Student's question: ${userMessage}`;

  const result = await chat.sendMessage(contextPrompt);
  return result.response.text();
}

/**
 * Generate a summary of the PDF content
 */
async function generateSummary(text) {
  const prompt = `You are an educational assistant. Provide a clear, concise summary of the following document content.
Highlight the main topics, key concepts, and important takeaways.
Format the summary with bullet points for easy reading.

Document content:
${text.substring(0, 30000)}`;

  return await callWithRetry(prompt);
}

/**
 * Explain a concept from the PDF
 */
async function explainConcept(text, concept) {
  const prompt = `You are an educational assistant. Based on the following document content, explain the concept "${concept}" in a clear, detailed way.
Use examples if possible. Make it easy for a student to understand.

Document content:
${text.substring(0, 30000)}`;

  return await callWithRetry(prompt);
}

module.exports = {
  generateFlashcards,
  generateQuiz,
  chatWithContext,
  generateSummary,
  explainConcept,
};
