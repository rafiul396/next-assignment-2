import type { NextFunction, Request, Response } from "express";
import jwt, { type JwtPayload } from "jsonwebtoken";
import config from "../config";
import { pool } from "../db";

const authBooking = async (req: Request, res: Response, next: NextFunction) => {
  const token = req.headers.authorization;
  if (!token) {
    return res.status(401).json({
      success: false,
      message: "invalid token",
    });
  }

  const decode = jwt.verify(token as string, config.secret_key) as JwtPayload;

  const user = await pool.query(
    `
    SELECT * FROM users WHERE email = $1
    `,
    [decode.email],
  );

  if (user.rowCount === 0) {
    return res.status(400).json({
      success: false,
      message: "validation failure",
    });
  }

//   if (user.rows[0].role !== "organizer") {
//     return res.status(403).json({
//       success: false,
//       message: "caller is not an organizer",
//     });
//   }

req.user = user.rows[0];

  next();
};

export default authBooking;




