import { AppError } from "../../utils/AppError";
import { eventRepository } from "./event.repository";
import type { ICreateEvent, IUpdateEvent } from "./event.interface";

const createEvent = async (data: ICreateEvent, organizerId: number) => {
  return eventRepository.createEvent(data, organizerId);
};

const getAllEvents = async (search?: string) => {
  return eventRepository.getAllEvents(search);
};

const getEventById = async (id: number) => {
  const event = await eventRepository.findByIdWithOrganizer(id);

  if (!event) {
    throw new AppError(404, "Event not found");
  }

  return event;
};

const updateEvent = async (id: number, userId: number, data: IUpdateEvent) => {
  const event = await eventRepository.findById(id);

  if (!event) {
    throw new AppError(404, "Event not found");
  }

  if (event.organizer_id !== userId) {
    throw new AppError(403, "You can only update or delete your own events");
  }

  let availableSeats: number | undefined;

  if (data.total_seats !== undefined) {
    const sold = await eventRepository.getSoldTickets(id);
    availableSeats = data.total_seats - sold;

    if (availableSeats < 0) {
      throw new AppError(
        400,
        "Total seats cannot be lower than tickets already sold",
      );
    }
  }

  return eventRepository.updateEvent(id, data, availableSeats);
};

const deleteEvent = async (id: number, userId: number) => {
  const event = await eventRepository.findById(id);

  if (!event) {
    throw new AppError(404, "Event not found");
  }

  if (event.organizer_id !== userId) {
    throw new AppError(403, "You can only delete your own events");
  }

  if (await eventRepository.hasConfirmedBookings(id)) {
    throw new AppError(
      400,
      "Cannot delete an event that has confirmed bookings",
    );
  }

  await eventRepository.deleteEvent(id);
};

export const eventService = {
  createEvent,
  getAllEvents,
  getEventById,
  updateEvent,
  deleteEvent,
};
