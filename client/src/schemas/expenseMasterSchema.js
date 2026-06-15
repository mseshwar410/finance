import * as yup from 'yup';

export const expenseMasterSchema = yup.object().shape({
  lineNumber: yup
    .number()
    .typeError('Line number is required')
    .required('Line number is required'),
  expenseName: yup
    .string()
    .required('Expense name is required')
    .min(1, 'Expense name must not be empty')
    .max(150, 'Expense name is too long'),
  status: yup
    .string()
    .oneOf(['ACTIVE', 'INACTIVE'], 'Invalid status')
    .default('ACTIVE')
});

export default expenseMasterSchema;
