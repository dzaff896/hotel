import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().trim().email().max(254).transform((email) => email.toLowerCase()),
  password: z.string().min(1).max(72),
});

export const userCreateSchema = z.object({
  name: z.string().trim().min(1).max(120),
  email: z.string().trim().email().max(254).transform((email) => email.toLowerCase()),
  role: z.enum(["ADMIN", "MANAGER", "RESEPSIONIS"]),
  password: z.string().min(12).max(72),
});
