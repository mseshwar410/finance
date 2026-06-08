import { z } from 'zod';

export const SaveCollectionDto = z.object({
    loanAccountId: z.number().int().positive('Loan account ID must be a positive integer'),
    collectionDate: z.string().min(1, 'Collection date is required'),
    collectionAmount: z.number().nonnegative('Collection amount must be non-negative'),
    collectedAmount: z.number().nonnegative('Collected amount must be non-negative'),
    paymentMode: z.enum(['CASH', 'UPI', 'BANK']).default('CASH')
});

export type SaveCollectionDto = z.infer<typeof SaveCollectionDto>;
