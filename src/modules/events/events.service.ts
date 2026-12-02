import { pool } from "../../db";
import type { EventOptionalFields } from "./events.interface";

const createEventsService = async (payload: EventOptionalFields, organizedId: number) => {
  const { title, description, category, date, location, total_seats, price } =
    payload;
  const event = await pool.query(
    `
        INSERT INTO events (title, description, category, date, location, total_seats, price, organizer_id)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *
        `,
    [
      title,
      description,
      category,
      date,
      location,
      total_seats,
      price,
      organizedId,
    ],
  );
  delete event.rows[0].organizer_id;
  return event;
};

const getAllEventsService = async () => {
  const events = await pool.query(`
        SELECT * FROM events
        `);
  return events;
};

const getSingleEventService = async (eventId: number) => {

  //  if (!Number.isInteger(eventId) || eventId <= 0) {
  //   throw new Error("Invalid event id")
  // }

  // const result = await pool.query(
  //   `SELECT e.id, e.title, e.description, e.category, e.date, e.location,
  //             e.total_seats, e.available_seats, e.price, e.organizer_id,
  //             e.created_at, e.updated_at,
  //             u.id AS u_id, u.name AS u_name, u.email AS u_email
  //      FROM events e
  //      JOIN users u ON u.id = e.organizer_id
  //      WHERE e.id = $1`,
  //   [eventId],
  // );

  // if (result.rows.length === 0) {
  //   throw new Error("Event not found")
  // }

  // const row = result.rows[0];

  // const data = {
  //   id: row.id,
  //   title: row.title,
  //   description: row.description,
  //   category: row.category,
  //   date: row.date,
  //   location: row.location,
  //   total_seats: row.total_seats,
  //   available_seats: row.available_seats,
  //   price: row.price,
  //   organizer_id: row.organizer_id,
  //   organizer: {
  //     id: row.u_id,
  //     name: row.u_name,
  //     email: row.u_email,
  //   },
  //   created_at: row.created_at,
  //   updated_at: row.updated_at,
  // };
  // return data;
};

const SOLD_TICKETS = `(SELECT COALESCE(SUM(tickets_booked), 0)
                       FROM bookings
                       WHERE event_id = $1 AND status = 'confirmed')`;

const updateEventService = async (payload: any, eventId: number, userId: number) => {
  // Event ache kina ar owner ke
    const found = await pool.query(
      "SELECT id, organizer_id FROM events WHERE id = $1",
      [eventId],
    );

    // console.log("userId:", userId, typeof userId, found);

    if (found.rows.length === 0) {
      throw new Error("Event not found")
    }

    if (Number(found.rows[0].organizer_id) !== Number(userId)) {
      throw new Error("You can only update your own events")
    }

    

    // Shudhu allowed field gulo nao, baki shob ignore
    const { title, description, category, date, location, total_seats, price } =
      payload ?? {};

    const values: any[] = [eventId]; // $1 = event id
    const sets: string[] = [];
    const add = (column: string, value: unknown) => {
      values.push(value);
      sets.push(`${column} = $${values.length}`);
    };

    // Text field gulo
    const textFields = { title, description, category, location };
    for (const [column, value] of Object.entries(textFields)) {
      if (value === undefined) continue;
      if (typeof value !== "string" || value.trim() === "") {
        throw new Error("Empty string not allowed");
      }
      add(column, value.trim());
    }

    if (date !== undefined) {
      if (typeof date !== "string" || Number.isNaN(Date.parse(date))) {
        throw new Error("date must be a valid date");
      }
      add("date", date);
    }

    if (price !== undefined) {
      if (typeof price !== "number" || !Number.isFinite(price) || price < 0) {
        throw new Error("price must be a number greater than or equal to 0");
      }
      add("price", price);
    }

    let seatGuard = "";
    if (total_seats !== undefined) {
      if (!Number.isInteger(total_seats) || total_seats <= 0) {
        throw new Error("total_seats must be a positive integer")
      }
      values.push(total_seats);
      const idx = values.length;
      sets.push(`total_seats = $${idx}`);
      sets.push(`available_seats = $${idx}::int - ${SOLD_TICKETS}`);
      // new total sold er kom hole update ei hobe na
      seatGuard = `AND $${idx}::int >= ${SOLD_TICKETS}`;
    }

    // Empty body / kono valid field nai
    if (sets.length === 0) {
      throw new Error("At least one updatable field is required");
    }

    const result = await pool.query(
      `UPDATE events
       SET ${sets.join(", ")}, updated_at = NOW()
       WHERE id = $1 ${seatGuard}
       RETURNING id, title, description, category, date, location,
                 total_seats, available_seats, price, organizer_id,
                 created_at, updated_at`,
      values,
    );

    // Event ache (upore check korechi), tai 0 row mane seat guard fail
    if (result.rows.length === 0) {
      throw new Error("total_seats cannot be lower than the tickets already sold");
    }

  return result;
};

const deleteEventService = async (id: string, organizerId: number) => {
  // Event khuje ber koro (event id diye)
  const found = await pool.query(
    "SELECT id, organizer_id FROM events WHERE id = $1",
    [id],
  );

  if (found.rows.length === 0) {
    throw new Error("Event not found");
  }

  // Owner check
  if (Number(found.rows[0].organizer_id) !== Number(organizerId)) {
    throw new Error("You can only delete your own events");
  }

  // Delete shudhu tokhon-i jokhon owner match kore ar confirmed booking nai
  const result = await pool.query(
    `DELETE FROM events e
     WHERE e.id = $1
       AND e.organizer_id = $2
       AND NOT EXISTS (
         SELECT 1 FROM bookings b
         WHERE b.event_id = e.id AND b.status = 'confirmed'
       )
     RETURNING e.id`,
    [id, organizerId],
  );

  // Event ache, owner o thik, tahole 0 row mane confirmed booking ache
  if (result.rows.length === 0) {
    throw new Error("Cannot delete an event that has confirmed bookings");
  }

  return result;
};

export const eventsServices = {
  createEventsService,
  getAllEventsService,
  getSingleEventService,
  updateEventService,
  deleteEventService,
};
