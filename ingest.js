import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { Document } from '@langchain/core/documents';
import { RecursiveCharacterTextSplitter } from '@langchain/textsplitters';
import { OpenAIEmbeddings } from '@langchain/openai';
import { PineconeStore } from '@langchain/pinecone';
import { Pinecone } from '@pinecone-database/pinecone';

// 1. Read every .txt file in the docs folder
const files = fs.readdirSync('./docs').filter(f => f.endsWith('.txt'));
const docs = files.map(f => new Document({
  pageContent: fs.readFileSync(path.join('./docs', f), 'utf8'),
  metadata: { source: f },
}));

// 2. Split the documents into small chunks
const splitter = new RecursiveCharacterTextSplitter({ chunkSize: 500, chunkOverlap: 50 });
const chunks = await splitter.splitDocuments(docs);
console.log(`Split ${files.length} files into ${chunks.length} chunks`);

// 3. Turn chunks into embeddings and store them in Pinecone
const pinecone = new Pinecone({ apiKey: process.env.PINECONE_API_KEY });
const index = pinecone.index(process.env.PINECONE_INDEX);
const embeddings = new OpenAIEmbeddings({ model: 'text-embedding-3-small' });

await PineconeStore.fromDocuments(chunks, embeddings, { pineconeIndex: index });
console.log('Done: all chunks stored in Pinecone');