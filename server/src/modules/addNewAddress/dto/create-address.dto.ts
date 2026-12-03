import { z } from 'zod';

export const CreateAddressDto = z.object({
    title: z.string().optional().nullable(),
    name: z.string().min(2, 'First name must be at least 2 characters'),
    surname: z.string().optional().nullable(),
    fatherTitle: z.string().optional().nullable(),
    fatherName: z.string().optional().nullable(),
    dob: z.string().optional().nullable(),
    aadhaar: z
        .string()
        .regex(/^\d{12}$/, 'Enter valid 12-digit Aadhaar number')
        .optional()
        .nullable(),
    address: z.string().min(1, 'Address is required'),
    area: z.string().min(1, 'Area is required'),
    pincode: z.string().regex(/^\d{6}$/, 'Enter valid 6-digit PIN code').optional().nullable(),
    mobileNumber: z.string().regex(/^[6-9]\d{9}$/, 'Enter valid 10-digit mobile number'),
    mobileNumber2: z.string().regex(/^[6-9]\d{9}$/, 'Enter valid 10-digit mobile number').optional().nullable(),
    mobileNumber3: z.string().regex(/^[6-9]\d{9}$/, 'Enter valid 10-digit mobile number').optional().nullable(),
    idProof1: z.string().optional().nullable(),
    idProof2: z.string().optional().nullable(),
    addressProof1: z.string().optional().nullable(),
    addressProof2: z.string().optional().nullable(),
    shopType: z.string().optional().nullable(),
    shopName: z.string().optional().nullable(),
    creditLimit: z.number().positive('Credit limit must be positive'),
    guarantorCode: z.string().optional().nullable(),
    status: z.string().optional().nullable(),
    clientId: z.number().int().positive().optional().nullable()
});

export type CreateAddressDto = z.infer<typeof CreateAddressDto>;
