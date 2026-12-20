import { fetchAccountsByLine, fetchCollectionsByDate } from '../../../services/api/apiClient';
import { getLocalDateString } from '../../../shared/utils/dateUtils';

export const extractArray = (res) => {
  if (Array.isArray(res)) return res;
  if (Array.isArray(res?.data)) return res.data;
  if (Array.isArray(res?.data?.data)) return res.data.data;
  return [];
};

export const getCleanDate = (val) => {
  if (!val) return null;
  const str = String(val).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str;
  if (/^\d{4}-\d{2}-\d{2}T00:00:00(?:\.0+)?Z?$/i.test(str)) return str.slice(0, 10);
  const ddmmyyyy = str.match(/^(\d{2})[-/](\d{2})[-/](\d{4})$/);
  if (ddmmyyyy) return `${ddmmyyyy[3]}-${ddmmyyyy[2]}-${ddmmyyyy[1]}`;
  const parsed = new Date(str);
  if (!isNaN(parsed.getTime())) return getLocalDateString(parsed);
  return str.split('T')[0];
};

export const mapLineAccountsToCustomers = (accountsRes, collectionsRes, lineNumber, selectedDate) => {
  const accounts = extractArray(accountsRes);
  const collections = extractArray(collectionsRes);
  const todayStr = getLocalDateString();
  const targetDate = selectedDate || todayStr;
  const getCleanKey = (val) => String(val !== undefined && val !== null ? val : '').trim().toLowerCase();

  // Index collections strictly by loanAccountId; fall back to accountNo only if loanAccountId is absent.
  const paidByLoanAccountId = new Map();
  const paidByAccountNoOnly = new Map();

  collections.forEach((col) => {
    if (!col) return;
    const loanAccId = col.loanAccountId || col.loanAccount?.id || col.accountId;
    if (loanAccId !== undefined && loanAccId !== null && String(loanAccId).trim() !== '') {
      paidByLoanAccountId.set(String(loanAccId).trim(), col);
    } else {
      const accNo = col.accountNo || col.account_no || col.loanAccount?.accountNo || col.account?.accountNo;
      if (accNo !== undefined && accNo !== null && String(accNo).trim() !== '') {
        paidByAccountNoOnly.set(getCleanKey(accNo), col);
      }
    }
  });

  // Index active/newer renewals by customerCode + '_' + previousCustomerAcNo (and accountNo only when customerCode is missing).
  const renewalsByPrevAcc = new Map();
  accounts.forEach((acc) => {
    if (!acc) return;
    const accStatus = String(acc.status || '').toUpperCase();
    if (accStatus === 'CLOSED') return;
    const prevAcNo = String(acc.previousCustomerAcNo || '').trim().toLowerCase();
    const custCode = String(acc.customer?.customerCode || acc.customerCode || '').trim().toLowerCase();
    if (prevAcNo) {
      if (custCode) {
        renewalsByPrevAcc.set(`${custCode}_${prevAcNo}`, acc);
      } else if (!renewalsByPrevAcc.has(prevAcNo)) {
        renewalsByPrevAcc.set(prevAcNo, acc);
      }
    }
  });

  return accounts
    .filter((acc) => acc && (acc.id !== undefined || acc.accountNo !== undefined))
    .map((acc) => {
      const accIdKey = acc.id !== undefined && acc.id !== null ? String(acc.id).trim() : '';
      const accNoKey = getCleanKey(acc.accountNo);
      const paid = (accIdKey ? paidByLoanAccountId.get(accIdKey) : null) || (accNoKey ? paidByAccountNoOnly.get(accNoKey) : null);

      const loanAmount = acc.totalAmount !== undefined
        ? Number(acc.totalAmount)
        : ((Number(acc.loanAmount) || 0) + (Number(acc.interestAmount || acc.interest) || 0));

      let collectedAmount = 0;
      let cashAmount = 0;
      let upiAmount = 0;
      let status = 'PENDING';
      let paymentMode;

      if (paid) {
        const rawAmt = paid.collectedAmount !== undefined ? paid.collectedAmount : (paid.collectionAmount || paid.amount || 0);
        collectedAmount = Number(rawAmt) || 0;
        status = collectedAmount > 0 ? 'PAID' : 'NOT_PAID';
        paymentMode = paid.paymentMode || 'CASH';
        const rawCash = Number(paid.cashAmount || 0);
        const rawUpi = Number(paid.upiAmount || 0);
        if (rawCash > 0 || rawUpi > 0) {
          cashAmount = rawCash;
          upiAmount = rawUpi;
        } else if (collectedAmount > 0) {
          if (String(paymentMode).toUpperCase() === 'UPI') {
            upiAmount = collectedAmount;
          } else {
            cashAmount = collectedAmount;
          }
        }
      }

      const dueAmount = Number(acc.dueAmount || acc.installmentAmount || acc.due || 0);
      const paidAmount = Number(acc.paidAmount !== undefined ? acc.paidAmount : (acc.totalPaid || acc.paid || 0));
      const balanceAmount = acc.balanceAmount !== undefined ? Number(acc.balanceAmount) : Math.max(0, loanAmount - paidAmount);
      const openDate = acc.openDate || acc.open_date || acc.startDate || acc.loanDate || acc.createdAt || acc.customer?.openDate || acc.customer?.createdAt || todayStr;
      const calculatedTotalDues = (dueAmount > 0 && loanAmount > 0) ? Math.round(loanAmount / dueAmount) : Number(acc.noOfDue || 10);
      const calculatedPaidDues = (dueAmount > 0 && paidAmount > 0) ? Math.floor(paidAmount / dueAmount) : (status === 'PAID' ? 1 : 0);

      const isClosed = (acc.status || '').toUpperCase() === 'CLOSED';
      const closedDate = acc.closedDate || null;
      const cleanClosedDate = getCleanDate(closedDate);
      const cleanOpenDate = getCleanDate(openDate);

      const custCode = String(acc.customer?.customerCode || acc.customerCode || '').trim();
      const myAccNo = String(acc.accountNo || '').trim();

      const histFrom = (Array.isArray(acc.renewedFromHistory) && acc.renewedFromHistory.length > 0)
        ? acc.renewedFromHistory[0]
        : null;
      const prevLoanAcc = histFrom?.previousLoanAccount;
      const previousCustomerAcNo = acc.previousCustomerAcNo || (prevLoanAcc?.accountNo ? String(prevLoanAcc.accountNo) : null);
      const prevClosedDate = getCleanDate(prevLoanAcc?.closedDate);

      const isSameDayTransition = Boolean(
        prevClosedDate && cleanOpenDate && prevClosedDate === cleanOpenDate
      );
      const isTransitioningToday = Boolean(
        !isClosed && isSameDayTransition && (cleanOpenDate === targetDate || cleanOpenDate === todayStr)
      );
      const isNewlyOpenedToday = Boolean(
        !isClosed && !isSameDayTransition && !previousCustomerAcNo && (cleanOpenDate === targetDate || cleanOpenDate === todayStr)
      );

      let isRenewed = Boolean(previousCustomerAcNo || histFrom);
      let isRenewedOut = String(acc.status || '').toUpperCase() === 'RENEWED';
      let renewedToAccountNo = null;
      let isClosedRenewedSameDay = false;

      if (isClosed && Array.isArray(acc.renewedToHistory) && acc.renewedToHistory.length > 0) {
        const histTo = acc.renewedToHistory[0];
        const newAcc = histTo.newLoanAccount;
        isRenewed = true;
        isRenewedOut = true;
        renewedToAccountNo = newAcc?.accountNo ? String(newAcc.accountNo) : null;
        const histDate = getCleanDate(histTo.renewalDate || newAcc?.openDate);
        if (cleanClosedDate && histDate && cleanClosedDate === histDate) {
          isClosedRenewedSameDay = true;
        }
      }

      if (isClosed && myAccNo) {
        const custKey = custCode.toLowerCase();
        const accKey = myAccNo.toLowerCase();
        const renewalAcc = custKey
          ? renewalsByPrevAcc.get(`${custKey}_${accKey}`)
          : renewalsByPrevAcc.get(accKey);
        if (renewalAcc) {
          const cleanRenewalOpenDate = getCleanDate(renewalAcc.openDate);
          if (!cleanClosedDate || !cleanRenewalOpenDate || cleanRenewalOpenDate >= cleanClosedDate) {
            isRenewed = true;
            isRenewedOut = true;
            if (!renewedToAccountNo) {
              renewedToAccountNo = String(renewalAcc.accountNo || renewalAcc.enteredAccountNo || myAccNo);
            }
            if (cleanClosedDate && cleanRenewalOpenDate && cleanClosedDate === cleanRenewalOpenDate) {
              isClosedRenewedSameDay = true;
            }
          }
        }
      }

      return {
        id: acc.id,
        name: acc.customer?.name || acc.customerName || acc.name || 'Unknown',
        accountNo: acc.accountNo || '',
        area: acc.customer?.area || acc.area || '',
        areaName: acc.customer?.address || acc.areaName || acc.address || '—',
        lineId: acc.lineNumber || lineNumber,
        loanAmount,
        rawLoanAmount: Number(acc.loanAmount || 0),
        interestAmount: Number(acc.interestAmount || acc.interest || 0),
        processingAmount: Number(acc.processingAmount || 0),
        overDueDays: Number(acc.overDueDays !== undefined ? acc.overDueDays : 100),
        loanType: acc.loanType || 'Daily',
        weeklyDay: acc.weeklyDay || null,
        dueAmount,
        collectedAmount,
        cashAmount,
        upiAmount,
        status,
        accountStatus: acc.status || 'ACTIVE',
        isClosed,
        closedDate,
        cleanClosedDate,
        cleanOpenDate,
        isRenewed,
        isRenewedOut,
        isRenewedSameDay: isClosedRenewedSameDay,
        isClosedRenewedSameDay,
        isSameDayTransition,
        isTransitioningToday,
        isNewlyOpenedToday,
        isNewlyOpened: isNewlyOpenedToday || isTransitioningToday,
        renewedToAccountNo,
        previousCustomerAcNo,
        phone: acc.customer?.mobileNumber || acc.customer?.phone || acc.phone || acc.mobileNumber || '',
        paymentMode,
        customerCode: acc.customer?.customerCode || acc.customerCode || null,
        openDate,
        paidAmount,
        balanceAmount,
        noOfDue: calculatedTotalDues,
        noOfDays: acc.noOfDays !== undefined ? acc.noOfDays : undefined,
        paidDuesCount: calculatedPaidDues,
        collectionOrder: acc.collectionOrder !== undefined && acc.collectionOrder !== null ? Number(acc.collectionOrder) : Number.MAX_SAFE_INTEGER,
        weeklyCollections: acc.collections || acc.weeklyCollections || [],
        collections: acc.collections || acc.weeklyCollections || [],
      };
    })
    .sort((a, b) => {
      const orderDiff = (a.collectionOrder ?? Number.MAX_SAFE_INTEGER) - (b.collectionOrder ?? Number.MAX_SAFE_INTEGER);
      if (orderDiff !== 0) return orderDiff;
      return String(a.accountNo || '').localeCompare(String(b.accountNo || ''), undefined, { numeric: true, sensitivity: 'base' });
    });
};

export const fetchAndMapLineCustomers = async (lineNumber, selectedDate, options = {}) => {
  const targetDate = selectedDate || getLocalDateString();
  const [accountsRes, collectionsRes] = await Promise.all([
    fetchAccountsByLine(lineNumber, null, options),
    fetchCollectionsByDate(targetDate, lineNumber, options),
  ]);
  return mapLineAccountsToCustomers(accountsRes, collectionsRes, lineNumber, targetDate);
};
