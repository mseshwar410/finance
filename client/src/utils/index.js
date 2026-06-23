import dayjs from 'dayjs';

// Re-export other utilities
export * from './accountNoValidator';
export * from './api';
export * from './mapUtils';

/**
 * Common formatting helpers
 */
export const fmt = (v) => (v !== undefined && v !== null ? Number(v).toLocaleString('en-IN') : '0');

export const formatDate = (dateStr) => (dateStr ? dayjs(dateStr).format('DD/MM/YYYY') : '—');

/**
 * Common search query validation and normalization logic
 * 
 * @param {string} searchType - 'accountNo', 'customerId', or 'mobileNumber'
 * @param {string} query - The search query input
 * @param {string} orgCode - The user's client uniqueCode (e.g. 'RVE')
 * @param {string|number} lineNumber - Selected line number
 * @returns {object} - { isValid: boolean, query?: string, error?: string }
 */
export const validateAndFormatSearchQuery = (searchType, query, orgCode, lineNumber) => {
  const finalQuery = query ? query.trim() : '';
  if (!finalQuery) {
    if (searchType === 'accountNo') {
      return { isValid: false, error: 'Please enter Account No.' };
    }
    if (searchType === 'customerId') {
      return { isValid: false, error: 'Please enter Customer ID.' };
    }
    if (searchType === 'mobileNumber') {
      return { isValid: false, error: 'Please enter Mobile Number.' };
    }
    return { isValid: false, error: 'Please enter a search query.' };
  }

  if (searchType === 'accountNo') {
    if (!lineNumber) {
      return { isValid: false, error: 'Please select a line number.' };
    }
    if (!/^\d+$/.test(finalQuery)) {
      return { isValid: false, error: 'Account number must contain digits only.' };
    }
    const numVal = parseInt(finalQuery, 10);
    if (isNaN(numVal) || numVal < 1 || numVal > 999) {
      return { isValid: false, error: 'Account number must be between 1 and 999.' };
    }
    return { isValid: true, query: finalQuery };
  }

  if (searchType === 'customerId') {
    const regex = new RegExp(`^${orgCode}\\d{4}$`, 'i');
    if (/^\d+$/.test(finalQuery)) {
      const padded = finalQuery.padStart(4, '0');
      return { isValid: true, query: `${orgCode}${padded}` };
    }
    if (!regex.test(finalQuery)) {
      return { isValid: false, error: `Customer ID must be in format ${orgCode}0001 or numeric (e.g. 1).` };
    }
    return { isValid: true, query: finalQuery.toUpperCase() };
  }

  if (searchType === 'mobileNumber') {
    if (!/^\d{10}$/.test(finalQuery)) {
      return { isValid: false, error: 'Mobile number must be exactly 10 digits.' };
    }
    return { isValid: true, query: finalQuery };
  }

  return { isValid: true, query: finalQuery };
};

/**
 * Helper to normalize strings containing numeric digits for natural sorting
 */
export const naturalSortValue = (val) => {
  if (val === undefined || val === null) return '';
  return String(val).replace(/(\d+)/g, (m) => m.padStart(15, '0'));
};
