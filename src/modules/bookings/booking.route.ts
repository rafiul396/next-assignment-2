import { Router } from "express";
import { bookingsControllers } from "./booking.controller";
import auth from "../../middleware/auth";
import authBooking from "../../middleware/auth.booking";

const router = Router();
// /api/v1/bookings

router.post("/", authBooking, bookingsControllers.createBookingController)
router.get("/", authBooking, bookingsControllers.getMyBookingsController)
router.patch("/:id/cancel", authBooking, bookingsControllers.cancelBookingController)

export const bookingsRouter = router;