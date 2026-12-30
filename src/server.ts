import "dotenv/config";
import { createDatabase } from "./database";
import { createApp } from "./app";
const port = Number(process.env.PORT || 3000);
const db = createDatabase();
const app = createApp(db);
const server = app.listen(port, () => console.log(`EduLens API listening on http://localhost:${port}`));
function shutdown() { server.close(() => { db.close(); process.exit(0); }); }
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
