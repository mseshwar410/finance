import * as Yup from 'yup';

export const getChitVoucherSchema = (t) => Yup.object().shape({
  lineNo: Yup.string().required(t('val-line-no-req')),
  chitName: Yup.string().required(t('val-chit-name-req')),
  dueNo: Yup.number()
    .transform((v, o) => (o === '' ? undefined : v))
    .optional(),
  paidDate: Yup.string().required(t('val-open-date-req') || 'Paid Date is required'),
  dueAmount: Yup.number()
    .transform((v, o) => (o === '' ? undefined : v))
    .required(t('val-due-amt-req'))
    .min(0)
    .test(
      'max-10-digits',
      t('val-due-amt-digits'),
      (value) => !value || String(value).replace('.', '').length <= 10
    )
    .test(
      'max-due-amount',
      t('val-due-amt-exceed'),
      function (value) {
        const { totalAmt, totalDue } = this.options.context || {};
        if (value && totalAmt && totalDue) {
          const maxAllowed = Math.round(totalAmt / totalDue);
          if (maxAllowed > 0 && value > maxAllowed) {
            return this.createError({
              message: `${t('val-due-amt-exceed')} (₹${maxAllowed.toLocaleString('en-IN')})`
            });
          }
        }
        return true;
      }
    ),
  picked: Yup.boolean().optional(),
  narration: Yup.string()
    .max(1000, t('val-narration-limit'))
    .optional()
});
