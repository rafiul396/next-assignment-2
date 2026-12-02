import type { Request, Response } from "express";
import { bookingsServices } from "./booking.service";

const createBookingController = async (req: Request, res: Response) => {
  try {
    const result = await bookingsServices.createBookingService(
      req.body,
      req.user?.id as number,
    );
    res.status(201).json({
      success: true,
      message: "Tickets booked successfully",
      data: result.rows,
    });
  } catch (error: any) {
    if(error.message === "Organizers cannot book their own events"){
      return res.status(403).json({
      success: false,
      message: error?.message,
    });
    }

    if(error.message === "Cannot book an event that has already passed"){
      return res.status(400).json({
      success: false,
      message: error?.message,
      });
    }

    if(error.message === "Event not found"){
      return res.status(404).json({
      success: false,
      message: error?.message,
      });
    }

    res.status(500).json({
      success: false,
      message: error?.message,
    });
  }
};

const getMyBookingsController = async (req: Request, res: Response) => {
  try {
    const data = await bookingsServices.getMyBookingsService(
      req.user?.id as number,
    );

    return res.status(200).json({
      success: true,
      message: "Bookings retrieved successfully",
      data,
    });
  } catch (error) {
    console.error(error);
    return res
      .status(500)
      .json({ success: false, message: "Internal server error" });
  }
};

const cancelBookingController = async (req: Request, res: Response) => {
  try {
    const convertParamsInNumber = Number(req.params.id)
    const result = await bookingsServices.cancelBookingService(
       convertParamsInNumber as number,
      req.user?.id as number,
    );

    return res.status(200).json({
      success: true,
      message: "Booking cancelled successfully",
      data: result.rows[0],
    });
  } catch (error: any) {
    if(error.message === "Invalid booking id"){
      return res
      .status(400)
      .json({ success: false, message: "Invalid booking id" });
    }

    if(error.message === "Booking not found"){
       return res
      .status(404)
      .json({ success: false, message: "Booking not found"});
    }

    if(error.message === "You can only cancel your own bookings"){
       return res
      .status(403)
      .json({ success: false, message: "You can only cancel your own bookings"});
    }

    if(error.message === "Booking is already cancelled"){
      return res
      .status(409)
      .json({ success: false, message: "Booking is already cancelled"});
    }

    if(error.message === "Cannot cancel a booking after the event has started"){
      return res
      .status(400)
      .json({ success: false, message: "Cannot cancel a booking after the event has started"});
    }

    return res
      .status(500)
      .json({ success: false, message: "Internal server error" });
  }
};

export const bookingsControllers = {
  createBookingController,
  getMyBookingsController,
  cancelBookingController,
};
