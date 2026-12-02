import type { RequestHandler } from "express";
import { bookingService } from "./booking.service";

const createBooking: RequestHandler = async (req, res) => {
  const booking = await bookingService.createBooking(req.body, req.user!.id);

  res.status(201).json({
    success: true,
    message: "Tickets booked successfully",
    data: booking,
  });
};

const getUserBookings: RequestHandler = async (req, res) => {
  const bookings = await bookingService.getUserBookings(req.user!.id);

  res.status(200).json({
    success: true,
    message: "Bookings retrieved successfully",
    data: bookings,
  });
};

const cancelBooking: RequestHandler = async (req, res) => {
  const booking = await bookingService.cancelBooking(
    Number(req.params.id),
    req.user!.id,
  );

  res.status(200).json({
    success: true,
    message: "Booking cancelled successfully",
    data: booking,
  });
};

export const bookingController = {
  createBooking,
  getUserBookings,
  cancelBooking,
};
