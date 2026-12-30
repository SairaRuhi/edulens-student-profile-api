# EduLens Student Profile API

A small REST API for turning short student notes into structured profile updates. Built for the EduLens Backend Engineer Intern assessment using Node.js, TypeScript, Express, and SQLite.

## What it does

- `POST /students/:id/update` accepts a note, extracts known profile details, and adds/removes items without duplicating existing active items.
- `GET /students/:id/profile` returns the current profile and up to 20 recent changes, including the source note for each change.
- Uses a free rule-based extractor. No AI key or external service is needed.

## Requirements

- Node.js 20 or newer
- npm

## Setup

Install the dependencies:

```bash
npm install
```

Create your environment file.

For Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

For macOS/Linux:

```bash
cp .env.example .env
```

Seed the sample student data:

```bash
npm run seed
```

Start the development server:

```bash
npm run dev
```

The server starts at `http://localhost:3000`. The seed command creates sample student `101` with a few existing profile items. The database file is created automatically at `./data/edulens.sqlite`.

For a production-style run:

```bash
npm run build
npm start
```

## API examples

### Update a profile

**Request:**

```bash
curl -X POST http://localhost:3000/students/101/update \
  -H "Content-Type: application/json" \
  -d '{"note":"I learned TypeScript, built a Discord bot, and now want a remote backend internship."}'
```

**Example response:**

```json
{
  "message": "Student profile processed successfully.",
  "student_id": 101,
  "extracted_count": 3,
  "changes_count": 3,
  "changes": [
    { "category": "skill", "value": "TypeScript", "action": "added" },
    { "category": "project", "value": "Discord bot", "action": "added" },
    { "category": "goal", "value": "Remote backend internship", "action": "added" }
  ]
}
```

The exact extracted items depend on the words and patterns recognized by the local extractor.
This is an illustrative first-update response. Actual changes may differ depending on the student's existing profile. Duplicate items are skipped, and outdated goals may be removed when a new goal is detected.

### Read a profile

**Request:**

```bash
curl http://localhost:3000/students/101/profile
```

This endpoint returns the student's current profile and up to 20 recent changes.

### Error cases

- Empty or whitespace-only note: `400 Bad Request`
- Note longer than 2,000 characters: `400 Bad Request`
- Invalid student ID: `400 Bad Request`
- Student not found: `404 Not Found`
- Invalid JSON: `400 Bad Request`

## Tests

Run the automated tests:

```bash
npm test
```

The tests cover:

- A successful update while preserving existing profile information.
- Rejection of empty input.
- Duplicate prevention when a skill is repeated.

Tests use an in-memory SQLite database and do not change the local database file.

**Latest test result:** All 3 tests passed.

## Design notes and limitations

- Profile items are stored as separate rows rather than one large text field. This makes deduplication and history easier.
- `change_logs` is append-only in normal API use and records the source note for each added or removed item.
- Database updates run inside a transaction so a partially applied note does not leave the profile inconsistent.
- The extractor is intentionally rule-based and recognizes a small vocabulary. It is a demonstration implementation, not a general-purpose language model. Unrecognized wording may produce no extracted item.
- The extractor currently supports removing a known experience when a note includes a removal phrase such as "I left the biology club". It does not attempt to infer every possible change of mind. A production version should use a validated structured AI response and explicit confidence/confirmation rules before destructive changes.
- A production deployment should add authentication/authorization, rate limits, monitoring, backups, stronger extraction validation, and concurrency/operational safeguards. Authentication and frontend work are intentionally outside this assessment's scope.

## Project structure

```text
src/
  app.ts          Express routes and validation
  database.ts     SQLite schema and connection
  extractor.ts    Free rule-based note extraction
  seed.ts         Creates sample student 101
  server.ts       Starts the HTTP server
  types.ts        Shared TypeScript types

test/
  app.test.ts     Automated endpoint tests

AI_WORKFLOW.md    AI usage reflection
```
