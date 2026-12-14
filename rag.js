import 'dotenv/config';
import { Pinecone } from '@pinecone-database/pinecone';
import { PineconeStore } from '@langchain/pinecone';
import { OpenAIEmbeddings, ChatOpenAI } from '@langchain/openai';

// Connect to the existing Pinecone index
const pinecone = new Pinecone({ apiKey: process.env.PINECONE_API_KEY });
const index = pinecone.index(process.env.PINECONE_INDEX);
const vectorStore = await PineconeStore.fromExistingIndex(
  new OpenAIEmbeddings({ model: 'text-embedding-3-small' }),
  { pineconeIndex: index }
);

// The AI model that writes the answer
const llm = new ChatOpenAI({ model: 'gpt-4o-mini', temperature: 0 });

export async function askQuestion(question) {
  // 1. Find the 4 chunks most similar in meaning to the question
  const docs = await vectorStore.similaritySearch(question, 4);
  const context = docs
    .map(d => `[${d.metadata.source}]\n${d.pageContent}`)
    .join('\n\n');

  // 2. Ask the AI to answer using only those chunks
  const response = await llm.invoke([
    ['system',
      `You are the customer assistant for SparkleClean Services.
Answer ONLY using the context below. If the answer is not in the context,
say: "I don't have that information. Please contact us at (512) 555-0147."
Keep answers short, clear and friendly.

Context:
${context}`],
    ['human', question],
  ]);


  const answer = response.content;
  const noAnswer = answer.startsWith("I don't have that information");
  const sources = noAnswer ? [] : [...new Set(docs.map(d => d.metadata.source))];
  return { answer, sources };


}