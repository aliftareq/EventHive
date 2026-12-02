import { AppError } from "../../utils/AppError";
import { eventRepository } from "../event/event.repository";
import { bookingRepository } from "./booking.repository";
import type { ICreateBooking } from "./booking.interface";

const createBooking = async (data: ICreateBooking, userId: number) => {
  const event = await eventRepository.findById(data.event_id);

  if (!event) {
    throw new AppError(404, "Event not found");
  }

  if (event.organizer_id === userId) {
    throw new AppError(
      403,
      "Organizers cannot book tickets for their own events",
    );
  }

  if (event.date.getTime() <= Date.now()) {
    throw new AppError(400, "This event has already passed");
  }

  if (event.available_seats < data.tickets_booked) {
    throw new AppError(400, "Insufficient available seats for this event");
  }

  const booking = await bookingRepository.createBooking(data, userId);

  if (!booking) {
    throw new AppError(400, "Insufficient available seats for this event");
  }

  return booking;
};

const getUserBookings = async (userId: number) => {
  return bookingRepository.getUserBookings(userId);
};

const cancelBooking = async (bookingId: number, userId: number) => {
  const booking = await bookingRepository.findById(bookingId);

  if (!booking) {
    throw new AppError(404, "Booking not found");
  }

  if (booking.attendee_id !== userId) {
    throw new AppError(403, "You can only cancel your own bookings");
  }

  if (booking.status === "cancelled") {
    throw new AppError(409, "Booking is already cancelled");
  }

  const event = await eventRepository.findById(booking.event_id);

  if (!event) {
    throw new AppError(404, "Event not found");
  }

  if (event.date.getTime() <= Date.now()) {
    throw new AppError(
      400,
      "Booking cannot be cancelled after the event has started",
    );
  }

  const cancelled = await bookingRepository.cancelBooking(bookingId);

  if (!cancelled) {
    throw new AppError(409, "Booking is already cancelled");
  }

  return cancelled;
};

export const bookingService = {
  createBooking,
  getUserBookings,
  cancelBooking,
};
