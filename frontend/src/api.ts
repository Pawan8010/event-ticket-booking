import type { AuthUser, Booking, EventItem } from "./types";

const API = "/api";

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = localStorage.getItem("seatly-token");
  const response = await fetch(`${API}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });
  if (!response.ok) {
    const body = await response.json().catch(() => ({ error: "Request failed" }));
    throw new Error(body.error ?? "Request failed");
  }
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

export const api = {
  register: (data: { name: string; email: string; password: string }) =>
    request<{ token: string; user: AuthUser }>("/auth/register", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  login: (data: { email: string; password: string }) =>
    request<{ token: string; user: AuthUser }>("/auth/login", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  events: () => request<EventItem[]>("/events"),
  search: (params: URLSearchParams) => request<EventItem[]>(`/events/search?${params}`),
  book: (eventId: number, tickets: number) =>
    request<Booking>(`/events/${eventId}/book`, {
      method: "POST",
      body: JSON.stringify({ tickets }),
    }),
  bookings: () => request<Booking[]>("/bookings/me"),
  cancel: (bookingId: number) =>
    request<Booking>(`/bookings/${bookingId}/cancel`, { method: "POST" }),
  createEvent: (event: Omit<EventItem, "id">) =>
    request<EventItem>("/events", {
      method: "POST",
      body: JSON.stringify({
        code: event.code,
        name: event.name,
        venue: event.venue,
        category: event.category,
        dateTime: event.date_time,
        ticketPrice: event.ticket_price,
        seatsAvailable: event.seats_available,
      }),
    }),
  updateEvent: (id: number, event: Omit<EventItem, "id">) =>
    request<EventItem>(`/events/${id}`, {
      method: "PUT",
      body: JSON.stringify({
        code: event.code,
        name: event.name,
        venue: event.venue,
        category: event.category,
        dateTime: event.date_time,
        ticketPrice: event.ticket_price,
        seatsAvailable: event.seats_available,
      }),
    }),
  deleteEvent: (id: number) =>
    request<void>(`/events/${id}`, { method: "DELETE" }),
  addSeats: (id: number, seats: number) =>
    request<EventItem>(`/events/${id}/add-seats`, {
      method: "POST",
      body: JSON.stringify({ seats }),
    }),
};
