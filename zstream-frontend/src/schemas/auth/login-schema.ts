import { z } from "zod";

export const loginSchema = z.object({
	login: z.string().min(1, "login.required"),
	password: z.string().min(8, "password.required"),
	pin: z.string().optional(),
});

export type TypeLoginSchema = z.infer<typeof loginSchema>;
