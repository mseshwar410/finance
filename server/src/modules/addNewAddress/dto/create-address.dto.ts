import { z } from 'zod';

export const CreateAddressDto = z.object({
    title: z.string().optional().nullable(),
    middleName: z.string().min(2, 'Middle name must be at least 2 characters'),
    surname: z.string().optional().nullable(),
    fatherTitle: z.string().optional().nullable(),
    dob: z.string().optional().nullable(),
    aadhaar: z
        .string()
        .regex(/^\d{12}$/, 'Enter valid 12-digit Aadhaar number')
        .optional()
        .nullable(),
    address: z.string().min(1, 'Address is required'),
    area: z.string().min(1, 'Area is required'),
    district: z.string().optional().nullable(),
    state: z.string().optional().nullable(),
    city: z.string().optional().nullable(),
    taluk: z.string().optional().nullable(),
    pincode: z.string().regex(/^\d{6}$/, 'Enter valid 6-digit PIN code'),
    mobileNumber: z.string().regex(/^[6-9]\d{9}$/, 'Enter valid 10-digit mobile number'),
    phoneNumber: z.string().optional().nullable(),
    faxNumber: z.string().optional().nullable(),
    idProof1: z.string().optional().nullable(),
    idProof2: z.string().optional().nullable(),
    addressProof1: z.string().optional().nullable(),
    addressProof2: z.string().optional().nullable(),
    shopType: z.string().optional().nullable(),
    shopName: z.string().optional().nullable(),
    custId: z.string().optional().nullable(),
    creditLimit: z.number().positive('Credit limit must be positive'),
    intByCustomer: z.string().optional().nullable(),
    intByEmployee: z.string().optional().nullable(),
    clientId: z.number().int().positive().optional().nullable()
});

export type CreateAddressDto = z.infer<typeof CreateAddressDto>;
