import { useEffect, useMemo, useState, type FormEvent } from "react";
import { api } from "./api";
import type { AuthUser, Booking, EventItem } from "./types";

type Page = "events" | "bookings" | "admin";

const storedUser = (): AuthUser | null => {
  try {
    return JSON.parse(localStorage.getItem("seatly-user") ?? "null") as AuthUser | null;
  } catch {
    return null;
  }
};

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function formatPrice(value: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value);
}

export default function App() {
  const [user, setUser] = useState<AuthUser | null>(storedUser);
  const [page, setPage] = useState<Page>("events");
  const [events, setEvents] = useState<EventItem[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const [authOpen, setAuthOpen] = useState(false);
  const [search, setSearch] = useState({ name: "", venue: "", category: "" });

  const refreshEvents = async () => {
    setLoading(true);
    try {
      setEvents(await api.events());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load events");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void refreshEvents();
  }, []);

  useEffect(() => {
    if (user && page === "bookings") {
      void api.bookings().then(setBookings).catch((err: unknown) =>
        setError(err instanceof Error ? err.message : "Unable to load bookings"),
      );
    }
  }, [page, user]);

  const filteredEvents = useMemo(() => {
    const name = search.name.toLowerCase();
    const venue = search.venue.toLowerCase();
    const category = search.category.toLowerCase();
    return events.filter((event) =>
      event.name.toLowerCase().includes(name) &&
      event.venue.toLowerCase().includes(venue) &&
      (!category || event.category.toLowerCase() === category),
    );
  }, [events, search]);

  const setSession = (token: string, nextUser: AuthUser) => {
    localStorage.setItem("seatly-token", token);
    localStorage.setItem("seatly-user", JSON.stringify(nextUser));
    setUser(nextUser);
    setAuthOpen(false);
    setNotice(`Welcome, ${nextUser.name}`);
  };

  const logout = () => {
    localStorage.removeItem("seatly-token");
    localStorage.removeItem("seatly-user");
    setUser(null);
    setPage("events");
  };

  const handleSearch = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    try {
      const params = new URLSearchParams();
      if (search.name) params.set("name", search.name);
      if (search.venue) params.set("venue", search.venue);
      if (search.category) params.set("category", search.category);
      setEvents(await api.search(params));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Search failed");
    }
  };

  const book = async (eventId: number, tickets: number) => {
    if (!user) {
      setAuthOpen(true);
      setAuthMode("login");
      return;
    }
    try {
      await api.book(eventId, tickets);
      setNotice(`${tickets} ticket${tickets === 1 ? "" : "s"} booked`);
      await refreshEvents();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Booking failed");
    }
  };

  const cancel = async (bookingId: number) => {
    try {
      await api.cancel(bookingId);
      setBookings(await api.bookings());
      setNotice("Booking cancelled");
      await refreshEvents();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Cancellation failed");
    }
  };

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-20 border-b border-black/10 bg-cream/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center gap-6 px-5 py-4">
          <button className="text-xl font-black tracking-tight" onClick={() => setPage("events")}>
            Seat<span className="text-moss">ly</span>
          </button>
          <nav className="ml-auto hidden gap-6 text-sm font-semibold md:flex">
            <button onClick={() => setPage("events")}>Events</button>
            {user && <button onClick={() => setPage("bookings")}>My bookings</button>}
            {user?.role === "admin" && <button onClick={() => setPage("admin")}>Admin</button>}
          </nav>
          {user ? (
            <div className="flex items-center gap-3">
              <span className="hidden text-sm text-black/60 sm:block">{user.name}</span>
              <button className="btn border border-moss text-moss" onClick={logout}>Log out</button>
            </div>
          ) : (
            <button className="btn bg-moss text-white" onClick={() => setAuthOpen(true)}>Log in</button>
          )}
        </div>
      </header>

      {notice && (
        <div className="fixed right-5 top-20 z-30 rounded-lg bg-moss px-4 py-3 text-sm text-white shadow-xl">
          {notice}
          <button className="ml-4" onClick={() => setNotice("")} aria-label="Dismiss">×</button>
        </div>
      )}
      {error && (
        <div role="alert" className="mx-auto mt-4 max-w-6xl rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-red-800">
          {error}
          <button className="ml-4 font-bold" onClick={() => setError("")}>Dismiss</button>
        </div>
      )}

      <main>
        {page === "events" && (
          <>
            <section className="mx-auto max-w-6xl px-5 py-16 md:py-24">
              <p className="mb-4 text-xs font-bold uppercase tracking-[.25em] text-moss">Live experiences, one seat away</p>
              <h1 className="max-w-4xl text-5xl font-black leading-[.95] tracking-tight md:text-7xl">
                Find an event.<br /><span className="font-serif font-normal text-moss">Make it memorable.</span>
              </h1>
              <p className="mt-6 max-w-xl text-lg text-black/60">Search upcoming events, choose your seats, and keep every booking in one place.</p>
            </section>
            <section className="mx-auto max-w-6xl px-5 pb-20">
              <form onSubmit={handleSearch} className="card mb-8 grid gap-3 p-4 md:grid-cols-[1fr_1fr_1fr_auto]">
                <input className="field" placeholder="Event name" value={search.name} onChange={(e) => setSearch({ ...search, name: e.target.value })} />
                <input className="field" placeholder="Venue" value={search.venue} onChange={(e) => setSearch({ ...search, venue: e.target.value })} />
                <select className="field" value={search.category} onChange={(e) => setSearch({ ...search, category: e.target.value })}>
                  <option value="">All categories</option>
                  <option>concert</option><option>conference</option><option>sports</option><option>theatre</option>
                </select>
                <button className="btn bg-moss text-white" type="submit">Search</button>
              </form>
              {loading ? <p>Loading events…</p> : (
                <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                  {filteredEvents.map((event) => (
                    <EventCard key={event.id} event={event} onBook={book} />
                  ))}
                  {filteredEvents.length === 0 && <p className="text-black/60">No events match your filters.</p>}
                </div>
              )}
            </section>
          </>
        )}

        {page === "bookings" && user && (
          <section className="mx-auto max-w-5xl px-5 py-16">
            <p className="text-xs font-bold uppercase tracking-[.25em] text-moss">Your itinerary</p>
            <h1 className="mt-3 text-5xl font-black">My bookings</h1>
            <div className="mt-10 grid gap-4">
              {bookings.map((booking) => (
                <article key={booking.id} className="card flex flex-col gap-5 p-6 md:flex-row md:items-center">
                  <div className="flex-1">
                    <p className="text-xs font-bold uppercase tracking-widest text-moss">{booking.event_code}</p>
                    <h2 className="mt-1 text-xl font-bold">{booking.event_name}</h2>
                    <p className="text-sm text-black/60">{booking.event_venue} · {booking.event_date_time && formatDate(booking.event_date_time)}</p>
                  </div>
                  <div className="text-sm">
                    <strong>{booking.tickets} ticket{booking.tickets === 1 ? "" : "s"}</strong>
                    <p>{formatPrice(booking.total_price)}</p>
                  </div>
                  <span className={`rounded-full px-3 py-1 text-xs font-bold ${booking.status === "confirmed" ? "bg-green-100 text-green-800" : "bg-gray-200 text-gray-700"}`}>{booking.status}</span>
                  {booking.status === "confirmed" && (
                    <button className="btn border border-red-300 text-red-700" onClick={() => void cancel(booking.id)}>Cancel</button>
                  )}
                </article>
              ))}
              {bookings.length === 0 && <p className="text-black/60">You have no bookings yet.</p>}
            </div>
          </section>
        )}

        {page === "admin" && user?.role === "admin" && (
          <AdminPanel events={events} onChanged={async () => { await refreshEvents(); }} />
        )}
      </main>

      {authOpen && (
        <AuthDialog
          mode={authMode}
          onMode={setAuthMode}
          onClose={() => setAuthOpen(false)}
          onSession={setSession}
          onError={setError}
        />
      )}
    </div>
  );
}

