import { Router } from "express";
import { z } from "zod";
import type Database from "better-sqlite3";
import { badRequest } from "../errors.js";
import { AuthService } from "../services/auth.js";

const registerSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email(),
  password: z.string().min(8).max(128),
  role: z.enum(["user", "admin"]).optional(),
});

const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1),
});

export function createAuthRouter(db: Database.Database): Router {
  const router = Router();
  const service = new AuthService(db);

  router.post("/register", async (req, res, next) => {
    try {
      const parsed = registerSchema.safeParse(req.body);
      if (!parsed.success) throw badRequest(parsed.error.issues[0]?.message ?? "Invalid input");
      const result = await service.register(parsed.data);
      res.status(201).json(result);
    } catch (error) {
      next(error);
    }
  });

  router.post("/login", async (req, res, next) => {
    try {
      const parsed = loginSchema.safeParse(req.body);
      if (!parsed.success) throw badRequest(parsed.error.issues[0]?.message ?? "Invalid input");
      const result = await service.login(parsed.data.email, parsed.data.password);
      res.json(result);
    } catch (error) {
      next(error);
    }
  });

  return router;
}
