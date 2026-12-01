import { z } from "zod";

export const createEventSchema = z.object({
  title: z.string().trim().min(1, "Title is required"),
  description: z.string().trim().min(1, "Description is required"),
  category: z.string().trim().min(1, "Category is required"),
  date: z.coerce.date(),
  location: z.string().trim().min(1, "Location is required"),
  total_seats: z.number().int().min(1, "Must be at least 1"),
  price: z.number().min(0, "Must be 0 or greater"),
});

export const updateEventSchema = createEventSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field is required",
  });

export const eventIdParamSchema = z.object({
  id: z.coerce.number().int().positive("Invalid event id"),
});

export const searchQuerySchema = z.object({
  search: z.string().optional(),
});
