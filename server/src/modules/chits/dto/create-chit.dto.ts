import { z } from 'zod';

export const CreateChitDto = z.object({
    lineNo: z.string().min(1, 'Line number is required'),
    chitNameCustId: z.string().min(1, 'Customer ID is required'),
    chitAmount: z.number().positive('Chit amount must be positive'),
    totalDue: z.number().int().positive('Total due must be a positive integer'),
    commissionAmount: z.number().min(0, 'Commission amount cannot be negative'),
    chitOpenDate: z.string().min(1, 'Chit open date is required'),
    isCompleted: z.boolean().optional().default(false)
});

export type CreateChitDto = z.infer<typeof CreateChitDto>;

export const UpdateChitDto = CreateChitDto.partial();
export type UpdateChitDto = z.infer<typeof UpdateChitDto>;
