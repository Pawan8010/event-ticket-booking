import { Router } from "express";
import { z } from "zod";
import type Database from "better-sqlite3";
import { badRequest } from "../errors.js";
import { authenticate, requireRole } from "../middleware/auth.js";
import { EventService } from "../services/event.js";

const eventSchema = z.object({
  code: z.string().trim().min(1).max(40),
  name: z.string().trim().min(1).max(120),
  venue: z.string().trim().min(1).max(120),
  category: z.string().trim().min(1).max(40),
  dateTime: z.string().datetime({ offset: true }),
  ticketPrice: z.number().int().min(0),
  seatsAvailable: z.number().int().min(0),
});

const searchSchema = z.object({
  name: z.string().optional(),
  venue: z.string().optional(),
  category: z.string().optional(),
  dateFrom: z.string().datetime({ offset: true }).optional(),
  dateTo: z.string().datetime({ offset: true }).optional(),
  minPrice: z.coerce.number().min(0).optional(),
  maxPrice: z.coerce.number().min(0).optional(),
});

export function createEventRouter(db: Database.Database): Router {
  const router = Router();
  const service = new EventService(db);

  router.use(authenticate);

  router.get("/", (_req, res, next) => {
    try {
      res.json(service.listUpcoming());
    } catch (error) {
      next(error);
    }
  });

  router.get("/search", (req, res, next) => {
    try {
      const parsed = searchSchema.safeParse(req.query);
      if (!parsed.success) throw badRequest(parsed.error.issues[0]?.message ?? "Invalid search");
      res.json(service.search(parsed.data));
    } catch (error) {
      next(error);
    }
  });

  router.post("/", requireRole("admin"), (req, res, next) => {
    try {
      const parsed = eventSchema.safeParse(req.body);
      if (!parsed.success) throw badRequest(parsed.error.issues[0]?.message ?? "Invalid event");
      res.status(201).json(service.create(parsed.data));
    } catch (error) {
      next(error);
    }
  });

  router.put("/:id", requireRole("admin"), (req, res, next) => {
    try {
      const parsed = eventSchema.safeParse(req.body);
      if (!parsed.success) throw badRequest(parsed.error.issues[0]?.message ?? "Invalid event");
      res.json(service.update(Number(req.params.id), parsed.data));
    } catch (error) {
      next(error);
    }
  });

  router.delete("/:id", requireRole("admin"), (req, res, next) => {
    try {
      service.delete(Number(req.params.id));
      res.status(204).end();
    } catch (error) {
      next(error);
    }
  });

  router.post("/:id/add-seats", requireRole("admin"), (req, res, next) => {
    try {
      const parsed = z.object({ seats: z.number().int().min(1) }).safeParse(req.body);
      if (!parsed.success) throw badRequest(parsed.error.issues[0]?.message ?? "Invalid seat count");
      res.json(service.addSeats(Number(req.params.id), parsed.data.seats));
    } catch (error) {
      next(error);
    }
  });

  router.post("/:id/book", (req, res, next) => {
    try {
      const parsed = z.object({ tickets: z.number().int().min(1) }).safeParse(req.body);
      if (!parsed.success) throw badRequest(parsed.error.issues[0]?.message ?? "Invalid ticket count");
      const booking = (req.app.locals.bookingService as { book: (userId: number, eventId: number, tickets: number) => unknown })
        .book(req.user!.id, Number(req.params.id), parsed.data.tickets);
      res.status(201).json(booking);
    } catch (error) {
      next(error);
    }
  });

  return router;
}
