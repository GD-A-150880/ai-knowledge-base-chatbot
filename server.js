import 'dotenv/config';
import express from 'express';
import { askQuestion } from './rag.js';

const app = express();
app.use(express.json());           // read JSON sent to the server
app.use(express.static('public')); // serve the chat page from the public folder

// Shared logic: check the question, get the answer, handle errors
async function handleQuestion(req, res) {
  const question = (req.body?.question || '').trim();
  if (!question) return res.status(400).json({ error: 'Question is required' });
  try {
    res.json(await askQuestion(question));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Something went wrong' });
  }
}

// Used by the chat page
app.post('/api/ask', handleQuestion);

// Used by Make, Zapier or GHL (needs the secret key)
app.post('/webhook', (req, res) => {
  if (req.headers['x-api-key'] !== process.env.WEBHOOK_SECRET) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  return handleQuestion(req, res);
});

// Simple check that the server is running (used later by Render)
app.get('/health', (req, res) => res.json({ status: 'ok' }));

const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`Server running at http://localhost:${port}`));