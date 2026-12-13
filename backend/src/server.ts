import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { createApp } from "./app.js";
import { config } from "./config.js";
import { createDatabase } from "./db.js";

mkdirSync(dirname(config.databasePath), { recursive: true });
const database = createDatabase(config.databasePath);
const app = createApp(database.db);

const server = app.listen(config.port, () => {
  console.log(`Event Ticket Booking API listening on http://localhost:${config.port}`);
});

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.on(signal, () => {
    server.close(() => database.close());
  });
}
