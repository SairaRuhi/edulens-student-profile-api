import "dotenv/config";
import { createDatabase } from "./database";
const db = createDatabase();
const seed = db.transaction(() => {
  db.prepare("INSERT OR IGNORE INTO students (id) VALUES (101)").run();
  const insert = db.prepare("INSERT OR IGNORE INTO profile_items (student_id, category, value, normalized_value) VALUES (101, ?, ?, ?)");
  for (const [category, value, normalized] of [["skill", "Python", "python"], ["skill", "JavaScript", "javascript"], ["project", "Weather App", "weather app"], ["goal", "Software engineer", "software engineer"]]) insert.run(category, value, normalized);
});
seed(); db.close(); console.log("Seed complete. Sample student ID: 101");
