import { z } from 'zod';

export const CreateVoucherDto = z.object({
    voucherType: z.enum(['RECEIPT', 'PAYMENT']),
    category: z.enum([
        'LINE_VOUCHER',
        'EMPLOYEE_VOUCHER',
        'EXPENSE_VOUCHER',
        'LINE_MINUS_VOUCHER',
        'LINE_RETURN_VOUCHER',
        'LINE_INVESTMENT_VOUCHER',
        'LINE_PLUS_VOUCHER'
    ]),
    voucherDate: z.string().min(1, 'Voucher Date is required'),
    amount: z.number().positive('Amount must be positive'),
    remarks: z.string().optional().nullable(),
    lineNumber: z.number().int().optional().nullable(),
    expenseId: z.number().int().optional().nullable(),
    employeeId: z.number().int().optional().nullable(),
    customerCode: z.string().optional().nullable()
});

export type CreateVoucherDto = z.infer<typeof CreateVoucherDto>;

export const UpdateVoucherDto = CreateVoucherDto.partial();
export type UpdateVoucherDto = z.infer<typeof UpdateVoucherDto>;
