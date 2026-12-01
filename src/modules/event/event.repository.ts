import { pool } from "../../config/db";
import type {
  ICreateEvent,
  IEvent,
  IEventWithOrganizer,
  IUpdateEvent,
} from "./event.interface";

const createEvent = async (
  data: ICreateEvent,
  organizerId: number,
): Promise<IEvent> => {
  const result = await pool.query<IEvent>(
    `INSERT INTO events
       (title, description, category, date, location, total_seats, available_seats, price, organizer_id)
     VALUES ($1, $2, $3, $4, $5, $6, $6, $7, $8)
     RETURNING *`,
    [
      data.title,
      data.description,
      data.category,
      data.date,
      data.location,
      data.total_seats,
      data.price,
      organizerId,
    ],
  );
  return result.rows[0];
};

const getAllEvents = async (search?: string): Promise<IEvent[]> => {
  if (search) {
    const result = await pool.query<IEvent>(
      `SELECT * FROM events
       WHERE title ILIKE $1 OR description ILIKE $1
       ORDER BY created_at DESC`,
      [`%${search}%`],
    );
    return result.rows;
  }

  const result = await pool.query<IEvent>(
    "SELECT * FROM events ORDER BY created_at DESC",
  );
  return result.rows;
};

const findById = async (id: number): Promise<IEvent | undefined> => {
  const result = await pool.query<IEvent>(
    "SELECT * FROM events WHERE id = $1",
    [id],
  );
  return result.rows[0];
};

const findByIdWithOrganizer = async (
  id: number,
): Promise<IEventWithOrganizer | undefined> => {
  const result = await pool.query<IEventWithOrganizer>(
    `SELECT e.*,
            json_build_object('id', u.id, 'name', u.name, 'email', u.email) AS organizer
     FROM events e
     JOIN users u ON u.id = e.organizer_id
     WHERE e.id = $1`,
    [id],
  );
  return result.rows[0];
};

const getSoldTickets = async (eventId: number): Promise<number> => {
  const result = await pool.query<{ sold: number }>(
    `SELECT COALESCE(SUM(tickets_booked), 0)::int AS sold
     FROM bookings
     WHERE event_id = $1 AND status = 'confirmed'`,
    [eventId],
  );
  return result.rows[0].sold;
};

const hasConfirmedBookings = async (eventId: number): Promise<boolean> => {
  const result = await pool.query<{ exists: boolean }>(
    `SELECT EXISTS(
       SELECT 1 FROM bookings WHERE event_id = $1 AND status = 'confirmed'
     ) AS exists`,
    [eventId],
  );
  return result.rows[0].exists;
};

const UPDATABLE_FIELDS = [
  "title",
  "description",
  "category",
  "date",
  "location",
  "total_seats",
  "price",
] as const;

const updateEvent = async (
  id: number,
  data: IUpdateEvent,
  availableSeats?: number,
): Promise<IEvent> => {
  const sets: string[] = [];
  const values: unknown[] = [];

  for (const field of UPDATABLE_FIELDS) {
    if (data[field] !== undefined) {
      values.push(data[field]);
      sets.push(`${field} = $${values.length}`);
    }
  }

  if (availableSeats !== undefined) {
    values.push(availableSeats);
    sets.push(`available_seats = $${values.length}`);
  }

  sets.push("updated_at = NOW()");

  values.push(id);
  const result = await pool.query<IEvent>(
    `UPDATE events SET ${sets.join(", ")} WHERE id = $${values.length} RETURNING *`,
    values,
  );
  return result.rows[0];
};

const deleteEvent = async (id: number): Promise<void> => {
  await pool.query("DELETE FROM events WHERE id = $1", [id]);
};

export const eventRepository = {
  createEvent,
  getAllEvents,
  findById,
  findByIdWithOrganizer,
  getSoldTickets,
  hasConfirmedBookings,
  updateEvent,
  deleteEvent,
};
