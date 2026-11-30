import type { RequestHandler } from "express";
import jwt, { type JwtPayload } from "jsonwebtoken";
import { AppError } from "../utils/AppError";
import { UserRole } from "../modules/auth/auth.interface";

export const auth = (...roles: UserRole[]): RequestHandler => {
  return (req, res, next) => {
    const header = req.headers.authorization;

    if (!header) {
      throw new AppError(401, "Unauthorized access");
    }
    const token = header.startsWith("Bearer ") ? header.slice(7) : header;
    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET as string,
    ) as JwtPayload;

    const user = { id: decoded.id as number, role: decoded.role as UserRole };

    if (roles.length && !roles.includes(user.role)) {
      throw new AppError(403, "Forbidden");
    }

    req.user = user;
    next();
  };
};
