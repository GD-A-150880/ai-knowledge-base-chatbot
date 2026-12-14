import { askQuestion } from './rag.js';

const question = process.argv.slice(2).join(' ');
if (!question) {
  console.log('Usage: node ask.js "your question"');
  process.exit(1);
}

const { answer, sources } = await askQuestion(question);
console.log('\nAnswer:', answer);
console.log('Sources:', sources.join(', '));