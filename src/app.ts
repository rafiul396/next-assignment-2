import type { Application, Request, Response } from "express";
import { authRouter } from "./modules/auth/auth.route";
import { eventsRouter } from "./modules/events/events.route";
import { bookingsRouter } from "./modules/bookings/booking.route";
// import { userRoute } from "./modules/users/users.route";
const express = require('express');
const app: Application = express()

app.use(express.json());

app.get('/', (req: Request, res: Response) => {
  res.status(200).json({greeting: "Welcome to Evenhive"})
})

app.use("/api/v1/auth", authRouter)
app.use("/api/v1/events", eventsRouter)
app.use("/api/v1/bookings", bookingsRouter)

export default app;