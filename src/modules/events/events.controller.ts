import type { Request, Response } from "express";
import { eventsServices } from "./events.service";

const createEventsController = async (req: Request, res: Response) => {
  try {
    const result = await eventsServices.createEventsService(
      req.body,
      req.user!.id,
    );
    res.status(201).json({
      success: true,
      message: "Event created successfully",
      data: result.rows,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error?.message,
    });
  }
};

const getAllEventsController = async (req: Request, res: Response) => {
  try {
    const result = await eventsServices.getAllEventsService();
    res.status(200).json({
      success: true,
      message: "Events retrieved successfully",
      data: result.rows,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error?.message,
    });
  }
};

const getSingleEventController = async (req: Request, res: Response) => {
  try {
    const isIdNumber = Number(req.params.id);

    

    if (!Number.isInteger(isIdNumber) || isIdNumber <= 0) {
      return res.status(400).json({
        success: false,
        message: "invalid id",
      });
    }
    const result = await eventsServices.getSingleEventService(isIdNumber);
    
    res.status(200).json({
      success: true,
      message: "Events retrieved successfully",
      result,
    });
  } catch (error: any) {

    if(error.message === "Invalid event id"){
      return res.status(400).json({ success: false, message: "Invalid event id" });
    }

    if(error.message === "Event not found"){
      return res.status(404).json({ success: false, message: "Event not found" });
    }

    res.status(500).json({
      success: false,
      message: error?.message,
    });
  }
};

const updateEventController = async (req: Request, res: Response) => {
  try {
    const eventId  = Number(req.params.id);
    const userId = req.user!.id;
    console.log("userId from controller", userId);
    

    const result = await eventsServices.updateEventService(req.body, eventId as number, userId as number)

    return res.status(200).json({
      success: true,
      message: "Event updated successfully",
      data: result.rows[0],
    });
  } catch (error: any) {

    if(error.message === "Event not found"){
      return res.status(404).json({ 
        success: false, 
        message: "Event not found" 
      });
    }

    if(error.message === "You can only update your own events"){
      return res.status(403).json({ 
        success: false, 
        message: error.message
      });
    }

    if(error.message === "Empty string not allowed"){
      return res.status(400).json({ 
        success: false, 
        message: error.message
      });
    }

    if(error.message === "date must be a valid date"){
      return res.status(400).json({ 
        success: false, 
        message: error.message
      });
    }

    if(error.message === "price must be a number greater than or equal to 0"){
      return res.status(400).json({ 
        success: false, 
        message: error.message
      });
    }

    if(error.message === "total_seats must be a positive integer"){
      return res.status(400).json({ 
        success: false, 
        message: error.message
      });
    }

    if(error.message === "At least one updatable field is required"){
      return res.status(400).json({ 
        success: false, 
        message: error.message
      });
    }

    if(error.message === "total_seats cannot be lower than the tickets already sold"){
      return res.status(400).json({ 
        success: false, 
        message: error.message
      });
    }

    if(error?.message === "Request body cannot be empty")
    res.status(400).json({
      success: false,
      message: error?.message,
    });

    res.status(500).json({
      success: false,
      message: error?.message,
      debug: error?.stack,
    });
  }
};

const deleteEventController = async(req: Request, res: Response) => {
  try {
    const {id} = req.params;
    const result = await eventsServices.deleteEventService(id as string, req.user!.id);

    if(!result.rows[0]){
      return res.status(404).json({
      success: false,
      message: "event not found",
    });
    }

    res.status(200).json({
      success: true,
      message: "Event deleted successfully",
      data: null,
    });
  } catch (error: any) {
    if(error?.message === "Event not found"){
      return res.status(404).json({
      success: false,
      message: error?.message,
    });
    }

    if(error?.message === "You can only delete your own events"){
      return res.status(403).json({
      success: false,
      message: error?.message,
    });
    }

    if(error?.message === "Cannot delete an event that has confirmed bookings"){
      return res.status(403).json({
      success: false,
      message: error?.message,
    });
    }
    res.status(500).json({
      success: false,
      message: error?.message,
    });
  }
}

export const eventsControllers = {
  createEventsController,
  getAllEventsController,
  getSingleEventController,
  updateEventController,
  deleteEventController,
};
