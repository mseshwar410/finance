import { z } from 'zod';

export const UpdateAccountDto = z.object({
    accountNo: z
        .string()
        .min(1, 'Account number is required')
        .regex(/^[0-9]+$/, 'Account number must contain only numbers')
        .optional(),
    loanAmount: z.number().positive('Loan amount must be greater than 0').optional(),
    interestAmount: z.number().nonnegative('Interest amount must be non-negative').optional(),
    noOfDue: z
        .number()
        .int()
        .min(1, 'Number of due must be at least 1')
        .max(999, 'Number of due cannot exceed 999')
        .optional(),
    dueAmount: z.number().positive('Due amount must be greater than 0').optional(),
    processingAmount: z.number().nonnegative('Processing amount must be non-negative').optional(),
    overDueDays: z.number().int().min(1, 'Overdue Days must be at least 1').optional(),
    previousCustomerAcNo: z.string().max(20).optional().nullable(),
    loanType: z.enum(['Daily', 'Weekly', 'Monthly']).optional().nullable(),
    weeklyDay: z.string().max(50).optional().nullable()
});

export type UpdateAccountDto = z.infer<typeof UpdateAccountDto>;
