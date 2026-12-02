import type { Request, Response } from "express";
import { authService } from "./auth.service";

const createAuthController = async (req: Request, res: Response) => {
  try {
    const result = await authService.createAuthService(req.body)
   
      res.status(201).json({
        success: true,
        message: "User registered successfully",
        data: result.rows[0]
      });
    
  } catch (error: any) {
    if(error.message === `duplicate key value violates unique constraint \"users_email_key\"`){
        res.status(409).json({
      success: false,
      message: "email already registered"
    });
    res.status(400).json({
      success: false,
      message: "validation failure"
    });
    }
  }
}

const loginUser = async(req: Request, res: Response) => {
    try {
        const result = await authService.loginUserIntoDB(req.body);

        res.status(200).json({
            success: true,
            message: "Login successful",
            data: result
        })
    } catch (error: any) {
        if (error.message === "validation failure") {
      return res.status(400).json({
        success: false,
        message: "validation failure",
      });
    }

    if (error.message === "Invalid email or password") {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }

}

export const authController = {
  createAuthController,
    loginUser,
}