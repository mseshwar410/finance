import * as yup from 'yup';

export const addressSchema = yup.object().shape({
  // Personal Information
  title: yup.string(),
  name: yup
    .string()
    .required('First name is required')
    .min(2, 'Must be at least 2 characters'),
  surname: yup.string().nullable().optional(),
  fatherTitle: yup.string(),
  fatherName: yup.string().nullable().optional(),
  dob: yup
    .date()
    .nullable()
    .optional()
    .transform((curr, orig) => (orig === '' || orig === null) ? null : curr),
  aadhaar: yup
    .string()
    .nullable()
    .optional()
    .transform((value) => (value === '' ? null : value))
    .test('len', 'Enter valid 12-digit Aadhaar number', (val) => !val || /^\d{12}$/.test(val)),

  // Address Details
  address: yup.string().required('Address is required'),
  area: yup.string().required('Area is required'),
  pincode: yup
    .string()
    .required('PIN code is required')
    .matches(/^\d{6}$/, 'Enter valid 6-digit PIN code'),

  // Contact Information
  mobileNumber: yup
    .string()
    .required('Mobile number is required')
    .matches(/^[6-9]\d{9}$/, 'Enter valid 10-digit mobile number'),

  // Verification Documents
  idProof1: yup.string(),
  idProof2: yup.string(),
  addressProof1: yup.string(),
  addressProof2: yup.string(),

  // Business Information
  shopType: yup.string(),
  shopName: yup.string(),
  creditLimit: yup
    .number()
    .typeError('Credit limit must be a number')
    .required('Credit limit is required')
    .positive('Must be a positive number'),
  guarantorCode: yup.string().nullable().optional()
});

export default addressSchema;
