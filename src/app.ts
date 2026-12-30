import express, { Request, Response, NextFunction } from "express";
import cors from "cors";
import { z } from "zod";
import { AppDatabase } from "./database";
import { extractProfileItems, normalize } from "./extractor";
import { Category } from "./types";

const updateSchema = z.object({ note: z.string().trim().min(1, "Note cannot be empty.").max(2000, "Note must be 2,000 characters or fewer.") }).strict();
export function createApp(db: AppDatabase) {
  const app = express();
  app.use(cors());
  app.use(express.json({ limit: "20kb" }));
  app.get("/health", (_req, res) => res.json({ status: "ok" }));

  app.post("/students/:id/update", (req: Request, res: Response) => {
    const studentId = Number(req.params.id);
    if (!Number.isSafeInteger(studentId) || studentId <= 0) return res.status(400).json({ error: "Student ID must be a positive integer." });
    const parsed = updateSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: "Invalid request body.", details: parsed.error.issues.map(x => x.message) });
    if (!db.prepare("SELECT id FROM students WHERE id = ?").get(studentId)) return res.status(404).json({ error: `Student ${studentId} was not found. Run the seed command first.` });

    const note = parsed.data.note;
    let extracted;
    try {
      extracted = extractProfileItems(note);
      if (!Array.isArray(extracted) || extracted.some(x => !x || typeof x.value !== "string" || !x.value.trim() || !["skill", "interest", "project", "experience", "goal"].includes(x.category))) throw new Error("Invalid extraction result");
    } catch {
      return res.status(422).json({ error: "Could not safely extract profile information from this note." });
    }

    const apply = db.transaction(() => {
      const changes: Array<{ category: Category; value: string; action: "added" | "removed" }> = [];
      for (const item of extracted) {
        const key = normalize(item.value);
        // A clearly stated new/current goal replaces older active goals, while logging each removal.
        const isGoalChange = item.category === "goal" && /\b(now|currently)\s+(?:i\s+)?(?:want|hope|plan|aim)\b|\bmy\s+(?:new\s+)?goal\s+is\b/i.test(note);
        if (isGoalChange) {
          const oldGoals = db.prepare("SELECT id, value FROM profile_items WHERE student_id = ? AND category = 'goal' AND active = 1 AND normalized_value != ?").all(studentId, key) as Array<{ id: number; value: string }>;
          for (const oldGoal of oldGoals) {
            db.prepare("UPDATE profile_items SET active = 0, updated_at = datetime('now') WHERE id = ?").run(oldGoal.id);
            db.prepare("INSERT INTO change_logs (student_id, category, item_value, action, source_note) VALUES (?, 'goal', ?, 'removed', ?)").run(studentId, oldGoal.value, note);
            changes.push({ category: "goal", value: oldGoal.value, action: "removed" });
          }
        }
        const existing = db.prepare("SELECT id, active FROM profile_items WHERE student_id = ? AND category = ? AND normalized_value = ?").get(studentId, item.category, key) as { id: number; active: number } | undefined;
        if (item.action === "remove") {
          if (existing?.active) {
            db.prepare("UPDATE profile_items SET active = 0, updated_at = datetime('now') WHERE id = ?").run(existing.id);
            db.prepare("INSERT INTO change_logs (student_id, category, item_value, action, source_note) VALUES (?, ?, ?, 'removed', ?)").run(studentId, item.category, item.value, note);
            changes.push({ category: item.category, value: item.value, action: "removed" });
          }
        } else if (!existing || !existing.active) {
          if (existing) db.prepare("UPDATE profile_items SET active = 1, value = ?, updated_at = datetime('now') WHERE id = ?").run(item.value, existing.id);
          else db.prepare("INSERT INTO profile_items (student_id, category, value, normalized_value) VALUES (?, ?, ?, ?)").run(studentId, item.category, item.value, key);
          db.prepare("INSERT INTO change_logs (student_id, category, item_value, action, source_note) VALUES (?, ?, ?, 'added', ?)").run(studentId, item.category, item.value, note);
          changes.push({ category: item.category, value: item.value, action: "added" });
        }
      }
      return changes;
    });
    const changes = apply();
    return res.json({ message: "Student profile processed successfully.", student_id: studentId, extracted_count: extracted.length, changes_count: changes.length, changes });
  });

  app.get("/students/:id/profile", (req: Request, res: Response) => {
    const studentId = Number(req.params.id);
    if (!Number.isSafeInteger(studentId) || studentId <= 0) return res.status(400).json({ error: "Student ID must be a positive integer." });
    if (!db.prepare("SELECT id FROM students WHERE id = ?").get(studentId)) return res.status(404).json({ error: `Student ${studentId} was not found.` });
    const items = db.prepare("SELECT category, value FROM profile_items WHERE student_id = ? AND active = 1 ORDER BY category, value").all(studentId) as Array<{ category: Category; value: string }>;
    const logs = db.prepare("SELECT id, category, item_value, action, source_note, created_at FROM change_logs WHERE student_id = ? ORDER BY id DESC LIMIT 20").all(studentId);
    const profile: Record<string, string[]> = { skills: [], interests: [], projects: [], experiences: [], goals: [] };
    const keys: Record<Category, string> = { skill: "skills", interest: "interests", project: "projects", experience: "experiences", goal: "goals" };
    for (const item of items) profile[keys[item.category]].push(item.value);
    return res.json({ student_id: studentId, profile, recent_changes: logs });
  });

  app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof SyntaxError) return res.status(400).json({ error: "Request body contains invalid JSON." });
    console.error(err);
    return res.status(500).json({ error: "An unexpected server error occurred." });
  });
  return app;
}
