import * as yup from 'yup';
import { isValidAccountNo } from '../utils/accountNoValidator';

export const getAccountOpenSchema = (t) => yup.object().shape({
  accountType: yup.string().required(t('val-acc-type-req')),
  customerId: yup.string().when('accountType', {
    is: 'NEW',
    then: () => yup.string().required(t('val-cust-id-req')),
    otherwise: () => yup.string().optional()
  }),
  lineNo: yup.string().required(t('val-line-no-req')),
  openDate: yup.string().when('accountType', {
    is: 'NEW',
    then: () => yup.string().required(t('val-open-date-req')),
    otherwise: () => yup.string().optional()
  }),
  accountNo: yup.string().required(t('val-acc-no-req'))
    .matches(/^\d+$/, t('val-only-numbers'))
    .test('account-no-range-check', t('msg-must-be-between-1-999'), function (value) {
      if (!value) return true;
      if (!isValidAccountNo(null, value)) {
        return this.createError({
          message: t('msg-must-be-between-1-999')
        });
      }
      return true;
    }),
  loanAmount: yup.number()
    .typeError(t('val-loan-amt-num'))
    .integer(t('val-loan-amt-whole'))
    .positive(t('val-loan-amt-pos'))
    .required(t('val-loan-amt-req')),
  interestAmount: yup.number()
    .typeError(t('val-int-amt-num'))
    .integer(t('val-int-amt-whole'))
    .min(0, t('val-int-amt-neg'))
    .required(t('val-int-amt-req'))
    .test('interest-less-than-loan', t('val-int-exceed-loan'), function (value) {
      const { loanAmount } = this.parent;
      return value <= loanAmount;
    }),
  processingAmount: yup.number()
    .typeError(t('val-proc-amt-num'))
    .integer(t('val-proc-amt-whole'))
    .min(0, t('val-proc-amt-neg'))
    .required(t('val-proc-amt-req'))
    .test('processing-less-than-interest', t('val-proc-exceed-interest'), function (value) {
      const { interestAmount } = this.parent;
      return value <= interestAmount;
    }),
  overDueDays: yup.number()
    .typeError(t('val-overdue-num'))
    .integer(t('val-overdue-whole'))
    .min(1, t('val-overdue-min'))
    .required(t('val-overdue-req')),
  noOfDue: yup.number()
    .typeError(t('val-no-due-num'))
    .integer(t('val-no-due-whole'))
    .min(1, t('val-no-due-min'))
    .max(999, t('val-no-due-max'))
    .required(t('val-no-due-req')),
  dueAmount: yup.number()
    .typeError(t('val-due-amt-num'))
    .integer(t('val-due-amt-whole'))
    .positive(t('val-due-amt-pos'))
    .required(t('val-due-amt-req')),
  previousCustomerAcNo: yup.string()
    .nullable()
    .transform((value, originalValue) => originalValue === '' ? null : value)
    .matches(/^\d+$/, { message: t('val-only-numbers'), excludeEmptyString: true })
    .max(20, t('val-max-len-20'))
    .optional(),
  collectionOrderNo: yup.string()
    .nullable()
    .transform((value, originalValue) => originalValue === '' ? null : value)
    .matches(/^\d+$/, { message: t('val-only-numbers'), excludeEmptyString: true })
    .max(20, t('val-max-len-20'))
    .optional(),
  loanType: yup.string().oneOf(['Daily', 'Weekly', 'Monthly']).optional(),
  weeklyDay: yup.string().nullable().optional()
});
