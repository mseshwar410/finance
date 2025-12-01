import * as yup from 'yup';

export const addressSchema = yup.object().shape({
  // Personal Information
  title: yup.string(),
  middleName: yup
    .string()
    .required('Middle name is required')
    .min(2, 'Must be at least 2 characters'),
  surname: yup
    .string()
    .required('Surname is required')
    .min(2, 'Must be at least 2 characters'),
  fatherTitle: yup.string(),
  dob: yup.date(),
  aadhaar: yup
    .string()
    .matches(/^\d{12}$/, 'Enter valid 12-digit Aadhaar number')
    .nullable(),

  // Address Details
  address: yup.string(),
  area: yup.string(),
  district: yup.string(),
  state: yup.string(),
  city: yup.string(),
  taluk: yup.string(),
  pincode: yup
    .string()
    .matches(/^\d{6}$/, 'Enter valid 6-digit PIN code')
    .nullable(),

  // Contact Information
  mobileNumber: yup
    .string()
    .required('Mobile number is required')
    .matches(/^[6-9]\d{9}$/, 'Enter valid 10-digit mobile number'),
  phoneNumber: yup.string(),
  faxNumber: yup.string(),

  // Verification Documents
  idProof1: yup.string(),
  idProof2: yup.string(),
  addressProof1: yup.string(),
  addressProof2: yup.string(),

  // Business Information
  shopType: yup.string(),
  shopName: yup.string(),
  custId: yup.string(),
  creditLimit: yup
    .number()
    .positive('Must be a positive number')
    .nullable()
    .transform((value, originalValue) => {
      return originalValue === '' ? null : value;
    }),
  intByCustomer: yup.string(),
  intByEmployee: yup.string()
});

export default addressSchema;
