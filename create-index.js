import 'dotenv/config';
import { Pinecone } from '@pinecone-database/pinecone';

const pinecone = new Pinecone({ apiKey: process.env.PINECONE_API_KEY });

await pinecone.createIndex({
  name: process.env.PINECONE_INDEX,
  dimension: 1536,
  metric: 'cosine',
  spec: { serverless: { cloud: 'aws', region: 'us-east-1' } },
  waitUntilReady: true,
});

console.log(`Index "${process.env.PINECONE_INDEX}" is ready`);
console.log(`Index "${process.env.PINECONE_INDEX}" is ready`);