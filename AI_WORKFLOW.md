npm test## 

1. Why I used AI

I used ChatGPT as a coding assistant to help break the assessment into small parts, think through a database design, draft an initial TypeScript/Express structure, and review edge cases for the API. I chose the overall approach and kept the scope to the two requested endpoints. I also chose a local rule-based extractor instead of depending on a paid AI service so that the project can run without an API key.

I reviewed the generated code and the design decisions rather than treating AI output as automatically correct. The database structure, validation rules, update-history behavior, and tests are the parts I focused on checking because mistakes there could lose student information.

## 2. How I used AI to think through the problem

The following are examples of prompts I used during development. If I continue using other tools or make additional changes, I will add the exact prompts from those sessions too.

1. **Database design:** “Design a simple SQLite schema for a student profile API that stores skills, interests, projects, experiences, and goals as separate items, prevents duplicates, and keeps a history of changes with the source note.”
2. **Edge cases:** “What should happen when a student submits a note that repeats an existing skill, removes an experience, or changes their career goal? Suggest safe behavior that preserves history.”
3. **Testing:** “Suggest a small set of automated tests for a POST student-update endpoint and a GET profile endpoint, including invalid input and duplicate prevention.”

One important limitation I kept visible is that a rule-based extractor cannot understand every natural-language note. For example, it only recognizes a defined vocabulary and a few sentence patterns. It can miss a phrase that uses different wording. I documented that limitation instead of claiming that the extractor has general AI-level understanding. Before a real deployment, I would replace or extend it with a structured AI extraction step and validate the AI response before saving anything.

**Example of an AI-assisted mistake I caught and fixed:**

During testing, I noticed that the extractor classified the word "internship" as an experience even when the student wrote, "I want a backend internship." This was incorrect because the sentence described a future goal, not past experience. I reviewed the extraction logic and added a rule to avoid classifying internship mentions as experiences when the note contains future-intention wording. I then tested it with a new note to confirm that the internship was added as a goal instead.

## 3. What I would improve for 50,000 students

1. **Slow or expensive AI calls:** I would move extraction to a background job queue, cache or batch where appropriate, and track usage/cost. The API could acknowledge a note quickly and let the client check processing status.
2. **Incorrect AI output:** I would require a strict JSON schema, validate every category and value, record confidence, and ask for confirmation before applying uncertain or destructive changes. I would keep the original note for audit and debugging.
3. **Concurrent updates and reliability:** I would use database transactions and a production database such as PostgreSQL, add idempotency keys to prevent retries from applying the same note twice, and monitor failures and response times. I would also add backups, rate limits, and structured logs.


## Testing

I ran the automated test suite using `npm test`.

All 3 tests passed:
- Adds extracted items while preserving existing profile information.
- Rejects an empty note with a helpful error.
- Prevents duplicate items when a skill is repeated.