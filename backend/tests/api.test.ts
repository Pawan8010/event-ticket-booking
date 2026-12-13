import { afterEach, beforeEach, describe, expect, it } from "vitest";
import request from "supertest";
import { createApp } from "../src/app.js";
import { config } from "../src/config.js";
import { createDatabase, type DatabaseHandle } from "../src/db.js";

describe("Event Ticket Booking API", () => {
  let database: DatabaseHandle;
  let app: ReturnType<typeof createApp>;
  let userToken: string;
  let adminToken: string;

  const future = () => new Date(Date.now() + 86_400_000).toISOString();

  beforeEach(async () => {
    database = createDatabase(":memory:");
    app = createApp(database.db);
    config.adminEmail = "admin@example.com";

    const userResponse = await request(app).post("/api/auth/register").send({
      name: "Regular User",
      email: "user@example.com",
      password: "password123",
    });
    userToken = userResponse.body.token as string;

    const adminResponse = await request(app).post("/api/auth/register").send({
      name: "Admin User",
      email: "admin@example.com",
      password: "password123",
      role: "admin",
    });
    adminToken = adminResponse.body.token as string;
  });

  afterEach(() => database?.close());

  async function createEvent(overrides: Record<string, unknown> = {}) {
    const response = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        code: "EVT-001",
        name: "TDD Conference",
        venue: "Pune",
        category: "conference",
        dateTime: future(),
        ticketPrice: 500,
        seatsAvailable: 10,
        ...overrides,
      });
    return response;
  }

  it("registers and authenticates users", async () => {
    expect(userToken).toBeTruthy();
    const login = await request(app).post("/api/auth/login").send({
      email: "user@example.com",
      password: "password123",
    });
    expect(login.status).toBe(200);
    expect(login.body.user.role).toBe("user");
  });

  it("rejects duplicate event codes", async () => {
    expect((await createEvent()).status).toBe(201);
    const duplicate = await createEvent({ name: "Duplicate" });
    expect(duplicate.status).toBe(409);
    expect(duplicate.body.code).toBe("EVENT_CODE_IN_USE");
  });

  it("allows only admins to add events", async () => {
    const response = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${userToken}`)
      .send({
        code: "EVT-002",
        name: "User Event",
        venue: "Mumbai",
        category: "concert",
        dateTime: future(),
        ticketPrice: 100,
        seatsAvailable: 10,
      });
    expect(response.status).toBe(403);
  });

  it("books tickets and decreases available seats", async () => {
    const event = (await createEvent()).body as { id: number };
    const booking = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set("Authorization", `Bearer ${userToken}`)
      .send({ tickets: 2 });
    expect(booking.status).toBe(201);
    expect(booking.body.total_price).toBe(1000);

    const events = await request(app)
      .get("/api/events")
      .set("Authorization", `Bearer ${userToken}`);
    expect(events.body[0].seats_available).toBe(8);
  });

  it("rejects invalid ticket counts without changing seats", async () => {
    const event = (await createEvent()).body as { id: number };
    const invalid = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set("Authorization", `Bearer ${userToken}`)
      .send({ tickets: 1.5 });
    expect(invalid.status).toBe(400);

    const events = await request(app)
      .get("/api/events")
      .set("Authorization", `Bearer ${userToken}`);
    expect(events.body[0].seats_available).toBe(10);
  });

  it("does not allow a booking to exceed available seats", async () => {
    const event = (await createEvent()).body as { id: number };
    const response = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set("Authorization", `Bearer ${userToken}`)
      .send({ tickets: 11 });
    expect(response.status).toBe(409);
  });

  it("cancels only the owner's booking and restores seats", async () => {
    const event = (await createEvent()).body as { id: number };
    const booking = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set("Authorization", `Bearer ${userToken}`)
      .send({ tickets: 3 });
    const cancel = await request(app)
      .post(`/api/bookings/${booking.body.id}/cancel`)
      .set("Authorization", `Bearer ${userToken}`);
    expect(cancel.status).toBe(200);
    expect(cancel.body.status).toBe("cancelled");

    const events = await request(app)
      .get("/api/events")
      .set("Authorization", `Bearer ${userToken}`);
    expect(events.body[0].seats_available).toBe(10);

    const secondCancel = await request(app)
      .post(`/api/bookings/${booking.body.id}/cancel`)
      .set("Authorization", `Bearer ${userToken}`);
    expect(secondCancel.status).toBe(409);
  });

  it("rejects booking a past event", async () => {
    const event = await createEvent({ dateTime: new Date(Date.now() - 86_400_000).toISOString() });
    expect(event.status).toBe(201);
    const booking = await request(app)
      .post(`/api/events/${event.body.id}/book`)
      .set("Authorization", `Bearer ${userToken}`)
      .send({ tickets: 1 });
    expect(booking.status).toBe(400);
    expect(booking.body.code).toBe("PAST_EVENT");
  });
});
