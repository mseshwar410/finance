import * as yup from 'yup';

export const accountOpenSchema = yup.object().shape({
  accountType: yup.string().required('Account type is required'),
  customerId: yup.string().when('accountType', {
    is: 'NEW',
    then: () => yup.string().required('Customer ID is required'),
    otherwise: () => yup.string().optional()
  }),
  lineNo: yup.string().when('accountType', {
    is: 'NEW',
    then: () => yup.string().required('Line number is required'),
    otherwise: () => yup.string().optional()
  }),
  openDate: yup.string().when('accountType', {
    is: 'NEW',
    then: () => yup.string().required('Open date is required'),
    otherwise: () => yup.string().optional()
  }),
  accountNo: yup.string().required('Account number is required')
    .when('accountType', {
      is: 'NEW',
      then: () => yup.string().matches(/^\d+$/, 'Only numbers allowed').max(10, 'Must be at most 10 digits'),
      otherwise: () => yup.string().matches(/^\d+$/, 'Only numbers allowed').min(4, 'Must be at least 4 digits')
    }),
  loanAmount: yup.number()
    .typeError('Loan amount must be a number')
    .positive('Loan amount must be greater than 0')
    .required('Loan amount is required'),
  interestAmount: yup.number()
    .typeError('Interest amount must be a number')
    .min(0, 'Interest amount cannot be negative')
    .required('Interest amount is required')
    .test('interest-less-than-loan', 'Interest amount cannot exceed loan amount', function (value) {
      const { loanAmount } = this.parent;
      return value <= loanAmount;
    }),
  processingAmount: yup.number()
    .typeError('Processing amount must be a number')
    .min(0, 'Processing amount cannot be negative')
    .required('Processing amount is required')
    .test('processing-less-than-interest', 'Processing amount cannot exceed interest amount', function (value) {
      const { interestAmount } = this.parent;
      return value <= interestAmount;
    }),
  noOfDue: yup.number()
    .typeError('Number of due must be a number')
    .integer('Number of due must be a whole number')
    .min(1, 'Number of due must be at least 1')
    .max(999, 'Number of due cannot exceed 999')
    .required('Number of due is required'),
  dueAmount: yup.number()
    .typeError('Due amount must be a number')
    .positive('Due amount must be greater than 0')
    .required('Due amount is required'),
  previousCustomerAcNo: yup.string()
    .nullable()
    .transform((value, originalValue) => originalValue === '' ? null : value)
    .matches(/^\d+$/, { message: 'Only numbers allowed', excludeEmptyString: true })
    .max(20, 'Max length 20 characters')
    .optional(),
  collectionOrderNo: yup.string()
    .nullable()
    .transform((value, originalValue) => originalValue === '' ? null : value)
    .matches(/^\d+$/, { message: 'Only numbers allowed', excludeEmptyString: true })
    .max(20, 'Max length 20 characters')
    .optional()
});
