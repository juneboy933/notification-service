# Notification Service (BullMQ + Redis + MongoDB)

A backend notification service built with **Node.js**, **BullMQ**, **Redis**, and **MongoDB**, designed to process notifications asynchronously and deliver them via external providers (currently SMS via Africa’s Talking).

---

## Architecture Overview

This service follows a **queue-based, provider-agnostic architecture**.

### Core Components

- **API Server**
  - Accepts notification requests
  - Persists notifications in MongoDB
  - Enqueues jobs into BullMQ

- **Redis (Redis Cloud)**
  - Acts as the message broker for BullMQ
  - Manages job retries, backoff, and concurrency

- **Worker**
  - Consumes jobs from the `notifications` queue
  - Locks notifications atomically in MongoDB
  - Sends notifications via provider adapters
  - Handles retries and failure states

- **Provider Adapter Layer**
  - Abstracts third-party providers behind a consistent interface
  - Current implementation: **Africa’s Talking SMS**
  - Easily extensible to Email, Push, WhatsApp, etc.

---

## Notification Lifecycle

1. API receives a request
2. Notification is saved with status `pending`
3. Job is added to BullMQ
4. Worker picks job and updates status to `sending`
5. Provider is called
6. Status transitions:
   - `sent` → success
   - `failed` → max retries exceeded

---

## Tech Stack

- Node.js (ES Modules)
- Express
- MongoDB + Mongoose
- BullMQ
- Redis (Redis Cloud)
- Africa’s Talking SMS API

---

## Environment Variables

Create a `.env` file:

```env
PORT=3000

MONGO_URI=mongodb+srv://<user>:<password>@cluster.mongodb.net/notifications

REDIS_URL=xxxxxx

AT_API_KEY=xxxx
AT_USERNAME=sandbox

## Running the Project

1. Install dependencies
npm install

2. Start API server
npm run dev

3. Start worker (separate terminal)
node worker/notificationWorker.js

Known Issues / Current State

Africa’s Talking SDK may hang silently in some environments

Worker successfully:

Connects to Redis

Locks notifications

Increments attempt count

Provider call does not consistently resolve or reject

Timeouts and retries are implemented, but provider behavior is inconsistent

This repository focuses on architecture correctness, queue handling, and provider abstraction rather than third-party SDK reliability.

API Examples
Create Notification

Endpoint

POST /api/notifications


Headers

Content-Type: application/json
Idempotency-Key: 6f1a9c0e-2a5e-4c9b-9d0e-7f1b2c3d4e5f
X-Correlation-Id: optional-client-correlation-id

SMS Notification Example

Request Body

{
  "type": "sms",
  "recipient": {
    "phoneNumber": "+254712345678"
  },
  "message": {
    "body": "Your OTP code is 123456"
  }
}

Email Notification Example (Future Provider)
{
  "type": "email",
  "recipient": {
    "email": "user@example.com"
  },
  "message": {
    "subject": "Welcome",
    "body": "Thanks for signing up"
  }
}

Successful Response (Accepted)
{
  "success": true,
  "data": {
    "notificationId": "695a8e003bc5eafd923c4f5a",
    "status": "pending"
  },
  "meta": {
    "correlationId": "b4c5c6a2-91a1-4b0d-9e94-61b5f4b0b123"
  }
}


HTTP Status: 202 Accepted

Idempotent Retry Response

If the same request is sent again with the same Idempotency-Key:

{
  "success": true,
  "data": {
    "notificationId": "695a8e003bc5eafd923c4f5a",
    "status": "sending"
  },
  "meta": {
    "idempotent": true,
    "correlationId": "b4c5c6a2-91a1-4b0d-9e94-61b5f4b0b123"
  }
}

Validation Error Example
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "phoneNumber is required for sms notifications"
  }
}


HTTP Status: 400 Bad Request

Missing Idempotency Key
{
  "success": false,
  "error": {
    "code": "MISSING_IDEMPOTENCY_KEY",
    "message": "Idempotency-Key header is required"
  }
}

Notification Status Values
Status	Meaning
pending	Saved but not yet picked by worker
queued	Job enqueued in BullMQ
sending	Worker locked and processing
sent	Successfully delivered
failed	Max retry attempts exceeded
Notes

Requests are asynchronous

Delivery happens in the worker process

Provider failures trigger automatic retries

All delivery attempts are logged in notification_logs

Future Improvements

Replace Africa’s Talking SDK with direct REST calls

Add health checks for workers

Add dead-letter queue

Add cron-based recovery for stuck sending notifications

Add additional providers (Email / Push)

Author

Brian Oduor
Backend Engineering Project


---

## ✅ `.gitignore`

```gitignore
# Dependencies
node_modules/

# Environment variables
.env
.env.local
.env.production

# Logs
logs/
*.log
npm-debug.log*
yarn-debug.log*
yarn-error.log*

# OS files
.DS_Store
Thumbs.db

# Build output
dist/
build/

# Editor / IDE
.vscode/
.idea/

# Coverage
coverage/

# Redis
dump.rdb