import type Database from "better-sqlite3";
import { badRequest, conflict, notFound } from "../errors.js";
import type { EventRecord } from "../types.js";

export interface EventInput {
  code: string;
  name: string;
  venue: string;
  category: string;
  dateTime: string;
  ticketPrice: number;
  seatsAvailable: number;
}

export interface EventSearch {
  name?: string | undefined;
  venue?: string | undefined;
  category?: string | undefined;
  dateFrom?: string | undefined;
  dateTo?: string | undefined;
  minPrice?: number | undefined;
  maxPrice?: number | undefined;
}

export class EventService {
  constructor(private readonly db: Database.Database) {}

  create(input: EventInput): EventRecord {
    this.validate(input);
    try {
      const result = this.db.prepare(`
        INSERT INTO events (code, name, venue, category, date_time, ticket_price, seats_available)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `).run(
        input.code.trim().toUpperCase(),
        input.name.trim(),
        input.venue.trim(),
        input.category.trim().toLowerCase(),
        input.dateTime,
        input.ticketPrice,
        input.seatsAvailable,
      );
      return this.getById(Number(result.lastInsertRowid));
    } catch (error) {
      if (String(error).includes("UNIQUE")) {
        throw conflict("An event with this code already exists", "EVENT_CODE_IN_USE");
      }
      throw error;
    }
  }

  update(id: number, input: EventInput): EventRecord {
    this.getById(id);
    this.validate(input);
    try {
      this.db.prepare(`
        UPDATE events
        SET code=?, name=?, venue=?, category=?, date_time=?, ticket_price=?, seats_available=?, updated_at=CURRENT_TIMESTAMP
        WHERE id=?
      `).run(
        input.code.trim().toUpperCase(),
        input.name.trim(),
        input.venue.trim(),
        input.category.trim().toLowerCase(),
        input.dateTime,
        input.ticketPrice,
        input.seatsAvailable,
        id,
      );
      return this.getById(id);
    } catch (error) {
      if (String(error).includes("UNIQUE")) {
        throw conflict("An event with this code already exists", "EVENT_CODE_IN_USE");
      }
      throw error;
    }
  }

  delete(id: number): void {
    const result = this.db.prepare("DELETE FROM events WHERE id=?").run(id);
    if (result.changes === 0) throw notFound("Event not found");
  }

  getById(id: number): EventRecord {
    const event = this.db.prepare("SELECT * FROM events WHERE id=?").get(id) as EventRecord | undefined;
    if (!event) throw notFound("Event not found");
    return event;
  }

  listUpcoming(): EventRecord[] {
    return this.db.prepare(
      "SELECT * FROM events WHERE date_time > datetime('now') ORDER BY date_time",
    ).all() as EventRecord[];
  }

  search(filters: EventSearch): EventRecord[] {
    const clauses = ["date_time > datetime('now')"];
    const params: (string | number)[] = [];
    if (filters.name) { clauses.push("name LIKE ?"); params.push(`%${filters.name}%`); }
    if (filters.venue) { clauses.push("venue LIKE ?"); params.push(`%${filters.venue}%`); }
    if (filters.category) { clauses.push("category = ?"); params.push(filters.category.toLowerCase()); }
    if (filters.dateFrom) { clauses.push("date_time >= ?"); params.push(filters.dateFrom); }
    if (filters.dateTo) { clauses.push("date_time <= ?"); params.push(filters.dateTo); }
    if (filters.minPrice !== undefined) { clauses.push("ticket_price >= ?"); params.push(filters.minPrice); }
    if (filters.maxPrice !== undefined) { clauses.push("ticket_price <= ?"); params.push(filters.maxPrice); }
    return this.db.prepare(
      `SELECT * FROM events WHERE ${clauses.join(" AND ")} ORDER BY date_time`,
    ).all(...params) as EventRecord[];
  }

  addSeats(id: number, seats: number): EventRecord {
    if (!Number.isInteger(seats) || seats < 1) {
      throw badRequest("Seats must be a whole number of at least 1");
    }
    const event = this.getById(id);
    this.db.prepare("UPDATE events SET seats_available=?, updated_at=CURRENT_TIMESTAMP WHERE id=?")
      .run(event.seats_available + seats, id);
    return this.getById(id);
  }

  private validate(input: EventInput): void {
    if (!input.code.trim() || !input.name.trim() || !input.venue.trim() || !input.category.trim()) {
      throw badRequest("Code, name, venue and category are required");
    }
    const date = new Date(input.dateTime);
    if (Number.isNaN(date.getTime())) throw badRequest("Date and time is invalid");
    if (!Number.isInteger(input.ticketPrice) || input.ticketPrice < 0) {
      throw badRequest("Ticket price must be a whole number of at least 0");
    }
    if (!Number.isInteger(input.seatsAvailable) || input.seatsAvailable < 0) {
      throw badRequest("Seats available must be a whole number of at least 0");
    }
  }
}
