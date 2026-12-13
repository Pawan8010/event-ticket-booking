import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import type Database from "better-sqlite3";
import { config } from "../config.js";
import { badRequest, conflict, unauthorized } from "../errors.js";
import type { AuthUser, User } from "../types.js";

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
  role?: "user" | "admin" | undefined;
}

export class AuthService {
  constructor(private readonly db: Database.Database) {}

  async register(input: RegisterInput): Promise<{ token: string; user: AuthUser }> {
    const email = input.email.trim().toLowerCase();
    const existing = this.db.prepare("SELECT id FROM users WHERE email = ?").get(email);
    if (existing) {
      throw conflict("An account already exists with this email", "EMAIL_IN_USE");
    }

    const role = input.role === "admin" && config.adminEmail === email ? "admin" : "user";
    const passwordHash = await bcrypt.hash(input.password, 12);
    const result = this.db.prepare(
      "INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)",
    ).run(input.name.trim(), email, passwordHash, role);
    const user = this.db.prepare(
      "SELECT id, name, email, role FROM users WHERE id = ?",
    ).get(result.lastInsertRowid) as AuthUser;
    return { token: this.createToken(user), user };
  }

  async login(email: string, password: string): Promise<{ token: string; user: AuthUser }> {
    const user = this.db.prepare(
      "SELECT * FROM users WHERE email = ?",
    ).get(email.trim().toLowerCase()) as User | undefined;
    if (!user || !(await bcrypt.compare(password, user.password_hash))) {
      throw unauthorized("Email or password is incorrect");
    }
    const authUser: AuthUser = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    };
    return { token: this.createToken(authUser), user: authUser };
  }

  private createToken(user: AuthUser): string {
    return jwt.sign(user, config.jwtSecret, { expiresIn: "7d" });
  }
}
