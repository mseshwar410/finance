/**
 * Validates if the given account number is fully qualified and matches the allowed range
 * for the selected line number.
 * 
 * Suffix must be exactly 3 digits and between 001 and 999.
 * 
 * @param {string|number} lineNo - Selected line number
 * @param {string} accountNo - Entered account number
 * @returns {boolean} - True if valid
 */
export const isValidAccountNo = (lineNo, accountNo) => {
  if (!lineNo || !accountNo) return false;
  const prefix = String(lineNo);
  if (!accountNo.startsWith(prefix) || accountNo.length !== prefix.length + 3) {
    return false;
  }
  const suffix = accountNo.substring(prefix.length);
  const suffixVal = parseInt(suffix, 10);
  return !isNaN(suffixVal) && suffixVal >= 1 && suffixVal <= 999;
};

/**
 * Returns the standard error message for an invalid account number range.
 * 
 * @param {string|number} lineNo - Selected line number
 * @returns {string} - Error message
 */
export const getAccountNoRangeErrorMessage = (lineNo) => {
  const prefix = String(lineNo || '');
  return `For Line ${prefix}, allowed range is ${prefix}001 to ${prefix}999`;
};
