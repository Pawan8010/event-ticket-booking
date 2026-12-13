import { Router } from "express";
import type Database from "better-sqlite3";
import { authenticate } from "../middleware/auth.js";
import { BookingService } from "../services/booking.js";

export function createBookingRouter(db: Database.Database): Router {
  const router = Router();
  const service = new BookingService(db);
  router.use(authenticate);

  router.get("/me", (req, res, next) => {
    try {
      res.json(service.listForUser(req.user!.id));
    } catch (error) {
      next(error);
    }
  });

  router.post("/:id/cancel", (req, res, next) => {
    try {
      res.json(service.cancel(req.user!.id, Number(req.params.id)));
    } catch (error) {
      next(error);
    }
  });

  return router;
}
