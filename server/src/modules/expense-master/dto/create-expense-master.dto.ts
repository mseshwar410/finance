import { z } from 'zod';

export const CreateExpenseMasterDto = z.object({
    lineNumber: z.number().int('Line number must be an integer'),
    expenseName: z.string().min(1, 'Expense name is required'),
    status: z.enum(['ACTIVE', 'INACTIVE']).optional().default('ACTIVE'),
    clientId: z.number().int().positive().optional().nullable()
});

export type CreateExpenseMasterDto = z.infer<typeof CreateExpenseMasterDto>;

export const UpdateExpenseMasterDto = CreateExpenseMasterDto.partial();
export type UpdateExpenseMasterDto = z.infer<typeof UpdateExpenseMasterDto>;
