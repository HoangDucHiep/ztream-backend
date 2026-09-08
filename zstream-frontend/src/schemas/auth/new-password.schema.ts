import { z } from "zod";

export const newPasswordSchema = z
	.object({
		password: z.string().min(8, "password.required"),
		passwordRepeat: z.string().min(8, "password.required"),
	})
	.refine((data) => data.password === data.passwordRepeat, {
		message: "Passwords do not match",
		path: ["passwordRepeat"],
	});

export type TypeNewPasswordSchema = z.infer<typeof newPasswordSchema>;
