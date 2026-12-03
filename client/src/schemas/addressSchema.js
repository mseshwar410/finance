import * as yup from 'yup';

export const getAddressSchema = (t) => yup.object().shape({
  // Personal Information
  title: yup.string(),
  name: yup
    .string()
    .required(t('val-first-name-req'))
    .min(2, t('val-first-name-char')),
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
    .test('len', t('val-valid-aadhaar'), (val) => !val || /^\d{12}$/.test(val)),

  // Address Details
  address: yup.string().required(t('val-address-req') || t('address-required') || 'Address is required'),
  area: yup.string().required(t('val-area-req') || t('area-required') || 'Area is required'),
  pincode: yup
    .string()
    .nullable()
    .optional()
    .transform((value) => (value === '' ? null : value))
    .test('len', t('val-pin-len'), (val) => !val || /^\d{6}$/.test(val)),

  // Contact Information
  mobileNumber: yup
    .string()
    .required(t('val-mobile-req'))
    .matches(/^[6-9]\d{9}$/, t('val-mobile-len')),
  mobileNumber2: yup
    .string()
    .nullable()
    .optional()
    .transform((value) => (value === '' ? null : value))
    .test('len', t('val-mobile-len'), (val) => !val || /^[6-9]\d{9}$/.test(val)),
  mobileNumber3: yup
    .string()
    .nullable()
    .optional()
    .transform((value) => (value === '' ? null : value))
    .test('len', t('val-mobile-len'), (val) => !val || /^[6-9]\d{9}$/.test(val)),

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
    .typeError(t('val-credit-limit-req'))
    .required(t('val-credit-limit-req'))
    .positive(t('val-credit-limit-pos')),
  guarantorCode: yup.string().nullable().optional()
});
