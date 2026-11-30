import { z } from 'zod';

export const UpdateLineSettingsDto = z.object({
    interestPerHundred: z.coerce.number().min(0).optional().nullable(),
    processingFee: z.coerce.number().min(0).optional().nullable(),
    noOfDues: z.coerce.number().int().min(1).optional().nullable(),
    overdueDays: z.coerce.number().int().min(1).optional().nullable(),
    status: z.enum(['ACTIVE', 'INACTIVE']).optional()
});

export type UpdateLineSettingsDto = z.infer<typeof UpdateLineSettingsDto>;
