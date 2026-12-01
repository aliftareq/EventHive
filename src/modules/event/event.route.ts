import { Router } from "express";
import { auth } from "../../middleware/auth.middleware";
import { validate } from "../../middleware/validate.middleware";
import { eventController } from "./event.controller";
import {
  createEventSchema,
  eventIdParamSchema,
  searchQuerySchema,
  updateEventSchema,
} from "./event.validation";

const router = Router();

router.post(
  "/",
  auth("organizer"),
  validate({ body: createEventSchema }),
  eventController.createEvent,
);

router.get(
  "/",
  validate({ query: searchQuerySchema }),
  eventController.getAllEvents,
);

router.get(
  "/:id",
  validate({ params: eventIdParamSchema }),
  eventController.getEventById,
);

router.patch(
  "/:id",
  auth(),
  validate({ params: eventIdParamSchema, body: updateEventSchema }),
  eventController.updateEvent,
);

router.delete(
  "/:id",
  auth(),
  validate({ params: eventIdParamSchema }),
  eventController.deleteEvent,
);

export const eventRoute = router;
