import bcrypt from "bcryptjs";
import { pool } from "../../db";
import jwt from "jsonwebtoken";
import config from "../../config";
import type { IUser } from "./auth.interface";

const createAuthService = async (payload: IUser) => {
  const { name, email, password, role } = payload;
  const hashPassword = await bcrypt.hash(password, 10);
  
  if (role) {
    const result = await pool.query(
      `INSERT INTO users (name, email, password, role) VALUES ($1, $2, $3, $4) RETURNING *`,
      [name, email, hashPassword, role],
    );
    return result
  } else {
    const result = await pool.query(
      `INSERT INTO users (name, email, password) VALUES ($1, $2, $3) RETURNING *`,
      [name, email, hashPassword],
    );
    return result
  }
};

const loginUserIntoDB = async (payload: any) => {
  // const { email, password } = payload;

  // if (!email || !password) {
  //   throw new Error("validation failure");
  // }

  // const user = await pool.query(
  //   `
  //       SELECT * FROM users WHERE email = $1
  //       `,
  //   [email],
  // );

  // if (user.rowCount === 0) {
  //   throw new Error("Invalid email or password");
  // }

  // const matchPassword = await bcrypt.compare(password, user.rows[0].password);

  // if (!matchPassword) {
  //   throw new Error("Invalid email or password");
  // }

  // const jwtPayload = {
  //   id: user.rows[0].id,
  //   name: user.rows[0].name,
  //   email: user.rows[0].email,
  // };

  // const token = jwt.sign(
  //   jwtPayload,
  //   config.secret_key,
  //   { expiresIn: "1d" },
  // );

  // const userInfo = {
  //   id: user.rows[0].id,
  //   name: user.rows[0].name,
  //   email: user.rows[0].email,
  //   role: user.rows[0].role,
  // };

  // return { token, user: userInfo };
};

export const authService = {
  createAuthService,
  loginUserIntoDB,
};
