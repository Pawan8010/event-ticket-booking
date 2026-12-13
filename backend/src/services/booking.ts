import type Database from "better-sqlite3";
import { badRequest, conflict, forbidden, notFound } from "../errors.js";
import type { BookingRecord, EventRecord } from "../types.js";

export class BookingService {
  constructor(private readonly db: Database.Database) {}

  book(userId: number, eventId: number, tickets: number): BookingRecord {
    if (!Number.isInteger(tickets) || tickets < 1) {
      throw badRequest("Tickets must be a whole number of at least 1");
    }

    const transaction = this.db.transaction(() => {
      const event = this.db.prepare("SELECT * FROM events WHERE id=?").get(eventId) as EventRecord | undefined;
      if (!event) throw notFound("Event not found");
      if (new Date(event.date_time).getTime() <= Date.now()) {
        throw badRequest("A past event cannot be booked", "PAST_EVENT");
      }
      if (tickets > event.seats_available) {
        throw conflict("Not enough seats available", "NOT_ENOUGH_SEATS");
      }

      const result = this.db.prepare(`
        INSERT INTO bookings (user_id, event_id, tickets, total_price, status)
        VALUES (?, ?, ?, ?, 'confirmed')
      `).run(userId, eventId, tickets, event.ticket_price * tickets);

      this.db.prepare("UPDATE events SET seats_available=?, updated_at=CURRENT_TIMESTAMP WHERE id=?")
        .run(event.seats_available - tickets, eventId);

      return this.db.prepare("SELECT * FROM bookings WHERE id=?")
        .get(result.lastInsertRowid) as BookingRecord;
    });

    return transaction();
  }

  listForUser(userId: number): BookingRecord[] {
    return this.db.prepare(`
      SELECT b.*, e.code AS event_code, e.name AS event_name, e.venue AS event_venue,
             e.category AS event_category, e.date_time AS event_date_time,
             e.ticket_price AS event_ticket_price
      FROM bookings b JOIN events e ON e.id=b.event_id
      WHERE b.user_id=? ORDER BY b.booked_at DESC
    `).all(userId) as BookingRecord[];
  }

  cancel(userId: number, bookingId: number): BookingRecord {
    const transaction = this.db.transaction(() => {
      const booking = this.db.prepare("SELECT * FROM bookings WHERE id=?").get(bookingId) as BookingRecord | undefined;
      if (!booking) throw notFound("Booking not found");
      if (booking.user_id !== userId) throw forbidden("You can only cancel your own booking");
      if (booking.status === "cancelled") {
        throw conflict("This booking has already been cancelled", "ALREADY_CANCELLED");
      }
      const event = this.db.prepare("SELECT * FROM events WHERE id=?").get(booking.event_id) as EventRecord;
      if (new Date(event.date_time).getTime() <= Date.now()) {
        throw badRequest("A booking cannot be cancelled after the event starts", "EVENT_STARTED");
      }

      this.db.prepare("UPDATE bookings SET status='cancelled' WHERE id=?").run(bookingId);
      this.db.prepare("UPDATE events SET seats_available=?, updated_at=CURRENT_TIMESTAMP WHERE id=?")
        .run(event.seats_available + booking.tickets, event.id);
      return this.db.prepare("SELECT * FROM bookings WHERE id=?").get(bookingId) as BookingRecord;
    });

    return transaction();
  }
}
