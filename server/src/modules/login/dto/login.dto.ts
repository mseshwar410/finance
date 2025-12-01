import { z } from 'zod';

export const LoginDto = z.object({
  phone: z
    .string()
    .regex(/^[0-9]{10}$/, 'Phone number must be exactly 10 digits'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

export type LoginDtoType = z.infer<typeof LoginDto>;
