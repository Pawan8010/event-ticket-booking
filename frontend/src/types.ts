export interface AuthUser {
  id: number;
  name: string;
  email: string;
  role: "user" | "admin";
}

export interface EventItem {
  id: number;
  code: string;
  name: string;
  venue: string;
  category: string;
  date_time: string;
  ticket_price: number;
  seats_available: number;
}

export interface Booking {
  id: number;
  event_id: number;
  tickets: number;
  total_price: number;
  booked_at: string;
  status: "confirmed" | "cancelled";
  event_code?: string;
  event_name?: string;
  event_venue?: string;
  event_category?: string;
  event_date_time?: string;
  event_ticket_price?: number;
}
