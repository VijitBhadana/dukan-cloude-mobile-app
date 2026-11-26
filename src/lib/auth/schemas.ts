import { z } from 'zod';

// Form rules shared by the auth screens — same limits as the backend DTOs.

export const emailField = z.string().trim().min(1, 'Enter your email').email('Enter a valid email address');
export const newPasswordField = z.string().min(6, 'Use at least 6 characters');
export const otpField = z.string().regex(/^\d{6}$/, 'Enter the 6-digit code from your email');

export const loginSchema = z.object({
  email: emailField,
  password: z.string().min(1, 'Enter your password'),
});
export type LoginForm = z.infer<typeof loginSchema>;

export const profileSchema = z.object({
  name: z.string().trim().min(1, 'Enter your name').max(80, 'Keep it under 80 characters'),
  city: z.string().trim().max(80, 'Keep it under 80 characters'),
  pincode: z.string().trim().regex(/^(\d{6})?$/, 'Pincode must be 6 digits'),
});
export type ProfileForm = z.infer<typeof profileSchema>;
