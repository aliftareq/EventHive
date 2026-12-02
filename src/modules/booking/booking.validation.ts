import { z } from "zod";

export const createBookingSchema = z.object({
  event_id: z.number().int().positive("Invalid event id"),
  tickets_booked: z.number().int().min(1, "Must be at least 1"),
});

export const bookingIdParamSchema = z.object({
  id: z.coerce.number().int().positive("Invalid booking id"),
});
