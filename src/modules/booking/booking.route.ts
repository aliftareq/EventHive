import { Router } from "express";
import { auth } from "../../middleware/auth.middleware";
import { validate } from "../../middleware/validate.middleware";
import { bookingController } from "./booking.controller";
import {
  bookingIdParamSchema,
  createBookingSchema,
} from "./booking.validation";

const router = Router();

router.post(
  "/",
  auth(),
  validate({ body: createBookingSchema }),
  bookingController.createBooking,
);

router.get("/", auth(), bookingController.getUserBookings);

router.patch(
  "/:id/cancel",
  auth(),
  validate({ params: bookingIdParamSchema }),
  bookingController.cancelBooking,
);

export const bookingRoute = router;
