import bcrypt from "bcrypt";
import jwt, { type SignOptions } from "jsonwebtoken";
import { AppError } from "../../utils/AppError";
import type { ICreateUser } from "./auth.interface";
import { authRepository } from "./auth.repository";

const SALT_ROUNDS = 10;

const signup = async (payload: ICreateUser) => {
  const existing = await authRepository.findByEmail(payload.email);
  if (existing) {
    throw new AppError(409, "Email already registered");
  }

  const hashedPassword = await bcrypt.hash(payload.password, SALT_ROUNDS);

  return authRepository.createUser({ ...payload, password: hashedPassword });
};

const login = async (email: string, password: string) => {
  const user = await authRepository.findByEmail(email);

  if (!user) {
    throw new AppError(401, "Invalid email or password");
  }

  const isMatch = await bcrypt.compare(password, user.password);
  if (!isMatch) {
    throw new AppError(401, "Invalid email or password");
  }

  const token = jwt.sign(
    { id: user.id, role: user.role },
    process.env.JWT_SECRET as string,
    { expiresIn: process.env.JWT_EXPIRES_IN as SignOptions["expiresIn"] },
  );

  return {
    token,
    user: { id: user.id, name: user.name, email: user.email, role: user.role },
  };
};

export const authService = { signup, login };