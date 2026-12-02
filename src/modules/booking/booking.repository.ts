import { pool } from "../../config/db";
import type {
  IBooking,
  IBookingWithEvent,
  ICreateBooking,
} from "./booking.interface";

const createBooking = async (
  data: ICreateBooking,
  attendeeId: number,
): Promise<IBooking | null> => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const seatUpdate = await client.query(
      `UPDATE events
       SET available_seats = available_seats - $1, updated_at = NOW()
       WHERE id = $2 AND available_seats >= $1
       RETURNING id`,
      [data.tickets_booked, data.event_id],
    );

    if (seatUpdate.rowCount === 0) {
      await client.query("ROLLBACK");
      return null;
    }

    const result = await client.query<IBooking>(
      `INSERT INTO bookings (event_id, attendee_id, tickets_booked, total_price)
       SELECT e.id, $2::int, $3::int, e.price * $3::int
       FROM events e
       WHERE e.id = $1
       RETURNING *`,
      [data.event_id, attendeeId, data.tickets_booked],
    );

    await client.query("COMMIT");
    return result.rows[0];
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

interface BookingListRow {
  id: number;
  event_id: number;
  event_title: string;
  event_date: Date;
  event_location: string;
  tickets_booked: number;
  total_price: string;
  status: "confirmed" | "cancelled";
  created_at: Date;
}

const getUserBookings = async (
  userId: number,
): Promise<IBookingWithEvent[]> => {
  const result = await pool.query<BookingListRow>(
    `SELECT b.id,
            e.id AS event_id,
            e.title AS event_title,
            e.date AS event_date,
            e.location AS event_location,
            b.tickets_booked,
            b.total_price,
            b.status,
            b.created_at
     FROM bookings b
     JOIN events e ON e.id = b.event_id
     WHERE b.attendee_id = $1
     ORDER BY b.created_at DESC`,
    [userId],
  );

  return result.rows.map((row) => ({
    id: row.id,
    event: {
      id: row.event_id,
      title: row.event_title,
      date: row.event_date,
      location: row.event_location,
    },
    tickets_booked: row.tickets_booked,
    total_price: row.total_price,
    status: row.status,
    created_at: row.created_at,
  }));
};

const findById = async (id: number): Promise<IBooking | undefined> => {
  const result = await pool.query<IBooking>(
    "SELECT * FROM bookings WHERE id = $1",
    [id],
  );
  return result.rows[0];
};

const cancelBooking = async (id: number): Promise<IBooking | null> => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const result = await client.query<IBooking>(
      `UPDATE bookings
       SET status = 'cancelled', updated_at = NOW()
       WHERE id = $1 AND status = 'confirmed'
       RETURNING *`,
      [id],
    );

    if (result.rowCount === 0) {
      await client.query("ROLLBACK");
      return null;
    }

    const booking = result.rows[0];

    await client.query(
      `UPDATE events
       SET available_seats = available_seats + $1, updated_at = NOW()
       WHERE id = $2`,
      [booking.tickets_booked, booking.event_id],
    );

    await client.query("COMMIT");
    return booking;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

export const bookingRepository = {
  createBooking,
  getUserBookings,
  findById,
  cancelBooking,
};
