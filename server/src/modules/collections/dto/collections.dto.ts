import { z } from 'zod';

export const SaveCollectionDto = z.object({
    loanAccountId: z.number().int().positive('Loan account ID must be a positive integer'),
    collectionDate: z.string().min(1, 'Collection date is required'),
    collectionAmount: z.number().nonnegative('Collection amount must be non-negative'),
    collectedAmount: z.number().nonnegative('Collected amount must be non-negative').optional(),
    cashAmount: z.number().nonnegative('Cash amount must be non-negative').optional(),
    upiAmount: z.number().nonnegative('UPI amount must be non-negative').optional(),
    paymentMode: z.enum(['CASH', 'UPI', 'SPLIT']).optional()
});

export type SaveCollectionDto = z.infer<typeof SaveCollectionDto>;
