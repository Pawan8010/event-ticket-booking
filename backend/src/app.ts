import cors from "cors";
import express, { type NextFunction, type Request, type Response } from "express";
import type Database from "better-sqlite3";
import { AppError } from "./errors.js";
import { createAuthRouter } from "./routes/auth.js";
import { createBookingRouter } from "./routes/bookings.js";
import { createEventRouter } from "./routes/events.js";
import { BookingService } from "./services/booking.js";

export function createApp(db: Database.Database) {
  const app = express();
  app.use(cors());
  app.use(express.json({ limit: "100kb" }));
  app.locals.bookingService = new BookingService(db);

  app.get("/api/health", (_req, res) => res.json({ status: "ok" }));
  app.use("/api/auth", createAuthRouter(db));
  app.use("/api/events", createEventRouter(db));
  app.use("/api/bookings", createBookingRouter(db));

  app.use((_req, res) => res.status(404).json({ error: "Route not found", code: "NOT_FOUND" }));
  app.use((error: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (error instanceof AppError) {
      res.status(error.statusCode).json({ error: error.message, code: error.code });
      return;
    }
    console.error(error);
    res.status(500).json({ error: "Internal server error", code: "INTERNAL_ERROR" });
  });

  return app;
}
