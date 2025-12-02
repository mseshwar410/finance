import * as yup from 'yup';

export const accountOpenSchema = yup.object().shape({
  accountType: yup.string().required('Account type is required'),
  customerId: yup.string().optional(),
  lineNo: yup.string().optional(),
  openDate: yup.string().optional(),
  accountNo: yup.string().optional(),
  loanAmount: yup.number()
    .typeError('Loan amount must be a number')
    .positive('Loan amount must be positive')
    .optional(),
  interestAmount: yup.number()
    .typeError('Interest amount must be a number')
    .min(0, 'Interest amount cannot be negative')
    .optional(),
  processingAmount: yup.number()
    .typeError('Processing amount must be a number')
    .min(0, 'Processing amount cannot be negative')
    .optional(),
  noOfDue: yup.number()
    .typeError('Number of due must be a number')
    .integer('Number of due must be a whole number')
    .min(0, 'Number of due cannot be negative')
    .optional(),
  dueAmount: yup.number()
    .typeError('Due amount must be a number')
    .min(0, 'Due amount cannot be negative')
    .optional(),
  previousCustomerAcNo: yup.string().optional(),
  collectionOrderNo: yup.string().optional(),
});
