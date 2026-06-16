import { z } from 'zod';

export const CreateAccountDto = z
    .object({
        accountType: z.enum(['NEW', 'RENEWAL'], {
            errorMap: () => ({ message: 'Account type must be NEW or RENEWAL' })
        }),
        customerCode: z.string().min(1, 'Customer ID is required'),
        lineNumber: z.number().int().positive('Line number must be a positive integer'),
        openDate: z.string().min(1, 'Open date is required'),
        enteredAccountNo: z
            .string()
            .min(1, 'Account number is required')
            .regex(/^[0-9]+$/, 'Account number must contain only numbers'),
        loanAmount: z.number().positive('Loan amount must be greater than 0'),
        interestAmount: z.number().nonnegative('Interest amount must be non-negative'),
        processingAmount: z.number().nonnegative('Processing amount must be non-negative'),
        overDueDays: z.number().int().min(1, 'Overdue Days must be at least 1').default(100),
        noOfDue: z
            .number()
            .int()
            .min(1, 'Number of due must be at least 1')
            .max(999, 'Number of due cannot exceed 999'),
        dueAmount: z.number().positive('Due amount must be greater than 0'),
        previousCustomerAcNo: z.string().max(20).optional().nullable(),
        collectionOrderNo: z.string().max(20).optional().nullable(),
        loanType: z.enum(['Daily', 'Weekly', 'Monthly']).optional().nullable(),
        weeklyDay: z.string().max(50).optional().nullable()
    })
    .refine(
        data => {
            if (data.accountType === 'NEW') {
                const prefix = String(data.lineNumber);
                let suffix = '';
                if (data.enteredAccountNo.startsWith(prefix) && data.enteredAccountNo.length === prefix.length + 3) {
                    suffix = data.enteredAccountNo.substring(prefix.length);
                } else {
                    suffix = data.enteredAccountNo;
                }
                const suffixVal = Number.parseInt(suffix, 10);
                return !isNaN(suffixVal) && suffixVal >= 1 && suffixVal <= 999;
            }
            return true;
        },
        {
            message: 'Account number suffix must be between 001 and 999 for the chosen line',
            path: ['enteredAccountNo']
        }
    );

export type CreateAccountDto = z.infer<typeof CreateAccountDto>;
