import { pool } from "../../config/db";
import type { ICreateUser, IUser, IUserPublic } from "./auth.interface";

const findByEmail = async (email: string): Promise<IUser | undefined> => {
  const result = await pool.query<IUser>(
    "SELECT * FROM users WHERE email = $1",
    [email],
  );
  return result.rows[0];
};

const createUser = async (data: ICreateUser): Promise<IUserPublic> => {
  const result = await pool.query<IUserPublic>(
    `INSERT INTO users (name, email, password, role)
     VALUES ($1, $2, $3, $4)
     RETURNING id, name, email, role, created_at, updated_at`,
    [data.name, data.email, data.password, data.role],
  );
  return result.rows[0];
};

export const authRepository = { findByEmail, createUser };