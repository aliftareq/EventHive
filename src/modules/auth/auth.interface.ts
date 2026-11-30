export type UserRole = "attendee" | "organizer";

export interface IUser {
  id: number;
  name: string;
  email: string;
  password: string;
  role: UserRole;
  created_at: Date;
  updated_at: Date;
}

export type IUserPublic = Omit<IUser, "password">;

export interface ICreateUser {
  name: string;
  email: string;
  password: string;
  role: UserRole;
}