function EventCard({ event, onBook }: { event: EventItem; onBook: (id: number, tickets: number) => Promise<void> }) {
  const [tickets, setTickets] = useState(1);
  const past = new Date(event.date_time).getTime() <= Date.now();
  const disabled = past || event.seats_available === 0;
  return (
    <article className="card overflow-hidden">
      <div className="h-2 bg-moss" />
      <div className="p-6">
        <div className="flex items-start justify-between gap-3">
          <span className="rounded-full bg-moss/10 px-3 py-1 text-xs font-bold uppercase text-moss">{event.category}</span>
          <span className="text-sm font-bold">{formatPrice(event.ticket_price)}</span>
        </div>
        <h2 className="mt-5 text-2xl font-black">{event.name}</h2>
        <p className="mt-2 text-sm text-black/60">{event.venue}</p>
        <p className="mt-1 text-sm text-black/60">{formatDate(event.date_time)}</p>
        <p className="mt-5 text-sm"><strong>{event.seats_available}</strong> seats available</p>
        <div className="mt-5 flex gap-3">
          <input aria-label={`Tickets for ${event.name}`} className="field w-20" type="number" min="1" max={event.seats_available} value={tickets} onChange={(e) => setTickets(Number(e.target.value))} disabled={disabled} />
          <button className="btn flex-1 bg-moss text-white" disabled={disabled} onClick={() => void onBook(event.id, tickets)}>
            {past ? "Event started" : event.seats_available === 0 ? "Sold out" : "Book tickets"}
          </button>
        </div>
      </div>
    </article>
  );
}

