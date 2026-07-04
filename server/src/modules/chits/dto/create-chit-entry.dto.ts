import { z } from 'zod';

export const CreateChitEntryDto = z.object({
  chitId: z.number({ required_error: 'Chit ID is required' }).int().positive(),
  dueNo: z.number({ required_error: 'Due No is required' }).int().positive(),
  paidDate: z.string({ required_error: 'Paid Date is required' }),
  dueAmount: z.number({ required_error: 'Due Amount is required' }).min(0),
  kaseerAmount: z.number().optional().default(0),
  netAmount: z.number().optional().default(0),
  riPercent: z.number().optional().default(0),
  picked: z.boolean().optional().default(false),
  narration: z.string().optional()
});

export type CreateChitEntryDto = z.infer<typeof CreateChitEntryDto>;
