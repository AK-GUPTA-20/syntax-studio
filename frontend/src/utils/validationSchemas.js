import { z } from 'zod';

export const adminLoginSchema = z.object({
  password: z
    .string()
    .min(6, 'Password must be at least 6 characters')
    .max(128, 'Password cannot exceed 128 characters'),
});

export const blueprintEmailSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address').max(100),
});

export const contactInquirySchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Please provide your full name (min 2 characters)')
    .max(100, 'Name cannot exceed 100 characters'),
  email: z.string().trim().email('Please provide a valid email address').max(100),
  phone: z
    .string()
    .trim()
    .optional()
    .refine(
      (val) => {
        if (!val) return true;
        const cleaned = val.replace(/[\s\-()]/g, '').replace(/^(\+91|91|0)/, '');
        return /^[6-9]\d{9}$/.test(cleaned);
      },
      'Please enter a valid 10-digit Indian mobile number'
    ),
  message: z
    .string()
    .trim()
    .min(10, 'Please share a brief description of your project (at least 10 characters)')
    .max(3000, 'Project description cannot exceed 3,000 characters'),
});