function AuthDialog({ mode, onMode, onClose, onSession, onError }: {
  mode: "login" | "register";
  onMode: (mode: "login" | "register") => void;
  onClose: () => void;
  onSession: (token: string, user: AuthUser) => void;
  onError: (error: string) => void;
}) {
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    try {
      const result = mode === "login"
        ? await api.login({ email: form.email, password: form.password })
        : await api.register(form);
      onSession(result.token, result.user);
    } catch (err) {
      onError(err instanceof Error ? err.message : "Authentication failed");
    }
  };
  return (
    <div className="fixed inset-0 z-40 grid place-items-center bg-black/50 p-5" role="dialog" aria-modal="true" aria-label="Authentication">
      <form onSubmit={submit} className="card w-full max-w-md p-7">
        <div className="flex items-start justify-between">
          <div><p className="text-xs font-bold uppercase tracking-widest text-moss">{mode === "login" ? "Welcome back" : "Join Seatly"}</p><h2 className="mt-2 text-3xl font-black">{mode === "login" ? "Log in" : "Create account"}</h2></div>
          <button type="button" onClick={onClose} aria-label="Close">×</button>
        </div>
        <div className="mt-6 grid gap-4">
          {mode === "register" && <input className="field" required minLength={2} placeholder="Full name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />}
          <input className="field" required type="email" placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          <input className="field" required minLength={8} type="password" placeholder="Password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          <button className="btn bg-moss text-white" type="submit">{mode === "login" ? "Log in" : "Register"}</button>
          <button type="button" className="text-sm text-moss" onClick={() => onMode(mode === "login" ? "register" : "login")}>
            {mode === "login" ? "New here? Create an account" : "Already registered? Log in"}
          </button>
        </div>
      </form>
    </div>
  );
}

function AdminPanel({ events, onChanged }: { events: EventItem[]; onChanged: () => Promise<void> }) {
  const blank = { code: "", name: "", venue: "", category: "concert", date_time: "", ticket_price: 0, seats_available: 0 };
  const [form, setForm] = useState<Omit<EventItem, "id">>(blank);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [seatAmount, setSeatAmount] = useState<Record<number, number>>({});
  const [message, setMessage] = useState("");

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    try {
      if (editingId) await api.updateEvent(editingId, form);
      else await api.createEvent(form);
      setForm(blank);
      setEditingId(null);
      setMessage(editingId ? "Event updated" : "Event added");
      await onChanged();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Unable to save event");
    }
  };

  const edit = (event: EventItem) => {
    setEditingId(event.id);
    setForm({
      code: event.code,
      name: event.name,
      venue: event.venue,
      category: event.category,
      date_time: event.date_time,
      ticket_price: event.ticket_price,
      seats_available: event.seats_available,
    });
  };

  const remove = async (id: number) => {
    try {
      await api.deleteEvent(id);
      await onChanged();
      setMessage("Event deleted");
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Unable to delete");
    }
  };

  const addSeats = async (id: number) => {
    try {
      await api.addSeats(id, seatAmount[id] ?? 1);
      await onChanged();
      setMessage("Seats added");
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Unable to add seats");
    }
  };

  return (
    <section className="mx-auto max-w-6xl px-5 py-16">
      <p className="text-xs font-bold uppercase tracking-[.25em] text-moss">Admin controls</p>
      <h1 className="mt-3 text-5xl font-black">Manage events</h1>
      {message && <p role="status" className="mt-4 rounded-lg bg-moss/10 p-3 text-moss">{message}</p>}
      <form onSubmit={submit} className="card mt-8 grid gap-4 p-6 md:grid-cols-2">
        <input className="field" required placeholder="Event code" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} />
        <input className="field" required placeholder="Event name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        <input className="field" required placeholder="Venue" value={form.venue} onChange={(e) => setForm({ ...form, venue: e.target.value })} />
        <select className="field" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}><option>concert</option><option>conference</option><option>sports</option><option>theatre</option></select>
        <input className="field" required type="datetime-local" value={form.date_time.slice(0, 16)} onChange={(e) => setForm({ ...form, date_time: new Date(e.target.value).toISOString() })} />
        <input className="field" required type="number" min="0" placeholder="Ticket price" value={form.ticket_price} onChange={(e) => setForm({ ...form, ticket_price: Number(e.target.value) })} />
        <input className="field" required type="number" min="0" placeholder="Seats available" value={form.seats_available} onChange={(e) => setForm({ ...form, seats_available: Number(e.target.value) })} />
        <button className="btn bg-moss text-white" type="submit">{editingId ? "Update event" : "Add event"}</button>
      </form>
      <div className="mt-10 grid gap-4">
        {events.map((event) => (
          <article key={event.id} className="card flex flex-col gap-4 p-5 md:flex-row md:items-center">
            <div className="flex-1"><strong>{event.name}</strong><p className="text-sm text-black/60">{event.code} · {event.seats_available} seats</p></div>
            <button className="btn border border-moss text-moss" onClick={() => edit(event)}>Edit</button>
            <button className="btn border border-red-300 text-red-700" onClick={() => void remove(event.id)}>Delete</button>
            <input aria-label={`Seats to add to ${event.name}`} className="field w-24" type="number" min="1" value={seatAmount[event.id] ?? 1} onChange={(e) => setSeatAmount({ ...seatAmount, [event.id]: Number(e.target.value) })} />
            <button className="btn bg-moss text-white" onClick={() => void addSeats(event.id)}>Add seats</button>
          </article>
        ))}
      </div>
    </section>
  );
}
