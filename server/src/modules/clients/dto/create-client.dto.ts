import { z } from 'zod';

export const CreateClientDto = z.object({
    name: z
        .string()
        .min(2, 'Client name must be at least 2 characters long')
        .max(100, 'Client name must not exceed 100 characters'),

    email: z.string().email('Please provide a valid email address'),

    phone: z
        .string()
        .regex(/^\+?[1-9]\d{1,14}$/, 'Please provide a valid phone number')
        .optional(),

    uniqueCode: z
        .string()
        .min(2, 'Unique code must be at least 2 characters long')
        .max(10, 'Unique code must not exceed 10 characters')
        .regex(/^[A-Z0-9]+$/, 'Unique code can only contain uppercase letters and numbers'),

    superAdminId: z.number().int('Super admin ID must be an integer').positive('Super admin ID must be positive')
});

export type CreateClientDto = z.infer<typeof CreateClientDto>;
