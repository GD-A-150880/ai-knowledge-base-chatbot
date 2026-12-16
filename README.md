# AI Knowledge Base Chatbot (RAG)

An AI assistant that answers customer questions using a company's own documents. It uses retrieval-augmented generation (RAG): it finds the relevant parts of the documents first, then answers only from them, with source citations. If the answer isn't in the documents, it says so instead of guessing.


**Live demo:** https://ai-knowledge-base-chatbot-production.up.railway.app

**Demo video:** https://www.loom.com/share/e215b8b7a71043f7af9f80f01e7194c9

The demo uses made-up documents for a fictional cleaning company, "SparkleClean Services".

## What's new in v2

- **Conversation history in Postgres (Supabase):** every question and answer is saved with its sources, the channel (web or webhook), a session ID and a timestamp. This makes it possible to review what customers ask, spot missing documents and measure answer quality.
- **Rate limiting with Redis (Upstash):** each visitor can ask up to 10 questions per minute on the public chat. Extra requests get a `429 Too Many Requests` reply, which protects the OpenAI budget from spam and abuse.
- **Fail-safe design:** saving happens after the reply is sent, so users never wait on the database. If Redis is unreachable, questions still go through instead of breaking the bot.

## Features

- Answers questions from company documents (FAQ, prices, policies)
- Shows which document each answer came from
- Guardrail: replies "I don't have that information" when the answer isn't in the documents
- Web chat page
- Secured webhook so Make, Zapier or GoHighLevel can send questions and get answers
- Saves every conversation to Postgres (Supabase)
- Rate limiting with Redis (Upstash): 10 questions per minute per visitor
- Runs in Docker, checked by GitHub Actions on every push, deployed to the cloud

## How it works

```mermaid
flowchart LR
    subgraph Setup["Setup (run once)"]
        A[Company documents] --> B[Split into chunks<br/>LangChain]
        B --> C[Create embeddings<br/>OpenAI]
        C --> D[(Pinecone<br/>vector database)]
    end

    subgraph Question["Each question"]
        E[User question<br/>chat page or webhook] --> F[Embed question<br/>OpenAI]
        F --> G[Find 4 closest chunks<br/>cosine similarity]
        D --> G
        G --> H[GPT-4o-mini answers<br/>only from those chunks]
        H --> I[Answer + sources]
        I --> J[(Supabase Postgres<br/>conversation history)]
    end

    E -. checked first .-> K[(Upstash Redis<br/>rate limit)]
```

1. **Ingest:** documents are split into ~500-character chunks with overlap, turned into embeddings with OpenAI `text-embedding-3-small`, and stored in a Pinecone index (1536 dimensions, cosine).
2. **Retrieve:** each question is embedded the same way, and Pinecone returns the 4 most similar chunks.
3. **Generate:** the chunks and question go to `gpt-4o-mini` (temperature 0) with a system prompt that limits answers to the provided context.
4. **Protect and store:** before answering, the chat endpoint checks a sliding-window rate limit in Redis. After answering, the conversation is saved to a `conversations` table in Postgres.

## Tech stack

| Area | Tools |
|---|---|
| Language | Node.js (JavaScript, ES modules) |
| AI | OpenAI API (embeddings + GPT-4o-mini), LangChain.js |
| Vector database | Pinecone (serverless) |
| Database | PostgreSQL on Supabase |
| Cache / rate limiting | Redis on Upstash |
| API server | Express |
| DevOps | Docker, GitHub Actions, Railway |

## Project structure

```
├── docs/                 Sample company documents
├── public/index.html     Chat page
├── create-index.js       Creates the Pinecone index (run once)
├── ingest.js             Loads documents into Pinecone
├── rag.js                Retrieval + answer logic
├── ask.js                Ask questions from the terminal
├── server.js             Express API, chat page and webhook
├── db.js                 Saves conversations to Supabase
├── ratelimit.js          Redis rate limiting (10 requests/minute)
├── Dockerfile
└── .github/workflows/ci.yml
```

## Run it locally

**Requirements:** Node.js 18+, an OpenAI API key, a Pinecone API key. Optional: a free Supabase project and a free Upstash Redis database (the bot runs without them, just without history and rate limiting).

1. Clone the repo and install packages:
   ```bash
   git clone https://github.com/GD-A-150880/ai-knowledge-base-chatbot.git
   cd ai-knowledge-base-chatbot
   npm install
   ```
2. Create a `.env` file:
   ```
   OPENAI_API_KEY=your-openai-key
   PINECONE_API_KEY=your-pinecone-key
   PINECONE_INDEX=knowledge-base
   WEBHOOK_SECRET=any-long-random-text
   SUPABASE_URL=https://your-project-id.supabase.co
   SUPABASE_SERVICE_KEY=your-supabase-secret-key
   UPSTASH_REDIS_REST_URL=your-upstash-url
   UPSTASH_REDIS_REST_TOKEN=your-upstash-token
   ```
   For Supabase, create the table once in the SQL Editor:
   ```sql
   create table conversations (
     id bigint generated always as identity primary key,
     session_id text,
     channel text,
     question text not null,
     answer text,
     sources jsonb,
     created_at timestamptz default now()
   );
   alter table conversations enable row level security;
   grant all on table public.conversations to service_role;
   ```
3. Create the index and load the documents:
   ```bash
   node create-index.js
   node ingest.js
   ```
4. Ask a question from the terminal, or start the web app:
   ```bash
   node ask.js "How much is a deep clean for a 3 bedroom house?"
   npm start
   ```
   Then open http://localhost:3000

### With Docker

```bash
docker build -t ai-knowledge-base-chatbot .
docker run -p 3000:3000 --env-file .env ai-knowledge-base-chatbot
```

## API

| Method | Path | Description |
|---|---|---|
| POST | `/api/ask` | Used by the chat page. Body: `{ "question": "...", "sessionId": "..." }`. Rate limited to 10 per minute (429 when exceeded) |
| POST | `/webhook` | For Make, Zapier or GoHighLevel. Needs header `x-api-key: <WEBHOOK_SECRET>` |
| GET | `/health` | Health check |

Example response:
```json
{
  "answer": "A deep clean for a 3 bedroom house is $295.",
  "sources": ["prices.txt"]
}
```

## CI/CD

On every push to `main`, GitHub Actions installs dependencies, checks every JavaScript file for syntax errors and builds the Docker image. Railway redeploys automatically from `main`.

## Security

- API keys are kept in environment variables, never in the code or the repository (`.env` is in `.gitignore` and `.dockerignore`)
- The webhook rejects requests without the correct secret key (401)
- Chat messages are shown as plain text in the browser, so they can't inject HTML or scripts
- The model is limited to the retrieved context to reduce made-up answers
- The public chat endpoint is rate limited with Redis to block spam and runaway API costs
- The conversations table has row level security on; only the server's secret key can write to it

## What I'd add next

- PDF upload, so new documents can be added from the web page
- Conversation memory for follow-up questions
- A small dashboard of common questions and unanswered questions, from the saved conversations
- An evaluation set of test questions to measure answer accuracy

## Author

**Muhammad Hisham Akram**, AI and automation developer
[LinkedIn](https://www.linkedin.com/in/muhammad-hisham-akram-a33071188/) · [YouTube](https://www.youtube.com/@MuhammadHishamAkram)

**Live demo:** https://ai-knowledge-base-chatbot-production.up.railway.app

**Demo video:** https://www.loom.com/share/e215b8b7a71043f7af9f80f01e7194c9