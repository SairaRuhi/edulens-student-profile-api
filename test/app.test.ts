import { afterEach, describe, expect, it } from "vitest";
import request from "supertest";
import { createDatabase } from "../src/database";
import { createApp } from "../src/app";
const databases: ReturnType<typeof createDatabase>[] = [];
function setup() {
  const db = createDatabase(":memory:"); databases.push(db);
  db.prepare("INSERT INTO students (id) VALUES (101)").run();
  db.prepare("INSERT INTO profile_items (student_id, category, value, normalized_value) VALUES (101, 'skill', 'Python', 'python')").run();
  return createApp(db);
}
afterEach(() => { while (databases.length) databases.pop()?.close(); });
describe("EduLens student profile API", () => {
  it("adds extracted items and preserves existing profile information", async () => {
    const app = setup();
    const response = await request(app).post("/students/101/update").send({ note: "I learned TypeScript and built a Discord bot." });
    expect(response.status).toBe(200); expect(response.body.changes_count).toBeGreaterThanOrEqual(2);
    const profile = await request(app).get("/students/101/profile");
    expect(profile.body.profile.skills).toContain("Python");
    expect(profile.body.profile.skills).toContain("TypeScript");
expect(profile.body.profile.projects).toContain("Discord bot"); 
 });
  it("rejects an empty note with a helpful error", async () => {
    const response = await request(setup()).post("/students/101/update").send({ note: "   " });
    expect(response.status).toBe(400); expect(response.body.error).toBe("Invalid request body.");
  });
  it("does not create duplicate items when a skill is repeated", async () => {
    const app = setup();
    await request(app).post("/students/101/update").send({ note: "I learned Python." });
    await request(app).post("/students/101/update").send({ note: "I learned Python again." });
    const profile = await request(app).get("/students/101/profile");
    expect(profile.body.profile.skills.filter((s: string) => s.toLowerCase() === "python")).toHaveLength(1);
  });
});
