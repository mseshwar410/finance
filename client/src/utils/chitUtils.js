/**
 * Short formats currency amounts (e.g. 1000000 -> 10L, 500000 -> 5L, 50000 -> 50K)
 * @param {number|string} amt
 * @returns {string}
 */
export function formatAmountShort(amt) {
  if (!amt || isNaN(amt)) return '';
  const num = Number(amt);
  if (num >= 10000000) {
    const cr = num / 10000000;
    return `${Number.isInteger(cr) ? cr : cr.toFixed(1)}Cr`;
  }
  if (num >= 100000) {
    const lakhs = num / 100000;
    return `${Number.isInteger(lakhs) ? lakhs : lakhs.toFixed(1)}L`;
  }
  if (num >= 1000) {
    const k = num / 1000;
    return `${Number.isInteger(k) ? k : k.toFixed(1)}K`;
  }
  return `${num}`;
}

/**
 * Calculates Chit Voucher financial metrics (Kaseer Amt, Net Amt, RI/Month %)
 * @param {Object} params
 * @param {Object} params.chitDetails
 * @param {string|number} params.dueAmountRaw
 * @param {number|string} params.dueNo
 * @returns {Object} Calculated metrics
 */
export function calculateChitVoucherMetrics({ chitDetails, dueAmountRaw, dueNo }) {
  const dueAmountInput = Number(dueAmountRaw || 0);
  const dueNoNum = Number(dueNo || 0);
  const hasDueAmount = dueAmountRaw !== '' && dueAmountRaw !== null && dueAmountRaw !== undefined && dueAmountInput > 0;

  const totalAmt = chitDetails?.totalAmt || 0;
  const totalDue = chitDetails?.totalDue || 0;
  const commissionAmt = chitDetails?.commissionAmount || 0;
  const netAmt = hasDueAmount ? (dueAmountInput * totalDue) - commissionAmt : 0;

  // Kaseer Amt = Total Amt - Net Amt (only calculated when Due Amount is filled)
  const kaseerAmt = hasDueAmount ? totalAmt - netAmt : 0;

  const _dueXtotal = dueAmountInput * totalDue;
  const _riDenomInner = _dueXtotal - commissionAmt;
  const _riDivisor = totalDue - dueNoNum;
  const riPercent =
    hasDueAmount && dueAmountInput > 0 && totalDue > 0 && _riDenomInner !== 0 && _riDivisor !== 0
      ? Math.round(((totalAmt - _dueXtotal) / _riDenomInner / _riDivisor) * 100 * 100) / 100
      : 0;

  return {
    hasDueAmount,
    totalAmt,
    totalDue,
    commissionAmt,
    netAmt,
    kaseerAmt,
    riPercent
  };
}
