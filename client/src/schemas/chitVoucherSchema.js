import * as Yup from 'yup';

export const chitVoucherSchema = Yup.object().shape({
  lineNo: Yup.string().required('Line No is required'),
  chitName: Yup.string().required('Chit Name is required'),
  dueNo: Yup.number()
    .transform((v, o) => (o === '' ? undefined : v))
    .optional(),
  paidDate: Yup.string().required('Paid Date is required'),
  dueAmount: Yup.number()
    .transform((v, o) => (o === '' ? undefined : v))
    .required('Due Amount is required')
    .min(0)
    .test(
      'max-10-digits',
      'Due Amount cannot exceed 10 digits',
      (value) => !value || String(value).replace('.', '').length <= 10
    )
    .test(
      'max-due-amount',
      'Due Amount cannot exceed Total Amt / Total Due',
      function (value) {
        const { totalAmt, totalDue } = this.options.context || {};
        if (value && totalAmt && totalDue) {
          const maxAllowed = Math.round(totalAmt / totalDue);
          if (maxAllowed > 0 && value > maxAllowed) {
            return this.createError({
              message: `Max Due Amount is ₹${maxAllowed.toLocaleString('en-IN')} `
            });
          }
        }
        return true;
      }
    ),
  picked: Yup.boolean().optional(),
  narration: Yup.string()
    .max(1000, 'Narration cannot exceed 1000 characters')
    .optional()
});

export default chitVoucherSchema;
