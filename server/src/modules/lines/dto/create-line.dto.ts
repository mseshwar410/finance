import { z } from 'zod';

export const CreateLineDto = z.object({
    lineName: z.string().min(1, 'Line name is required'),
    lineOpenDate: z.string().min(1, 'Line open date is required'),
    lineType: z.enum(['Daily', 'Weekly', 'Monthly'], {
        errorMap: () => ({ message: 'Line type must be Daily, Weekly, or Monthly' })
    }),
    lineEntryType: z.enum(['New', 'Old'], {
        errorMap: () => ({ message: 'Line entry type must be New or Old' })
    }),
    thittamType: z.string().min(1, 'Thittam type is required'),
    clientId: z.number().int().positive().optional().nullable(),
    weeklyDay: z.string().max(50).optional().nullable(),
    interestPerHundred: z.coerce.number().min(0).optional().nullable(),
    processingFee: z.coerce.number().min(0).optional().nullable(),
    noOfDues: z.coerce.number().int().min(1).optional().nullable(),
    overdueDays: z.coerce.number().int().min(1).optional().nullable(),
    status: z.enum(['ACTIVE', 'INACTIVE']).optional().default('ACTIVE')
});

export type CreateLineDto = z.infer<typeof CreateLineDto>;
