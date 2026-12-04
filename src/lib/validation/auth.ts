import { z } from "zod";

export const signInSchema = z.object({
  email: z.email("Ange en giltig e-postadress."),
  password: z.string().min(8, "Lösenordet måste ha minst 8 tecken."),
});

export const signUpSchema = signInSchema
  .extend({
    name: z.string().trim().min(2, "Ange ditt namn."),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Lösenorden matchar inte.",
    path: ["confirmPassword"],
  });

export const geminiKeySchema = z.object({
  apiKey: z
    .string()
    .trim()
    .min(20, "API-nyckeln verkar vara för kort.")
    .max(500, "API-nyckeln verkar vara för lång."),
});
