export const config = {
  port: Number(process.env.PORT ?? 4000),
  databasePath: process.env.DATABASE_PATH ?? "data/event-booking.db",
  jwtSecret: process.env.JWT_SECRET ?? "development-only-secret",
  adminEmail: process.env.ADMIN_EMAIL ?? "",
};
