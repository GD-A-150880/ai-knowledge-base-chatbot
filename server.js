import 'dotenv/config';
import express from 'express';
import { askQuestion } from './rag.js';
import { saveConversation } from './db.js';
import { rateLimit } from './ratelimit.js';


const app = express();
app.set('trust proxy', 1); // read the visitor's real IP on Railway
app.use(express.json());           // read JSON sent to the server
app.use(express.static('public')); // serve the chat page from the public folder

// Shared logic: check the question, get the answer, save it, handle errors
async function handleQuestion(req, res, channel) {
  const question = (req.body?.question || '').trim();
  if (!question) return res.status(400).json({ error: 'Question is required' });
  try {
    const result = await askQuestion(question);
    res.json(result);
    // Save after replying, so the user never waits for the database
    saveConversation({
      session_id: req.body?.sessionId || null,
      channel,
      question,
      answer: result.answer,
      sources: result.sources,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Something went wrong' });
  }
}

// Used by the chat page
app.post('/api/ask', rateLimit, (req, res) => handleQuestion(req, res, 'web'));
// Used by Make, Zapier or GHL (needs the secret key)
app.post('/webhook', (req, res) => {
  if (req.headers['x-api-key'] !== process.env.WEBHOOK_SECRET) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  return handleQuestion(req, res, 'webhook');
});

// Simple check that the server is running
app.get('/health', (req, res) => res.json({ status: 'ok' }));

const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`Server running at http://localhost:${port}`));