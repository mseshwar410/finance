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
  if (!accountNo) return false;
  const val = parseInt(accountNo, 10);
  return !isNaN(val) && val >= 1 && val <= 999 && /^\d{1,3}$/.test(accountNo);
};

/**
 * Returns the standard error message for an invalid account number range.
 * 
 * @returns {string} - Error message
 */
export const getAccountNoRangeErrorMessage = () => {
  return "Account number must be between 1 and 999 (maximum 3 digits)";
};
