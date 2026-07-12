import { z } from 'zod/v4';

export const SendOtpDto = z.object({
    email: z.string().email('Invalid email address')
});

export type SendOtpDto = z.infer<typeof SendOtpDto>;
