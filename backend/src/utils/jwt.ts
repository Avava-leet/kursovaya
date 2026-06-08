import jwt from "jsonwebtoken";

const SECRET = process.env.JWT_SECRET || "trawler_secret_key_2024";

export const signToken = (id: number, login: string, role: string): string => {
  return jwt.sign({ id, login, role }, SECRET, { expiresIn: "7d" });
};

export const verifyToken = (token: string): { id: number; login: string; role: string } => {
  return jwt.verify(token, SECRET) as { id: number; login: string; role: string };
};
