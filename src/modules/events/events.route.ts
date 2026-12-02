import { Router } from "express";
import { eventsControllers } from "./events.controller";
import auth from "../../middleware/auth";
import authDelete from "../../middleware/auth.delete";


const router = Router();
// /api/v1/events
router.post("/", auth, eventsControllers.createEventsController)
router.get("/", eventsControllers.getAllEventsController)
router.get("/:id", eventsControllers.getSingleEventController)
router.patch("/:id", auth, eventsControllers.updateEventController)
router.delete("/:id", authDelete, eventsControllers.deleteEventController)

export const eventsRouter = router;