import { z } from "zod";

/** Samma gränser som better-auth (minst 8, högst 128 tecken). */
const newPassword = z
  .string()
  .min(8, "Det nya lösenordet måste ha minst 8 tecken.")
  .max(128, "Det nya lösenordet får ha högst 128 tecken.");

const existingPassword = (message: string) =>
  z.string().min(1, message).max(128, "Lösenordet är för långt.");

export const changePasswordSchema = z
  .object({
    currentPassword: existingPassword("Ange ditt nuvarande lösenord."),
    newPassword,
    confirmPassword: z.string(),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "De nya lösenorden matchar inte.",
    path: ["confirmPassword"],
  })
  .refine((data) => data.newPassword !== data.currentPassword, {
    message: "Det nya lösenordet måste skilja sig från det nuvarande.",
    path: ["newPassword"],
  });

export const deleteAccountSchema = z.object({
  password: existingPassword("Ange ditt lösenord för att radera kontot."),
});

export const forgotPasswordSchema = z.object({
  email: z.email("Ange en giltig e-postadress."),
});

export const resetPasswordSchema = z
  .object({
    newPassword,
    confirmPassword: z.string(),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Lösenorden matchar inte.",
    path: ["confirmPassword"],
  });
