import * as yup from 'yup';

export const getExpenseMasterSchema = (t) => yup.object().shape({
  lineNumber: yup
    .number()
    .typeError(t('val-line-no-req'))
    .required(t('val-line-no-req')),
  expenseName: yup
    .string()
    .required(t('val-expense-name-req'))
    .min(1, t('val-expense-name-empty'))
    .max(150, t('val-expense-name-too-long')),
  status: yup
    .string()
    .oneOf(['ACTIVE', 'INACTIVE'], t('val-invalid-status'))
    .default('ACTIVE')
});
