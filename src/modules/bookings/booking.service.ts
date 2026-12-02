import { pool } from "../../db";

const createBookingService = async (payload: any, userId: number) => {
  const { event_id, tickets_booked } = payload;

  if (
    !Number.isInteger(event_id) ||
    event_id <= 0 ||
    !Number.isInteger(tickets_booked) ||
    tickets_booked <= 0
  ) {
    throw new Error("event_id and tickets_booked must be positive integers");
  }

  const eventResult = await pool.query(
    "SELECT id, organizer_id, date, price, available_seats FROM events WHERE id = $1",
    [event_id],
  );

  if (eventResult.rows.length === 0) {
    throw new Error("Event not found");
  }

  const event = eventResult.rows[0];

  if (event.organizer_id === userId) {
    throw new Error("Organizers cannot book their own events");
  }

  if (new Date(event.date) < new Date()) {
    throw new Error("Cannot book an event that has already passed");
  }

  const result = await pool.query(
    `WITH updated AS (
         UPDATE events
         SET available_seats = available_seats - $1::int
         WHERE id = $2 AND available_seats >= $1::int
         RETURNING id, price
       )
       INSERT INTO bookings (event_id, attendee_id, tickets_booked, total_price, status)
       SELECT id, $3, $1::int, price * $1::int, 'confirmed' FROM updated
       RETURNING id, event_id, attendee_id, tickets_booked, total_price,
                 status, created_at, updated_at`,
    [tickets_booked, event_id, userId],
  );
  return result;
};

const getMyBookingsService = async (userId: number) => {
  const result = await pool.query(
    `SELECT b.id, b.tickets_booked, b.total_price, b.status, b.created_at,
              e.id AS event_id, e.title, e.date, e.location
       FROM bookings b
       JOIN events e ON e.id = b.event_id
       WHERE b.attendee_id = $1
       ORDER BY b.created_at DESC, b.id DESC`,
    [userId],
  );

  const data = result.rows.map((row) => ({
    id: row.id,
    event: {
      id: row.event_id,
      title: row.title,
      date: row.date,
      location: row.location,
    },
    tickets_booked: row.tickets_booked,
    total_price: row.total_price,
    status: row.status,
    created_at: row.created_at,
  }));
  return data;
};

const cancelBookingService = async (bookingId : number, userId : number) => {

      if (!Number.isInteger(bookingId) || bookingId <= 0) {
        throw new Error("Invalid booking id")
  }

  const found = await pool.query(
    `SELECT b.id, b.attendee_id, b.status, e.date
       FROM bookings b
       JOIN events e ON e.id = b.event_id
       WHERE b.id = $1`,
    [bookingId],
  );

  if (found.rows.length === 0) {
    throw new Error("Booking not found")
  }

  const booking = found.rows[0];

  if (Number(booking.attendee_id) !== Number(userId)) {
   throw new Error("You can only cancel your own bookings")
  }

  if (booking.status === "cancelled") {
    throw new Error("Booking is already cancelled")
  }

  if (new Date(booking.date) < new Date()) {
    throw new Error("Cannot cancel a booking after the event has started")
  }

  const result = await pool.query(
    `WITH cancelled AS (
         UPDATE bookings
         SET status = 'cancelled', updated_at = NOW()
         WHERE id = $1 AND status = 'confirmed'
         RETURNING id, event_id, attendee_id, tickets_booked, total_price,
                   status, created_at, updated_at
       ),
       restored AS (
         UPDATE events
         SET available_seats = available_seats + c.tickets_booked
         FROM cancelled c
         WHERE events.id = c.event_id
         RETURNING events.id
       )
       SELECT * FROM cancelled`,
    [bookingId],
  );
  return result;

  if (result.rows.length === 0) {
    throw new Error("Booking is already cancelled")
  }
};

export const bookingsServices = {
  createBookingService,
  getMyBookingsService,
  cancelBookingService,
};
