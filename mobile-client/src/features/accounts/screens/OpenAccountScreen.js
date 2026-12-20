import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { Calendar, CheckCircle2, Lock, Search, UserCheck } from 'lucide-react-native';
import tw from 'twrnc';
import { useNavigation, useRoute } from '@react-navigation/native';
import { checkAccountAvailabilityRequest, createLoanAccountRequest, fetchCustomerDetailsRequest, fetchLinesRequest, formatApiErrorMessage, getNextAccountNumberRequest, invalidateApiCache, searchAccountRequest, updateCustomerCreditLimitRequest } from '../../../services/api/apiClient';
import DatePickerModal from '../../../shared/components/DatePickerModal';
import { formatDateFull, getLocalDateString } from '../../../shared/utils/dateUtils';
import { getCleanDate } from '../../lines/utils/lineDataUtils';
import useAppStore from '../../../store/useAppStore';
import useTranslation from '../../../locales';

const WEEKLY_DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const isValidAccountNo = (accountNo) => {
  if (!accountNo) return false;
  const val = parseInt(accountNo, 10);
  return !isNaN(val) && val >= 1 && val <= 999 && /^\d{1,3}$/.test(accountNo);
};

const isWholeInteger = (valStr) => /^\d+$/.test(String(valStr || '').trim());

const parseSlashDateToIso = (slashStr) => {
  const match = String(slashStr || '').trim().match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!match) return null;
  const [, dd, mm, yyyy] = match;
  const day = parseInt(dd, 10);
  const month = parseInt(mm, 10);
  const year = parseInt(yyyy, 10);
  const d = new Date(year, month - 1, day);
  if (d.getFullYear() !== year || d.getMonth() !== month - 1 || d.getDate() !== day) {
    return null;
  }
  return `${yyyy}-${mm}-${dd}`;
};

export default function OpenAccountScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const { t } = useTranslation();
  const isDark = useAppStore((state) => state.theme) === 'dark';

  const isDirectRenewal = route.params?.accountType === 'RENEWAL';
  const [accountType, setAccountType] = useState(() => (route.params?.accountType === 'RENEWAL' ? 'RENEWAL' : 'NEW'));
  const [customerCode, setCustomerCode] = useState('');
  const [customerDetails, setCustomerDetails] = useState(null);
  const [checkingCustomer, setCheckingCustomer] = useState(false);

  const [lines, setLines] = useState([]);
  const [loadingLines, setLoadingLines] = useState(true);
  const [selectedLineNumber, setSelectedLineNumber] = useState(null);

  const [enteredAccountNo, setEnteredAccountNo] = useState('');
  const [checkingAccountNo, setCheckingAccountNo] = useState(false);
  const [accountNoStatus, setAccountNoStatus] = useState(null);
  const [accountNoVerified, setAccountNoVerified] = useState(false);

  const [openDate, setOpenDate] = useState(() => formatDateFull(getLocalDateString()));
  const [datePickerVisible, setDatePickerVisible] = useState(false);
  const [loanAmount, setLoanAmount] = useState('');
  const [interestAmount, setInterestAmount] = useState('');
  const [processingAmount, setProcessingAmount] = useState('0');
  const [overDueDays, setOverDueDays] = useState('100');
  const [noOfDue, setNoOfDue] = useState('100');
  const [dueAmount, setDueAmount] = useState('');
  const [loanType, setLoanType] = useState('Daily');
  const [weeklyDay, setWeeklyDay] = useState('Monday');
  const [previousCustomerAcNo, setPreviousCustomerAcNo] = useState('');
  const [checkingPrevAcc, setCheckingPrevAcc] = useState(false);
  const [collectionOrderNo, setCollectionOrderNo] = useState('');
  const [creditLimitInput, setCreditLimitInput] = useState('');
  const [savingCreditLimit, setSavingCreditLimit] = useState(false);
  const [creditLimitSavedMsg, setCreditLimitSavedMsg] = useState('');
  const [closedAccountDate, setClosedAccountDate] = useState(() => {
    const raw = route.params?.renewalAccount?.closedDate;
    return raw ? getCleanDate(raw) : null;
  });
  const [isAccountLocked, setIsAccountLocked] = useState(() => route.params?.accountType === 'RENEWAL');
  const [accountConflict, setAccountConflict] = useState(null);
  const [assigningNextAcc, setAssigningNextAcc] = useState(false);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const lastLoanAmountForCalcRef = useRef(null);
  const skipNextLineDefaultsRef = useRef(false);

  const validateRenewalAccountAvailability = async (accNo, lineNo) => {
    if (!accNo || !lineNo) return true;
    try {
      const raw = await checkAccountAvailabilityRequest(String(accNo).trim(), Number(lineNo), { skipCache: true });
      const res = raw?.data || raw;
      const available = res?.available !== false;
      if (!available) {
        const msg = res?.message || `Account #${accNo} is actively assigned to another customer.`;
        setAccountConflict(msg);
        setAccountNoVerified(false);
        setIsAccountLocked(false);
        setAccountNoStatus({ ok: false, message: msg });
        return false;
      }
      setAccountConflict(null);
      setAccountNoVerified(true);
      setAccountNoStatus({ ok: true, message: 'Account verified for renewal.' });
      return true;
    } catch (_) {
      return true;
    }
  };

  const handleAssignFallbackAccountNo = async () => {
    if (!selectedLineNumber) return;
    try {
      setAssigningNextAcc(true);
      const res = await getNextAccountNumberRequest(selectedLineNumber, { skipCache: true });
      const nextNo = res?.nextAccountNo || res?.data?.nextAccountNo;
      if (!nextNo) {
        Alert.alert('Unavailable', 'Could not determine the next available account number. Please enter one manually.');
        setIsAccountLocked(false);
        return;
      }
      const nextStr = String(nextNo);
      setEnteredAccountNo(nextStr);
      clearFieldError('enteredAccountNo');
      const ok = await validateRenewalAccountAvailability(nextStr, selectedLineNumber);
      if (ok) {
        setAccountNoStatus({ ok: true, message: `Assigned available account #${nextStr}` });
      }
    } catch (err) {
      Alert.alert('Error', formatApiErrorMessage(err));
      setIsAccountLocked(false);
    } finally {
      setAssigningNextAcc(false);
    }
  };

  useEffect(() => {
    const passedType = route.params?.accountType;
    const passedCode = route.params?.customerCode;
    const passedDetails = route.params?.customerDetails;
    const passedLineNo = route.params?.lineNumber;
    const passedAccNo = route.params?.accountNo;
    const passedRenewal = route.params?.renewalAccount;

    if (passedType === 'RENEWAL') {
      skipNextLineDefaultsRef.current = true;
      setAccountType('RENEWAL');
      setIsAccountLocked(true);
      setAccountConflict(null);
      if (passedCode) setCustomerCode(String(passedCode));
      if (passedDetails) {
        setCustomerDetails(passedDetails);
        const cl = passedDetails.creditLimit;
        setCreditLimitInput(cl !== undefined && cl !== null ? String(cl) : '');
      }
      if (passedLineNo) setSelectedLineNumber(Number(passedLineNo));
      if (passedAccNo) {
        setEnteredAccountNo(String(passedAccNo));
        setPreviousCustomerAcNo(String(passedAccNo));
        setAccountNoVerified(true);
        setAccountNoStatus({ ok: true, message: 'Closed account loaded for renewal.' });
      }
      if (passedRenewal) {
        if (passedRenewal.closedDate) {
          setClosedAccountDate(getCleanDate(passedRenewal.closedDate));
        }
        const initLoan = passedRenewal.loanAmount !== undefined && passedRenewal.loanAmount !== null ? String(passedRenewal.loanAmount) : '';
        lastLoanAmountForCalcRef.current = initLoan;
        setLoanAmount(initLoan);
        setInterestAmount(passedRenewal.interestAmount !== undefined && passedRenewal.interestAmount !== null ? String(passedRenewal.interestAmount) : '0');
        setProcessingAmount(passedRenewal.processingAmount !== undefined && passedRenewal.processingAmount !== null ? String(passedRenewal.processingAmount) : '0');
        setOverDueDays(passedRenewal.overDueDays !== undefined && passedRenewal.overDueDays !== null ? String(passedRenewal.overDueDays) : '100');
        setNoOfDue(passedRenewal.noOfDue !== undefined && passedRenewal.noOfDue !== null ? String(passedRenewal.noOfDue) : '100');
        const rawLt = String(passedRenewal.loanType || '').trim().toLowerCase();
        setLoanType(rawLt === 'weekly' ? 'Weekly' : rawLt === 'monthly' ? 'Monthly' : 'Daily');
        setWeeklyDay(passedRenewal.weeklyDay || 'Monday');
      }

      if (passedAccNo && passedLineNo) {
        validateRenewalAccountAvailability(passedAccNo, passedLineNo);
      }

      // Fetch full authoritative closed account & customer credit limit in background
      if (passedAccNo && passedLineNo) {
        searchAccountRequest(String(passedAccNo), Number(passedLineNo))
          .then((raw) => {
            const res = raw?.data || raw;
            if (!res) return;
            if (res.closedDate) {
              setClosedAccountDate(getCleanDate(res.closedDate));
            }
            if (res.customerCode) setCustomerCode(String(res.customerCode));
            setCustomerDetails((prev) => ({
              customerCode: res.customerCode || prev?.customerCode || passedCode || '',
              name: res.customerName || prev?.name || '',
              phone: res.phone || prev?.phone || '',
              address: res.address || prev?.address || '',
              creditLimit: res.creditLimit ?? prev?.creditLimit ?? null,
            }));
            if (res.creditLimit !== undefined && res.creditLimit !== null) {
              setCreditLimitInput(String(res.creditLimit));
            }
            if (res.loanAmount !== undefined) {
              const lAmt = String(res.loanAmount || '');
              lastLoanAmountForCalcRef.current = lAmt;
              setLoanAmount(lAmt);
            }
            if (res.interestAmount !== undefined) setInterestAmount(String(res.interestAmount ?? '0'));
            if (res.processingAmount !== undefined) setProcessingAmount(String(res.processingAmount ?? '0'));
            if (res.overDueDays !== undefined) setOverDueDays(String(res.overDueDays ?? '100'));
            if (res.noOfDue !== undefined) setNoOfDue(String(res.noOfDue ?? '100'));
            if (res.loanType) {
              const rawLt = String(res.loanType).trim().toLowerCase();
              setLoanType(rawLt === 'weekly' ? 'Weekly' : rawLt === 'monthly' ? 'Monthly' : 'Daily');
            }
            if (res.weeklyDay) setWeeklyDay(res.weeklyDay);
          })
          .catch(() => { });
      } else if (passedCode) {
        fetchCustomerDetailsRequest(String(passedCode))
          .then((raw) => {
            const data = raw?.data || raw;
            if (data && data.name) {
              setCustomerDetails(data);
              setCreditLimitInput(data.creditLimit !== undefined && data.creditLimit !== null ? String(data.creditLimit) : '');
            }
          })
          .catch(() => { });
      }
      return;
    }

    if (passedCode) {
      setAccountType('NEW');
      setCustomerCode(String(passedCode));
      if (passedDetails) {
        setCustomerDetails(passedDetails);
        const cl = passedDetails.creditLimit;
        setCreditLimitInput(cl !== undefined && cl !== null ? String(cl) : '');
      }
    }
  }, [route.params?.accountType, route.params?.customerCode, route.params?.customerDetails, route.params?.lineNumber, route.params?.accountNo, route.params?.renewalAccount]);

  useEffect(() => {
    let active = true;
    const loadLines = async () => {
      try {
        setLoadingLines(true);
        const res = await fetchLinesRequest();
        const list = res?.data || res || [];
        if (active && Array.isArray(list)) {
          // Mirror LineSelect onlyActive={true} from web Open.jsx
          const activeLines = list.filter((l) => !l.status || l.status === 'ACTIVE');
          setLines(activeLines);
        }
      } catch (err) {
        if (active) {
          Alert.alert('Lines Error', formatApiErrorMessage(err));
        }
      } finally {
        if (active) setLoadingLines(false);
      }
    };
    loadLines();
    return () => {
      active = false;
    };
  }, []);

  const selectedLineObj = useMemo(() => {
    if (!selectedLineNumber) return null;
    return lines.find((l) => Number(l.lineNumber) === Number(selectedLineNumber)) || null;
  }, [lines, selectedLineNumber]);

  const loanTypeOptions = useMemo(() => {
    if (!selectedLineObj) return ['Daily', 'Weekly', 'Monthly'];
    if (selectedLineObj.lineType === 'Weekly') return ['Weekly', 'Monthly'];
    if (selectedLineObj.lineType === 'Monthly') return ['Monthly'];
    return ['Daily', 'Weekly', 'Monthly'];
  }, [selectedLineObj]);

  useEffect(() => {
    if (!loanTypeOptions.includes(loanType)) {
      setLoanType(loanTypeOptions[0]);
    }
  }, [loanTypeOptions, loanType]);

  // Auto-populate line defaults (noOfDue, overDueDays) and recalculate interest/processing when line changes
  useEffect(() => {
    if (skipNextLineDefaultsRef.current) {
      skipNextLineDefaultsRef.current = false;
      return;
    }
    lastLoanAmountForCalcRef.current = null;
    if (selectedLineObj) {
      if (selectedLineObj.noOfDues !== null && selectedLineObj.noOfDues !== undefined) {
        setNoOfDue(String(selectedLineObj.noOfDues));
        clearFieldError('noOfDue');
      }
      if (selectedLineObj.overdueDays !== null && selectedLineObj.overdueDays !== undefined) {
        setOverDueDays(String(selectedLineObj.overdueDays));
        clearFieldError('overDueDays');
      }
      const currentLoan = parseFloat(loanAmount) || 0;
      if (currentLoan > 0) {
        if (selectedLineObj.interestPerHundred !== null && selectedLineObj.interestPerHundred !== undefined) {
          const interestRate = Number(selectedLineObj.interestPerHundred);
          if (interestRate >= 0) {
            setInterestAmount(String(Math.round((currentLoan / 100) * interestRate)));
            clearFieldError('interestAmount');
          }
        }
        if (selectedLineObj.processingFee !== null && selectedLineObj.processingFee !== undefined) {
          const procRate = Number(selectedLineObj.processingFee);
          if (procRate >= 0) {
            setProcessingAmount(String(Math.round((currentLoan / 100) * procRate)));
            clearFieldError('processingAmount');
          }
        }
        lastLoanAmountForCalcRef.current = String(currentLoan);
      } else {
        setProcessingAmount('');
      }
    }
  }, [selectedLineNumber, selectedLineObj, accountType]);

  // Recalculate default interest & processing fee whenever loanAmount changes (both NEW and RENEWAL)
  useEffect(() => {
    if (selectedLineObj) {
      const currentLoan = loanAmount ? parseFloat(loanAmount) : 0;
      if (currentLoan > 0 && lastLoanAmountForCalcRef.current !== loanAmount) {
        lastLoanAmountForCalcRef.current = loanAmount;
        if (selectedLineObj.interestPerHundred !== null && selectedLineObj.interestPerHundred !== undefined) {
          const interestRate = Number(selectedLineObj.interestPerHundred);
          if (interestRate >= 0) {
            setInterestAmount(String(Math.round((currentLoan / 100) * interestRate)));
            clearFieldError('interestAmount');
          }
        }
        if (selectedLineObj.processingFee !== null && selectedLineObj.processingFee !== undefined) {
          const procRate = Number(selectedLineObj.processingFee);
          if (procRate >= 0) {
            setProcessingAmount(String(Math.round((currentLoan / 100) * procRate)));
            clearFieldError('processingAmount');
          }
        }
      } else if (!loanAmount && lastLoanAmountForCalcRef.current !== loanAmount) {
        lastLoanAmountForCalcRef.current = loanAmount;
        setInterestAmount('');
        setProcessingAmount('');
      }
    }
  }, [loanAmount, selectedLineObj]);

  // Keep dueAmount strictly consistent with web Open.jsx formula
  useEffect(() => {
    const loanVal = parseFloat(loanAmount) || 0;
    const interestVal = parseFloat(interestAmount) || 0;
    const duesVal = parseInt(noOfDue, 10) || 0;
    if (duesVal > 0) {
      setDueAmount(String(Math.round((loanVal + interestVal) / duesVal)));
    } else {
      setDueAmount('');
    }
  }, [loanAmount, interestAmount, noOfDue]);

  // Live financial constraint checks mirroring Open.jsx
  useEffect(() => {
    setErrors((prev) => {
      const next = { ...prev };
      const loanVal = parseFloat(loanAmount) || 0;
      const interestVal = parseFloat(interestAmount) || 0;
      const procVal = parseFloat(processingAmount) || 0;

      if (interestAmount !== '' && interestVal > loanVal) {
        next.interestAmount = 'Interest amount cannot exceed loan amount';
      } else if (next.interestAmount === 'Interest amount cannot exceed loan amount') {
        delete next.interestAmount;
      }

      if (processingAmount !== '' && procVal > interestVal) {
        next.processingAmount = 'Processing amount cannot exceed interest amount';
      } else if (next.processingAmount === 'Processing amount cannot exceed interest amount') {
        delete next.processingAmount;
      }

      const effectiveCreditLimit = creditLimitInput.trim() !== '' && /^\d+$/.test(creditLimitInput.trim())
        ? Number(creditLimitInput.trim())
        : (customerDetails?.creditLimit !== undefined && customerDetails?.creditLimit !== null ? Number(customerDetails.creditLimit) : null);

      if (customerDetails && effectiveCreditLimit !== null && loanAmount !== '') {
        const totalAmount = loanVal + interestVal;
        if (totalAmount > effectiveCreditLimit) {
          next.loanAmount = `Total (Loan + Interest) exceeds credit limit of ₹${effectiveCreditLimit.toLocaleString('en-IN')}`;
        } else if (next.loanAmount?.startsWith('Total (Loan + Interest) exceeds credit limit')) {
          delete next.loanAmount;
        }
      }

      return next;
    });
  }, [loanAmount, interestAmount, processingAmount, customerDetails, creditLimitInput]);

  const clearFieldError = (field) => {
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const handleAccountTypeChange = (type) => {
    if (type === accountType) return;
    setAccountType(type);
    setCustomerCode('');
    setCustomerDetails(null);
    setSelectedLineNumber(null);
    setEnteredAccountNo('');
    setAccountNoStatus(null);
    setAccountNoVerified(false);
    setPreviousCustomerAcNo('');
    setCollectionOrderNo('');
    setCreditLimitInput('');
    setCreditLimitSavedMsg('');
    setErrors({});
  };

  const handleSelectLine = async (lineNumber) => {
    if (isDirectRenewal) return;
    if (accountType === 'NEW' && !customerDetails) {
      Alert.alert('Customer Required', 'Please verify Customer Code before selecting a line.');
      return;
    }
    setSelectedLineNumber(lineNumber);
    clearFieldError('lineNumber');
    setAccountNoStatus(null);
    setAccountNoVerified(false);

    if (accountType === 'NEW') {
      try {
        const res = await getNextAccountNumberRequest(lineNumber);
        const nextNo = res?.nextAccountNo || res?.data?.nextAccountNo;
        if (nextNo) {
          setEnteredAccountNo(String(nextNo));
          clearFieldError('enteredAccountNo');
          setAccountNoVerified(true);
          setAccountNoStatus({ ok: true, message: `Suggested: ${nextNo}` });
        }
      } catch (_) {
        // User can enter account number manually
      }
    }
  };

  const handleVerifyCustomer = async () => {
    const code = customerCode.trim();
    if (!code) {
      setErrors((prev) => ({ ...prev, customerCode: 'Customer ID is required' }));
      return;
    }
    try {
      setCheckingCustomer(true);
      const raw = await fetchCustomerDetailsRequest(code);
      const data = raw?.data || raw;
      if (!data || !data.name) {
        setCustomerDetails(null);
        setErrors((prev) => ({ ...prev, customerCode: 'Customer not found' }));
        return;
      }
      setCustomerDetails(data);
      setCreditLimitInput(data.creditLimit !== undefined && data.creditLimit !== null ? String(data.creditLimit) : '');
      setCreditLimitSavedMsg('');
      clearFieldError('customerCode');
    } catch (err) {
      setCustomerDetails(null);
      setErrors((prev) => ({ ...prev, customerCode: formatApiErrorMessage(err) }));
    } finally {
      setCheckingCustomer(false);
    }
  };

  const handleCheckAccountNo = async () => {
    const accNo = enteredAccountNo.trim();
    if (!accNo) {
      setErrors((prev) => ({ ...prev, enteredAccountNo: 'Account number is required' }));
      return;
    }
    if (!isValidAccountNo(accNo)) {
      setAccountNoVerified(false);
      setErrors((prev) => ({ ...prev, enteredAccountNo: 'Account number must be between 1 and 999 (max 3 digits)' }));
      return;
    }
    if (!selectedLineNumber) {
      setErrors((prev) => ({ ...prev, lineNumber: 'Line number is required' }));
      Alert.alert('Validation', 'Please select a Collection Line first.');
      return;
    }

    try {
      setCheckingAccountNo(true);
      if (accountType === 'RENEWAL') {
        const raw = await searchAccountRequest(accNo, selectedLineNumber);
        const res = raw?.data || raw;
        if (!res) {
          setAccountNoVerified(false);
          setAccountNoStatus({ ok: false, message: 'Account not found.' });
          return;
        }
        if (res.status === 'ACTIVE') {
          setAccountNoVerified(false);
          setCustomerDetails(null);
          setCustomerCode('');
          setClosedAccountDate(null);
          setAccountNoStatus({ ok: false, message: 'This user already has an active account.' });
          return;
        }
        if (res.status === 'RENEWED') {
          setAccountNoVerified(false);
          setCustomerDetails(null);
          setCustomerCode('');
          setClosedAccountDate(null);
          setAccountNoStatus({ ok: false, message: 'This account has already been renewed.' });
          return;
        }
        const resolvedClosedDate = res.closedDate ? getCleanDate(res.closedDate) : null;
        setClosedAccountDate(resolvedClosedDate);
        const currentOpenIso = parseSlashDateToIso(openDate);
        if (resolvedClosedDate && currentOpenIso && currentOpenIso < resolvedClosedDate) {
          setErrors((prev) => ({
            ...prev,
            openDate: `Open date must be between ${formatDateFull(resolvedClosedDate)} and ${formatDateFull(getLocalDateString())}`,
          }));
        } else {
          clearFieldError('openDate');
        }
        setCustomerCode(String(res.customerCode || ''));
        setCustomerDetails({
          customerCode: res.customerCode,
          name: res.customerName,
          phone: res.phone,
          address: res.address,
          creditLimit: res.creditLimit,
        });
        setCreditLimitInput(res.creditLimit !== undefined && res.creditLimit !== null ? String(res.creditLimit) : '');
        setCreditLimitSavedMsg('');
        setPreviousCustomerAcNo(accNo);
        const loadedLoanAmt = String(res.loanAmount || '');
        lastLoanAmountForCalcRef.current = loadedLoanAmt;
        setLoanAmount(loadedLoanAmt);
        setInterestAmount(String(res.interestAmount || '0'));
        setProcessingAmount(String(res.processingAmount || '0'));
        setOverDueDays(String(res.overDueDays || '100'));
        setNoOfDue(String(res.noOfDue || '100'));
        const rawLoanType = String(res.loanType || '').trim().toLowerCase();
        const normalizedLoanType =
          rawLoanType === 'weekly' ? 'Weekly' : rawLoanType === 'monthly' ? 'Monthly' : 'Daily';
        setLoanType(normalizedLoanType);
        setWeeklyDay(res.weeklyDay || 'Monday');
        clearFieldError('enteredAccountNo');
        clearFieldError('customerCode');
        setAccountNoVerified(true);
        setAccountNoStatus({ ok: true, message: 'Closed account loaded for renewal.' });
      } else {
        const raw = await checkAccountAvailabilityRequest(accNo, selectedLineNumber);
        const res = raw?.data || raw;
        const available = res?.available !== false;
        setAccountNoVerified(available);
        if (available) {
          clearFieldError('enteredAccountNo');
        } else {
          setErrors((prev) => ({ ...prev, enteredAccountNo: res?.message || 'Account number is already in use.' }));
        }
        setAccountNoStatus({
          ok: available,
          message: res?.message || (available ? 'Account number is available.' : 'Account number is already in use.'),
        });
      }
    } catch (err) {
      setAccountNoVerified(false);
      setAccountNoStatus({ ok: false, message: formatApiErrorMessage(err) });
    } finally {
      setCheckingAccountNo(false);
    }
  };

  const handleVerifyPreviousAccount = async () => {
    const prevAcc = previousCustomerAcNo.trim();
    if (!prevAcc) {
      clearFieldError('previousCustomerAcNo');
      setCollectionOrderNo('');
      return;
    }
    if (!/^\d+$/.test(prevAcc) || prevAcc.length > 20) {
      setErrors((prev) => ({ ...prev, previousCustomerAcNo: 'Must be numeric (max 20 digits)' }));
      setCollectionOrderNo('');
      return;
    }
    if (!selectedLineNumber) {
      setErrors((prev) => ({ ...prev, previousCustomerAcNo: 'Please select a line first' }));
      setCollectionOrderNo('');
      return;
    }

    try {
      setCheckingPrevAcc(true);
      const raw = await searchAccountRequest(prevAcc, selectedLineNumber);
      const res = raw?.data || raw;
      if (!res || res.status !== 'ACTIVE') {
        setErrors((prev) => ({ ...prev, previousCustomerAcNo: 'Previous account is not active or not found' }));
        setCollectionOrderNo('');
        return;
      }
      if (Number(res.lineNumber) !== Number(selectedLineNumber)) {
        setErrors((prev) => ({ ...prev, previousCustomerAcNo: `Account belongs to Line #${res.lineNumber}` }));
        setCollectionOrderNo('');
        return;
      }
      clearFieldError('previousCustomerAcNo');
      const nextOrder = typeof res.collectionOrder === 'number' ? String(res.collectionOrder + 1) : '';
      setCollectionOrderNo(nextOrder);
      clearFieldError('collectionOrderNo');
    } catch (_) {
      setErrors((prev) => ({ ...prev, previousCustomerAcNo: 'Previous account not found' }));
      setCollectionOrderNo('');
    } finally {
      setCheckingPrevAcc(false);
    }
  };

  const validateForm = () => {
    const nextErrors = {};
    const code = customerCode.trim();
    const accNo = enteredAccountNo.trim();

    if (accountType === 'NEW' && !code) {
      nextErrors.customerCode = 'Customer ID is required';
    } else if (!customerDetails) {
      nextErrors.customerCode = accountType === 'NEW' ? 'Please verify Customer ID' : 'Please load a valid closed account';
    }

    if (!selectedLineNumber) {
      nextErrors.lineNumber = 'Line number is required';
    }

    const todayIso = getLocalDateString();
    const parsedOpenIso = parseSlashDateToIso(openDate);
    if (!parsedOpenIso) {
      if (accountType === 'NEW' || accountType === 'RENEWAL') {
        nextErrors.openDate = 'Open date is required (DD/MM/YYYY)';
      }
    } else if (accountType === 'RENEWAL') {
      if (closedAccountDate && parsedOpenIso < closedAccountDate) {
        nextErrors.openDate = `Open date must be between ${formatDateFull(closedAccountDate)} and ${formatDateFull(todayIso)}`;
      } else if (parsedOpenIso > todayIso) {
        nextErrors.openDate = 'Open date cannot be in the future';
      }
    } else if (parsedOpenIso > todayIso) {
      nextErrors.openDate = 'Open date cannot be in the future';
    }

    if (!accNo) {
      nextErrors.enteredAccountNo = 'Account number is required';
    } else if (!/^\d+$/.test(accNo)) {
      nextErrors.enteredAccountNo = 'Only numbers are allowed';
    } else if (!isValidAccountNo(accNo)) {
      nextErrors.enteredAccountNo = 'Account number must be between 1 and 999 (max 3 digits)';
    } else if (accountConflict) {
      nextErrors.enteredAccountNo = accountConflict;
    } else if (!accountNoVerified) {
      nextErrors.enteredAccountNo = 'Please tap Check to verify account number';
    }

    if (!loanAmount.trim()) {
      nextErrors.loanAmount = 'Loan amount is required';
    } else if (!isWholeInteger(loanAmount)) {
      nextErrors.loanAmount = 'Loan amount must be a whole number';
    } else if (parseInt(loanAmount, 10) <= 0) {
      nextErrors.loanAmount = 'Loan amount must be greater than 0';
    }

    if (interestAmount.trim() === '') {
      nextErrors.interestAmount = 'Interest amount is required';
    } else if (!isWholeInteger(interestAmount)) {
      nextErrors.interestAmount = 'Interest amount must be a whole number';
    } else {
      const loanVal = parseInt(loanAmount || '0', 10);
      const intVal = parseInt(interestAmount, 10);
      if (intVal < 0) {
        nextErrors.interestAmount = 'Interest amount cannot be negative';
      } else if (loanVal > 0 && intVal > loanVal) {
        nextErrors.interestAmount = 'Interest amount cannot exceed loan amount';
      }
    }

    if (processingAmount.trim() === '') {
      nextErrors.processingAmount = 'Processing amount is required';
    } else if (!isWholeInteger(processingAmount)) {
      nextErrors.processingAmount = 'Processing amount must be a whole number';
    } else {
      const intVal = parseInt(interestAmount || '0', 10);
      const procVal = parseInt(processingAmount, 10);
      if (procVal < 0) {
        nextErrors.processingAmount = 'Processing amount cannot be negative';
      } else if (procVal > intVal) {
        nextErrors.processingAmount = 'Processing amount cannot exceed interest amount';
      }
    }

    const effectiveCreditLimit = creditLimitInput.trim() !== '' && isWholeInteger(creditLimitInput)
      ? parseInt(creditLimitInput.trim(), 10)
      : (customerDetails?.creditLimit !== undefined && customerDetails?.creditLimit !== null ? Number(customerDetails.creditLimit) : null);

    if (customerDetails && effectiveCreditLimit !== null && isWholeInteger(loanAmount)) {
      const totalAmount = parseInt(loanAmount, 10) + parseInt(interestAmount || '0', 10);
      if (totalAmount > effectiveCreditLimit) {
        nextErrors.loanAmount = `Total (Loan + Interest) exceeds credit limit of ₹${effectiveCreditLimit.toLocaleString('en-IN')}`;
      }
    }

    if (!overDueDays.trim()) {
      nextErrors.overDueDays = 'Overdue days is required';
    } else if (!isWholeInteger(overDueDays) || parseInt(overDueDays, 10) < 1) {
      nextErrors.overDueDays = 'Overdue days must be a whole number (at least 1)';
    }

    if (!noOfDue.trim()) {
      nextErrors.noOfDue = 'Number of dues is required';
    } else if (!isWholeInteger(noOfDue)) {
      nextErrors.noOfDue = 'Number of dues must be a whole number';
    } else {
      const duesVal = parseInt(noOfDue, 10);
      if (duesVal < 1 || duesVal > 999) {
        nextErrors.noOfDue = 'Number of dues must be between 1 and 999';
      }
    }

    if (!dueAmount.trim()) {
      nextErrors.dueAmount = 'Due amount is required';
    } else if (!isWholeInteger(dueAmount) || parseInt(dueAmount, 10) <= 0) {
      nextErrors.dueAmount = 'Due amount must be a positive whole number';
    }

    if (previousCustomerAcNo.trim() && (!/^\d+$/.test(previousCustomerAcNo.trim()) || previousCustomerAcNo.trim().length > 20)) {
      nextErrors.previousCustomerAcNo = 'Must be numeric (max 20 digits)';
    }

    if (collectionOrderNo.trim() && (!/^\d+$/.test(collectionOrderNo.trim()) || collectionOrderNo.trim().length > 20)) {
      nextErrors.collectionOrderNo = 'Must be numeric (max 20 digits)';
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const resetForm = () => {
    setCustomerCode('');
    setCustomerDetails(null);
    setSelectedLineNumber(null);
    setEnteredAccountNo('');
    setAccountNoStatus(null);
    setAccountNoVerified(false);
    setLoanAmount('');
    setInterestAmount('');
    setProcessingAmount('0');
    setOverDueDays('100');
    setNoOfDue('100');
    setDueAmount('');
    setPreviousCustomerAcNo('');
    setCollectionOrderNo('');
    setCreditLimitInput('');
    setCreditLimitSavedMsg('');
    setErrors({});
  };

  const handleSaveCreditLimit = async () => {
    const code = (customerDetails?.customerCode || customerCode || '').trim();
    if (!code) return;
    const trimmed = creditLimitInput.trim();
    if (!trimmed || !isWholeInteger(trimmed) || parseInt(trimmed, 10) < 0) {
      Alert.alert('Validation', 'Please enter a valid whole number for Credit Limit.');
      return;
    }
    const newLimit = parseInt(trimmed, 10);
    try {
      setSavingCreditLimit(true);
      setCreditLimitSavedMsg('');
      await updateCustomerCreditLimitRequest(code, newLimit);
      setCustomerDetails((prev) => (prev ? { ...prev, creditLimit: newLimit } : prev));
      setCreditLimitSavedMsg('Credit limit updated');
    } catch (err) {
      Alert.alert('Credit Limit Error', formatApiErrorMessage(err));
    } finally {
      setSavingCreditLimit(false);
    }
  };

  const handleSubmit = async () => {
    if (!validateForm()) {
      Alert.alert('Validation Error', 'Please fix the highlighted fields before submitting.');
      return;
    }

    const code = (customerDetails?.customerCode || customerCode || '').trim();
    const trimmedCredit = creditLimitInput.trim();
    if (
      code &&
      trimmedCredit !== '' &&
      isWholeInteger(trimmedCredit) &&
      Number(trimmedCredit) !== Number(customerDetails?.creditLimit)
    ) {
      try {
        await updateCustomerCreditLimitRequest(code, parseInt(trimmedCredit, 10));
        setCustomerDetails((prev) => (prev ? { ...prev, creditLimit: parseInt(trimmedCredit, 10) } : prev));
      } catch (err) {
        Alert.alert('Credit Limit Error', formatApiErrorMessage(err));
        return;
      }
    }

    const payload = {
      accountType,
      customerCode: customerCode.trim(),
      lineNumber: Number(selectedLineNumber),
      openDate: parseSlashDateToIso(openDate) || getLocalDateString(),
      enteredAccountNo: enteredAccountNo.trim(),
      loanAmount: parseInt(loanAmount, 10),
      interestAmount: parseInt(interestAmount, 10),
      processingAmount: parseInt(processingAmount, 10),
      overDueDays: parseInt(overDueDays, 10),
      noOfDue: parseInt(noOfDue, 10),
      dueAmount: parseInt(dueAmount, 10),
      previousCustomerAcNo: previousCustomerAcNo.trim() || null,
      collectionOrderNo: collectionOrderNo.trim() || null,
      loanType,
      weeklyDay: loanType === 'Weekly' ? weeklyDay : null,
    };

    try {
      setSubmitting(true);
      await createLoanAccountRequest(payload);
      invalidateApiCache();
      if (accountType === 'RENEWAL' && selectedLineNumber) {
        const store = useAppStore.getState();
        const existingList = store.lineCustomers[selectedLineNumber] || [];
        const prevKey = String(previousCustomerAcNo || route.params?.renewalAccount?.accountNo || '').trim().toLowerCase();
        if (existingList.length > 0 && prevKey) {
          store.setLineCustomers(
            selectedLineNumber,
            existingList.map((item) => {
              const itemKey = String(item.accountNo || '').trim().toLowerCase();
              const isPrev = itemKey === prevKey && (item.isClosed || String(item.accountStatus || '').toUpperCase() === 'CLOSED');
              return isPrev
                ? { ...item, isClosed: false, accountStatus: 'RENEWED', isRenewedOut: true }
                : item;
            })
          );
        }
      }
      Alert.alert('Success', `Loan Account #${payload.enteredAccountNo} opened successfully.`, [
        { text: 'Open Another', onPress: resetForm },
        { text: 'Done', onPress: () => navigation.goBack() },
      ]);
    } catch (err) {
      Alert.alert('Failed to Open Account', formatApiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancel = () => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    } else if (selectedLineNumber) {
      navigation.navigate('LineDetails', { lineNumber: selectedLineNumber });
    }
  };

  const lineSelectionDisabled = accountType === 'NEW' && !customerDetails;
  const firstFormError =
    errors.customerCode ||
    errors.lineNumber ||
    errors.enteredAccountNo ||
    errors.openDate ||
    errors.loanAmount ||
    errors.interestAmount ||
    errors.processingAmount ||
    errors.overDueDays ||
    errors.noOfDue ||
    errors.dueAmount ||
    errors.previousCustomerAcNo ||
    errors.collectionOrderNo ||
    null;

  return (
    <KeyboardAvoidingView
      style={tw`flex-1 bg-slate-50`}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      {isDirectRenewal ? (
        <View style={tw`flex-1 px-3 pt-2 pb-2.5 justify-between`}>
          <View>
            {/* Integrated Customer Header + Locked Line + Credit Limit */}
            <View style={tw`bg-white rounded-2xl border border-slate-200 p-2.5 mb-2`}>
              <View style={tw`p-2.5 rounded-xl bg-emerald-50 border border-emerald-200`}>
                <View style={tw`flex-row items-center justify-between gap-1.5`}>
                  <View style={tw`flex-row items-center flex-1 mr-1`}>
                    <UserCheck size={15} color="#15803d" />
                    <Text style={tw`text-sm font-extrabold text-emerald-900 ml-1.5 flex-shrink`} numberOfLines={1}>
                      {customerDetails?.name || 'Customer'}
                    </Text>
                  </View>
                  <View style={tw`flex-row items-center gap-1.5`}>
                    {customerCode ? (
                      <View style={tw`bg-emerald-700/15 border border-emerald-300 px-2 py-0.5 rounded-md`}>
                        <Text style={tw`text-[11px] font-extrabold text-emerald-800`}>
                          ID: {customerCode}
                        </Text>
                      </View>
                    ) : null}
                    <View style={tw`flex-row items-center gap-1 bg-white border border-emerald-300 px-2 py-0.5 rounded-md`}>
                      <Lock size={11} color="#475569" />
                      <Text style={tw`text-[11px] font-extrabold text-slate-700`}>
                        {t('openAccount.linePrefix')} #{selectedLineNumber}
                      </Text>
                    </View>
                  </View>
                </View>

                {(customerDetails?.phone || customerDetails?.address) ? (
                  <Text style={tw`text-xs text-emerald-700 mt-1`} numberOfLines={1}>
                    {[customerDetails?.phone, customerDetails?.address].filter(Boolean).join(' · ')}
                  </Text>
                ) : null}

                <View style={tw`mt-2 pt-2 border-t border-emerald-200 flex-row items-center gap-2`}>
                  <Text style={tw`text-[11px] font-bold uppercase text-emerald-800`}>
                    {t('openAccount.creditLimit')} (₹)
                  </Text>
                  <TextInput
                    value={creditLimitInput}
                    onChangeText={(val) => {
                      setCreditLimitInput(val);
                      setCreditLimitSavedMsg('');
                    }}
                    placeholder="Limit"
                    placeholderTextColor="#94a3b8"
                    keyboardType="numeric"
                    style={tw`flex-1 bg-white border border-emerald-300 rounded-lg px-2.5 py-1.5 min-h-[36px] text-[13px] font-bold text-slate-800`}
                  />
                  <Pressable
                    onPress={handleSaveCreditLimit}
                    disabled={savingCreditLimit}
                    style={tw`bg-emerald-700 px-3 min-h-[36px] rounded-lg flex-row items-center justify-center`}
                  >
                    {savingCreditLimit ? (
                      <ActivityIndicator color="#ffffff" size="small" />
                    ) : (
                      <Text style={tw`text-white font-bold text-xs`}>{t('openAccount.update')}</Text>
                    )}
                  </Pressable>
                </View>
                {creditLimitSavedMsg ? (
                  <Text style={tw`text-[11px] font-semibold text-emerald-700 mt-1`}>{creditLimitSavedMsg}</Text>
                ) : null}
              </View>
            </View>

            {/* High-Density Multi-Column Grid */}
            <View style={tw`bg-white rounded-2xl border border-slate-200 p-2.5`}>
              {/* Row 1: Account No + Open Date */}
              <View style={tw`flex-row gap-2 mb-2`}>
                <View style={tw`flex-1`}>
                  <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85} style={tw`text-[11px] font-bold uppercase text-slate-500 mb-1`}>
                    {t('openAccount.accountNumber')} <Text style={tw`text-red-500`}>*</Text>
                  </Text>
                  <View style={tw`flex-row items-center gap-1.5`}>
                    <View style={tw`flex-1 flex-row items-center ${isAccountLocked ? 'bg-slate-100' : 'bg-slate-50'} border ${errors.enteredAccountNo || accountConflict ? 'border-red-400' : 'border-slate-200'} rounded-lg px-2.5 min-h-[38px]`}>
                      {isAccountLocked ? <Lock size={13} color="#64748b" style={tw`mr-1.5`} /> : null}
                      <TextInput
                        value={enteredAccountNo}
                        onChangeText={(val) => {
                          setEnteredAccountNo(val);
                          setAccountNoStatus(null);
                          setAccountNoVerified(false);
                          setAccountConflict(null);
                          clearFieldError('enteredAccountNo');
                        }}
                        editable={!isAccountLocked}
                        placeholder="No."
                        placeholderTextColor="#94a3b8"
                        keyboardType="numeric"
                        maxLength={3}
                        style={tw`flex-1 py-1.5 text-[13px] font-bold ${isAccountLocked ? 'text-slate-600' : 'text-slate-800'}`}
                      />
                    </View>
                    {!isAccountLocked && (
                      <Pressable
                        onPress={async () => {
                          const accNo = enteredAccountNo.trim();
                          if (!accNo || !isValidAccountNo(accNo)) {
                            setErrors((prev) => ({ ...prev, enteredAccountNo: 'Account number must be between 1 and 999' }));
                            return;
                          }
                          setCheckingAccountNo(true);
                          try {
                            await validateRenewalAccountAvailability(accNo, selectedLineNumber);
                          } finally {
                            setCheckingAccountNo(false);
                          }
                        }}
                        disabled={checkingAccountNo}
                        style={tw`bg-slate-800 px-2.5 min-h-[38px] rounded-lg items-center justify-center`}
                      >
                        {checkingAccountNo ? (
                          <ActivityIndicator color="#ffffff" size="small" />
                        ) : (
                          <Text style={tw`text-white font-bold text-[11px]`}>{t('openAccount.check')}</Text>
                        )}
                      </Pressable>
                    )}
                  </View>
                </View>

                <View style={tw`flex-1`}>
                  <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85} style={tw`text-[11px] font-bold uppercase text-slate-500 mb-1`}>
                    {t('openAccount.openDate')}
                  </Text>
                  <View style={tw`flex-row items-center bg-slate-50 border ${errors.openDate ? 'border-red-400' : 'border-slate-200'} rounded-lg px-2.5 min-h-[38px]`}>
                    <Pressable onPress={() => setDatePickerVisible(true)} hitSlop={8} style={tw`py-1.5 pr-1.5`}>
                      <Calendar size={16} color="#4f46e5" />
                    </Pressable>
                    <TextInput
                      value={openDate}
                      onChangeText={(val) => {
                        setOpenDate(val);
                        clearFieldError('openDate');
                      }}
                      placeholder="DD/MM/YYYY"
                      placeholderTextColor="#94a3b8"
                      keyboardType="numbers-and-punctuation"
                      maxLength={10}
                      style={tw`flex-1 py-1.5 text-[13px] font-semibold text-slate-800`}
                    />
                  </View>
                </View>
              </View>

              {/* Row 2: 3-Column Financial Amounts */}
              <View style={tw`flex-row gap-2 mb-2`}>
                <View style={tw`flex-1`}>
                  <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={tw`text-[11px] font-semibold text-slate-600 mb-1`}>
                    {t('openAccount.loanAmount')} <Text style={tw`text-red-500`}>*</Text>
                  </Text>
                  <TextInput
                    value={loanAmount}
                    onChangeText={(val) => {
                      setLoanAmount(val);
                      clearFieldError('loanAmount');
                    }}
                    placeholder="0"
                    placeholderTextColor="#94a3b8"
                    keyboardType="numeric"
                    style={tw`bg-slate-50 border ${errors.loanAmount ? 'border-red-400' : 'border-slate-200'} rounded-lg px-2.5 py-1.5 min-h-[38px] text-[13px] font-bold text-slate-800`}
                  />
                </View>

                <View style={tw`flex-1`}>
                  <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={tw`text-[11px] font-semibold text-slate-600 mb-1`}>
                    {t('openAccount.interestAmount')} <Text style={tw`text-red-500`}>*</Text>
                  </Text>
                  <TextInput
                    value={interestAmount}
                    onChangeText={(val) => {
                      setInterestAmount(val);
                      clearFieldError('interestAmount');
                    }}
                    placeholder="0"
                    placeholderTextColor="#94a3b8"
                    keyboardType="numeric"
                    style={tw`bg-slate-50 border ${errors.interestAmount ? 'border-red-400' : 'border-slate-200'} rounded-lg px-2.5 py-1.5 min-h-[38px] text-[13px] font-bold text-slate-800`}
                  />
                </View>

                <View style={tw`flex-1`}>
                  <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={tw`text-[11px] font-semibold text-slate-600 mb-1`}>
                    {t('openAccount.processingFee')} <Text style={tw`text-red-500`}>*</Text>
                  </Text>
                  <TextInput
                    value={processingAmount}
                    onChangeText={(val) => {
                      setProcessingAmount(val);
                      clearFieldError('processingAmount');
                    }}
                    placeholder="0"
                    placeholderTextColor="#94a3b8"
                    keyboardType="numeric"
                    style={tw`bg-slate-50 border ${errors.processingAmount ? 'border-red-400' : 'border-slate-200'} rounded-lg px-2.5 py-1.5 min-h-[38px] text-[13px] font-bold text-slate-800`}
                  />
                </View>
              </View>

              {/* Row 3: 3-Column Dues & Overdue */}
              <View style={tw`flex-row gap-2 mb-2`}>
                <View style={tw`flex-1`}>
                  <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={tw`text-[11px] font-semibold text-slate-600 mb-1`}>
                    {t('openAccount.overdueDays')} <Text style={tw`text-red-500`}>*</Text>
                  </Text>
                  <TextInput
                    value={overDueDays}
                    onChangeText={(val) => {
                      setOverDueDays(val);
                      clearFieldError('overDueDays');
                    }}
                    placeholder="100"
                    placeholderTextColor="#94a3b8"
                    keyboardType="numeric"
                    style={tw`bg-slate-50 border ${errors.overDueDays ? 'border-red-400' : 'border-slate-200'} rounded-lg px-2.5 py-1.5 min-h-[38px] text-[13px] font-bold text-slate-800`}
                  />
                </View>

                <View style={tw`flex-1`}>
                  <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={tw`text-[11px] font-semibold text-slate-600 mb-1`}>
                    {t('openAccount.noOfDues')} <Text style={tw`text-red-500`}>*</Text>
                  </Text>
                  <TextInput
                    value={noOfDue}
                    onChangeText={(val) => {
                      setNoOfDue(val);
                      clearFieldError('noOfDue');
                    }}
                    placeholder="100"
                    placeholderTextColor="#94a3b8"
                    keyboardType="numeric"
                    maxLength={3}
                    style={tw`bg-slate-50 border ${errors.noOfDue ? 'border-red-400' : 'border-slate-200'} rounded-lg px-2.5 py-1.5 min-h-[38px] text-[13px] font-bold text-slate-800`}
                  />
                </View>

                <View style={tw`flex-1`}>
                  <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={tw`text-[11px] font-semibold text-slate-600 mb-1`}>
                    {t('openAccount.dueAmount')} <Text style={tw`text-red-500`}>*</Text>
                  </Text>
                  <TextInput
                    value={dueAmount}
                    onChangeText={(val) => {
                      setDueAmount(val);
                      clearFieldError('dueAmount');
                    }}
                    placeholder="0"
                    placeholderTextColor="#94a3b8"
                    keyboardType="numeric"
                    style={tw`bg-indigo-50 border ${errors.dueAmount ? 'border-red-400' : 'border-indigo-200'} rounded-lg px-2.5 py-1.5 min-h-[38px] text-[13px] font-extrabold text-indigo-800`}
                  />
                </View>
              </View>

              {/* Row 4: Loan Frequency */}
              <View style={tw`flex-row gap-2 mb-2`}>
                {loanTypeOptions.map((opt) => {
                  const selected = loanType === opt;
                  return (
                    <Pressable
                      key={opt}
                      onPress={() => setLoanType(opt)}
                      style={tw`flex-1 min-h-[36px] px-1 rounded-lg items-center justify-center border ${selected ? 'bg-indigo-600 border-indigo-600' : 'bg-slate-50 border-slate-200'
                        }`}
                    >
                      <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85} style={tw`text-xs font-bold ${selected ? 'text-white' : 'text-slate-700'}`}>
                        {t(`openAccount.${opt.toLowerCase()}`)}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              {loanType === 'Weekly' && (
                <View style={tw`flex-row flex-wrap gap-1.5 mb-2`}>
                  {WEEKLY_DAYS.map((day) => {
                    const selected = weeklyDay === day;
                    return (
                      <Pressable
                        key={day}
                        onPress={() => setWeeklyDay(day)}
                        style={tw`px-2.5 py-1 min-h-[30px] rounded-md items-center justify-center border ${selected ? 'bg-indigo-600 border-indigo-600' : 'bg-slate-50 border-slate-200'
                          }`}
                      >
                        <Text style={tw`text-[11px] font-bold ${selected ? 'text-white' : 'text-slate-700'}`}>
                          {t(`filterModal.${day.toLowerCase()}`)}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              )}

              {/* Row 5: Prev Account & Order No */}
              <View style={tw`flex-row gap-2`}>
                <View style={tw`flex-1`}>
                  <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={tw`text-[11px] font-semibold text-slate-600 mb-1`}>
                    {t('openAccount.prevAccountNo')}
                  </Text>
                  <View style={tw`flex-row items-center gap-1`}>
                    <TextInput
                      value={previousCustomerAcNo}
                      onChangeText={(val) => {
                        setPreviousCustomerAcNo(val);
                        clearFieldError('previousCustomerAcNo');
                      }}
                      onBlur={handleVerifyPreviousAccount}
                      placeholder={t('openAccount.optional')}
                      placeholderTextColor="#94a3b8"
                      keyboardType="numeric"
                      maxLength={20}
                      style={tw`flex-1 bg-slate-50 border ${errors.previousCustomerAcNo ? 'border-red-400' : 'border-slate-200'} rounded-lg px-2.5 py-1.5 min-h-[38px] text-[13px] text-slate-800`}
                    />
                    {checkingPrevAcc ? <ActivityIndicator size="small" color="#4f46e5" /> : null}
                  </View>
                </View>
                <View style={tw`flex-1`}>
                  <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={tw`text-[11px] font-semibold text-slate-600 mb-1`}>
                    {t('openAccount.orderNo')}
                  </Text>
                  <TextInput
                    value={collectionOrderNo}
                    onChangeText={(val) => {
                      setCollectionOrderNo(val);
                      clearFieldError('collectionOrderNo');
                    }}
                    placeholder={t('openAccount.optional')}
                    placeholderTextColor="#94a3b8"
                    keyboardType="numeric"
                    maxLength={20}
                    style={tw`bg-slate-50 border ${errors.collectionOrderNo ? 'border-red-400' : 'border-slate-200'} rounded-lg px-2.5 py-1.5 min-h-[38px] text-[13px] text-slate-800`}
                  />
                </View>
              </View>

              {accountConflict ? (
                <View style={tw`mt-1.5 p-2 rounded-lg bg-amber-50 border border-amber-300 flex-row items-center justify-between gap-2`}>
                  <Text style={tw`flex-1 text-[11px] font-semibold text-amber-800`} numberOfLines={2}>
                    {accountConflict}
                  </Text>
                  <Pressable
                    onPress={handleAssignFallbackAccountNo}
                    disabled={assigningNextAcc}
                    style={tw`bg-amber-700 px-2.5 py-1.5 rounded-lg items-center justify-center`}
                  >
                    {assigningNextAcc ? (
                      <ActivityIndicator color="#ffffff" size="small" />
                    ) : (
                      <Text style={tw`text-white font-bold text-[11px]`}>Use Next Available</Text>
                    )}
                  </Pressable>
                </View>
              ) : firstFormError ? (
                <Text style={tw`text-xs font-semibold text-red-600 mt-1.5`} numberOfLines={1}>
                  {firstFormError}
                </Text>
              ) : accountNoStatus ? (
                <View style={tw`flex-row items-center mt-1.5`}>
                  <CheckCircle2 size={13} color={accountNoStatus.ok ? '#15803d' : '#dc2626'} />
                  <Text style={tw`text-xs font-semibold ml-1.5 ${accountNoStatus.ok ? 'text-emerald-700' : 'text-red-600'}`} numberOfLines={1}>
                    {accountNoStatus.message}
                  </Text>
                </View>
              ) : null}
            </View>
          </View>

          <View style={tw`flex-row gap-2.5 pt-2`}>
            <Pressable
              onPress={handleCancel}
              disabled={submitting}
              style={({ pressed }) => [
                tw`flex-1 bg-white border border-slate-300 rounded-xl min-h-[44px] px-4 items-center justify-center`,
                { opacity: submitting || pressed ? 0.75 : 1 },
              ]}
            >
              <Text style={tw`text-slate-700 text-sm font-bold text-center`}>{t('openAccount.cancel')}</Text>
            </Pressable>

            <Pressable
              onPress={handleSubmit}
              disabled={submitting}
              style={({ pressed }) => [
                tw`flex-1 bg-indigo-600 rounded-xl min-h-[44px] px-4 items-center justify-center`,
                { opacity: submitting || pressed ? 0.8 : 1 },
              ]}
            >
              {submitting ? (
                <ActivityIndicator color="#ffffff" />
              ) : (
                <Text style={tw`text-white text-sm font-bold text-center`}>{t('openAccount.renewal')}</Text>
              )}
            </Pressable>
          </View>
        </View>
      ) : (
        <ScrollView
          style={tw`flex-1`}
          contentContainerStyle={tw`px-4 pt-3 pb-8`}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Account Type Switch (hidden when initiated directly from closed account Renewal) */}
          {!isDirectRenewal && (
            <View style={tw`bg-white rounded-2xl border border-slate-200 p-4 mb-3`}>
              <Text style={tw`text-xs font-bold uppercase text-slate-500 mb-2.5`}>
                {t('openAccount.accountType')} <Text style={tw`text-red-500`}>*</Text>
              </Text>
              <View style={tw`flex-row gap-2`}>
                {['NEW', 'RENEWAL'].map((type) => {
                  const selected = accountType === type;
                  return (
                    <Pressable
                      key={type}
                      onPress={() => handleAccountTypeChange(type)}
                      style={tw`flex-1 py-2.5 px-2 rounded-xl items-center border ${selected ? 'bg-indigo-600 border-indigo-600' : 'bg-slate-50 border-slate-200'
                        }`}
                    >
                      <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85} style={tw`text-sm font-bold ${selected ? 'text-white' : 'text-slate-700'}`}>
                        {type === 'NEW' ? t('openAccount.newAccount') : t('openAccount.renewal')}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          )}

          {/* Customer Lookup / Integrated Customer Header */}
          <View style={tw`bg-white rounded-2xl border border-slate-200 ${isDirectRenewal ? 'p-3 mb-2.5' : 'p-4 mb-3'}`}>
            {!isDirectRenewal && (
              <>
                <Text style={tw`text-xs font-bold uppercase text-slate-500 mb-2`}>
                  {t('openAccount.customerVerification')} {accountType === 'NEW' ? <Text style={tw`text-red-500`}>*</Text> : null}
                </Text>
                <View style={tw`flex-row items-center gap-2`}>
                  <TextInput
                    value={customerCode}
                    onChangeText={(val) => {
                      setCustomerCode(val);
                      setCustomerDetails(null);
                      setSelectedLineNumber(null);
                      setEnteredAccountNo('');
                      setAccountNoStatus(null);
                      setAccountNoVerified(false);
                      clearFieldError('customerCode');
                    }}
                    editable={accountType === 'NEW'}
                    placeholder={accountType === 'NEW' ? t('openAccount.enterCustomerCode') : t('openAccount.autoFilledRenewal')}
                    placeholderTextColor="#94a3b8"
                    autoCapitalize="characters"
                    style={tw`flex-1 ${accountType === 'NEW' ? 'bg-slate-50' : 'bg-slate-100'} border ${errors.customerCode ? 'border-red-400' : 'border-slate-200'
                      } rounded-xl px-3.5 py-2.5 text-sm text-slate-800`}
                  />
                  {accountType === 'NEW' && (
                    <Pressable
                      onPress={handleVerifyCustomer}
                      disabled={checkingCustomer}
                      style={tw`bg-indigo-600 px-4 py-2.5 rounded-xl flex-row items-center`}
                    >
                      {checkingCustomer ? (
                        <ActivityIndicator color="#ffffff" size="small" />
                      ) : (
                        <>
                          <Search size={15} color="#ffffff" />
                          <Text style={tw`text-white font-bold text-xs ml-1.5`}>{t('openAccount.verify')}</Text>
                        </>
                      )}
                    </Pressable>
                  )}
                </View>
                {errors.customerCode ? <Text style={tw`text-xs text-red-600 mt-1.5`}>{errors.customerCode}</Text> : null}
              </>
            )}

            {customerDetails && (
              <View style={tw`${isDirectRenewal ? '' : 'mt-3 '}p-3 rounded-xl bg-emerald-50 border border-emerald-200`}>
                <View style={tw`flex-row items-center justify-between gap-2 mb-1`}>
                  <View style={tw`flex-row items-center flex-1`}>
                    <UserCheck size={15} color="#15803d" />
                    <Text style={tw`text-sm font-bold text-emerald-800 ml-1.5 flex-shrink`} numberOfLines={1}>
                      {customerDetails.name}
                    </Text>
                  </View>
                  {customerCode ? (
                    <View style={tw`bg-emerald-700/15 border border-emerald-300 px-2 py-0.5 rounded-md`}>
                      <Text style={tw`text-[11px] font-extrabold text-emerald-800`}>
                        ID: {customerCode}
                      </Text>
                    </View>
                  ) : null}
                </View>
                {customerDetails.phone ? (
                  <Text style={tw`text-xs text-emerald-700`}>Phone: {customerDetails.phone}</Text>
                ) : null}
                {customerDetails.address ? (
                  <Text style={tw`text-xs text-emerald-700 mt-0.5`} numberOfLines={2}>
                    {customerDetails.address}
                  </Text>
                ) : null}
                <View style={tw`mt-2 pt-2 border-t border-emerald-200`}>
                  <Text style={tw`text-[11px] font-bold uppercase text-emerald-800 mb-1`}>
                    {t('openAccount.creditLimit')} (₹)
                  </Text>
                  <View style={tw`flex-row items-center gap-2`}>
                    <TextInput
                      value={creditLimitInput}
                      onChangeText={(val) => {
                        setCreditLimitInput(val);
                        setCreditLimitSavedMsg('');
                      }}
                      placeholder="Enter credit limit"
                      placeholderTextColor="#94a3b8"
                      keyboardType="numeric"
                      style={tw`flex-1 bg-white border border-emerald-300 rounded-xl px-3 py-1.5 text-sm font-bold text-slate-800`}
                    />
                    <Pressable
                      onPress={handleSaveCreditLimit}
                      disabled={savingCreditLimit}
                      style={tw`bg-emerald-700 px-3.5 py-2 rounded-xl flex-row items-center justify-center`}
                    >
                      {savingCreditLimit ? (
                        <ActivityIndicator color="#ffffff" size="small" />
                      ) : (
                        <Text style={tw`text-white font-bold text-xs`}>{t('openAccount.update')}</Text>
                      )}
                    </Pressable>
                  </View>
                  {creditLimitSavedMsg ? (
                    <Text style={tw`text-[11px] font-semibold text-emerald-700 mt-1`}>{creditLimitSavedMsg}</Text>
                  ) : null}
                </View>
              </View>
            )}
            {isDirectRenewal && errors.customerCode ? (
              <Text style={tw`text-xs text-red-600 mt-1.5`}>{errors.customerCode}</Text>
            ) : null}
          </View>

          {/* Line Selection (Locked to default line for direct Renewal) */}
          <View style={tw`bg-white rounded-2xl border ${errors.lineNumber ? 'border-red-400' : 'border-slate-200'} ${isDirectRenewal ? 'p-3 mb-2.5' : 'p-4 mb-3'}`}>
            {isDirectRenewal ? (
              <View style={tw`flex-row items-center justify-between`}>
                <Text style={tw`text-xs font-bold uppercase text-slate-500`}>
                  {t('openAccount.collectionLine')}
                </Text>
                <View style={tw`flex-row items-center gap-1.5 bg-slate-100 border border-slate-200 px-3 py-1.5 rounded-xl`}>
                  <Lock size={12} color="#64748b" />
                  <Text style={tw`text-xs font-bold text-slate-700`}>
                    {t('openAccount.linePrefix')} #{selectedLineNumber}{selectedLineObj?.lineName ? ` · ${selectedLineObj.lineName}` : ''}
                  </Text>
                </View>
              </View>
            ) : (
              <>
                <Text style={tw`text-xs font-bold uppercase text-slate-500 mb-2.5`}>
                  {t('openAccount.collectionLine')} <Text style={tw`text-red-500`}>*</Text>
                </Text>
                {loadingLines ? (
                  <ActivityIndicator color="#4f46e5" style={tw`py-2`} />
                ) : (
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={tw`gap-2`}>
                    {lines.map((line) => {
                      const selected = Number(selectedLineNumber) === Number(line.lineNumber);
                      return (
                        <Pressable
                          key={line.id || line.lineNumber}
                          onPress={() => handleSelectLine(line.lineNumber)}
                          style={[
                            tw`px-3.5 py-2 rounded-xl border ${selected ? 'bg-indigo-600 border-indigo-600' : 'bg-slate-50 border-slate-200'
                              }`,
                            lineSelectionDisabled ? { opacity: 0.45 } : null,
                          ]}
                        >
                          <Text style={tw`text-xs font-bold ${selected ? 'text-white' : 'text-slate-700'}`}>
                            {t('openAccount.linePrefix')} #{line.lineNumber} · {line.lineName}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </ScrollView>
                )}
                {lineSelectionDisabled ? (
                  <Text style={tw`text-[11px] text-slate-400 mt-1.5`}>{t('openAccount.verifyCustomerFirst')}</Text>
                ) : null}
              </>
            )}
            {errors.lineNumber ? <Text style={tw`text-xs text-red-600 mt-1.5`}>{errors.lineNumber}</Text> : null}
          </View>

          {/* Grouped Account Number & Open Date */}
          <View style={tw`bg-white rounded-2xl border border-slate-200 ${isDirectRenewal ? 'p-3 mb-2.5' : 'p-4 mb-3'}`}>
            <View style={tw`flex-row gap-2.5`}>
              <View style={tw`flex-1`}>
                <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.82} style={tw`text-xs font-bold uppercase text-slate-500 mb-1.5`}>
                  {t('openAccount.accountNumber')} <Text style={tw`text-red-500`}>*</Text>
                </Text>
                <View style={tw`flex-row items-center gap-1.5`}>
                  <TextInput
                    value={enteredAccountNo}
                    onChangeText={(val) => {
                      setEnteredAccountNo(val);
                      setAccountNoStatus(null);
                      setAccountNoVerified(false);
                      clearFieldError('enteredAccountNo');
                    }}
                    placeholder={t('openAccount.accountNoPlaceholder')}
                    placeholderTextColor="#94a3b8"
                    keyboardType="numeric"
                    maxLength={3}
                    style={tw`flex-1 bg-slate-50 border ${errors.enteredAccountNo ? 'border-red-400' : 'border-slate-200'
                      } rounded-xl px-3 py-2 text-sm text-slate-800`}
                  />
                  <Pressable
                    onPress={handleCheckAccountNo}
                    disabled={checkingAccountNo}
                    style={tw`bg-slate-800 px-2.5 py-2.5 rounded-xl flex-row items-center`}
                  >
                    {checkingAccountNo ? (
                      <ActivityIndicator color="#ffffff" size="small" />
                    ) : (
                      <Text style={tw`text-white font-bold text-[11px]`}>{t('openAccount.check')}</Text>
                    )}
                  </Pressable>
                </View>
              </View>

              <View style={tw`flex-1`}>
                <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.82} style={tw`text-xs font-bold uppercase text-slate-500 mb-1.5`}>
                  {t('openAccount.openDate')} {accountType === 'NEW' ? <Text style={tw`text-red-500`}>*</Text> : null}
                </Text>
                <View style={tw`flex-row items-center bg-slate-50 border ${errors.openDate ? 'border-red-400' : 'border-slate-200'} rounded-xl px-2.5`}>
                  <Pressable
                    onPress={() => setDatePickerVisible(true)}
                    hitSlop={8}
                    style={tw`py-2 pr-1.5`}
                  >
                    <Calendar size={16} color="#4f46e5" />
                  </Pressable>
                  <TextInput
                    value={openDate}
                    onChangeText={(val) => {
                      setOpenDate(val);
                      clearFieldError('openDate');
                    }}
                    placeholder="DD/MM/YYYY"
                    placeholderTextColor="#94a3b8"
                    keyboardType="numbers-and-punctuation"
                    maxLength={10}
                    style={tw`flex-1 py-2 text-xs text-slate-800`}
                  />
                </View>
              </View>
            </View>

            {errors.enteredAccountNo ? <Text style={tw`text-xs text-red-600 mt-1.5`}>{errors.enteredAccountNo}</Text> : null}
            {errors.openDate ? <Text style={tw`text-xs text-red-600 mt-1`}>{errors.openDate}</Text> : null}

            {accountNoStatus && (
              <View style={tw`flex-row items-center mt-2`}>
                <CheckCircle2 size={14} color={accountNoStatus.ok ? '#15803d' : '#dc2626'} />
                <Text style={tw`text-xs font-semibold ml-1.5 ${accountNoStatus.ok ? 'text-emerald-700' : 'text-red-600'}`}>
                  {accountNoStatus.message}
                </Text>
              </View>
            )}
          </View>

          {/* Financial Terms */}
          <View style={tw`bg-white rounded-2xl border border-slate-200 p-4 mb-4`}>
            <Text style={tw`text-xs font-bold uppercase text-slate-500 mb-3`}>{t('openAccount.loanTerms')}</Text>

            <View style={tw`flex-row gap-3 mb-3`}>
              <View style={tw`flex-1`}>
                <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.82} style={tw`text-xs font-semibold text-slate-600 mb-1`}>
                  {t('openAccount.loanAmount')} <Text style={tw`text-red-500`}>*</Text>
                </Text>
                <TextInput
                  value={loanAmount}
                  onChangeText={(val) => {
                    setLoanAmount(val);
                    clearFieldError('loanAmount');
                  }}
                  placeholder="0"
                  placeholderTextColor="#94a3b8"
                  keyboardType="numeric"
                  style={tw`bg-slate-50 border ${errors.loanAmount ? 'border-red-400' : 'border-slate-200'} rounded-xl px-3 py-2.5 text-sm text-slate-800`}
                />
                {errors.loanAmount ? <Text style={tw`text-[11px] text-red-600 mt-1`}>{errors.loanAmount}</Text> : null}
              </View>
              <View style={tw`flex-1`}>
                <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.82} style={tw`text-xs font-semibold text-slate-600 mb-1`}>
                  {t('openAccount.interestAmount')} <Text style={tw`text-red-500`}>*</Text>
                </Text>
                <TextInput
                  value={interestAmount}
                  onChangeText={(val) => {
                    setInterestAmount(val);
                    clearFieldError('interestAmount');
                  }}
                  placeholder="0"
                  placeholderTextColor="#94a3b8"
                  keyboardType="numeric"
                  style={tw`bg-slate-50 border ${errors.interestAmount ? 'border-red-400' : 'border-slate-200'} rounded-xl px-3 py-2.5 text-sm text-slate-800`}
                />
                {errors.interestAmount ? <Text style={tw`text-[11px] text-red-600 mt-1`}>{errors.interestAmount}</Text> : null}
              </View>
            </View>

            <View style={tw`flex-row gap-3 mb-3`}>
              <View style={tw`flex-1`}>
                <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.82} style={tw`text-xs font-semibold text-slate-600 mb-1`}>
                  {t('openAccount.processingFee')} <Text style={tw`text-red-500`}>*</Text>
                </Text>
                <TextInput
                  value={processingAmount}
                  onChangeText={(val) => {
                    setProcessingAmount(val);
                    clearFieldError('processingAmount');
                  }}
                  placeholder="0"
                  placeholderTextColor="#94a3b8"
                  keyboardType="numeric"
                  style={tw`bg-slate-50 border ${errors.processingAmount ? 'border-red-400' : 'border-slate-200'} rounded-xl px-3 py-2.5 text-sm text-slate-800`}
                />
                {errors.processingAmount ? <Text style={tw`text-[11px] text-red-600 mt-1`}>{errors.processingAmount}</Text> : null}
              </View>
              <View style={tw`flex-1`}>
                <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.82} style={tw`text-xs font-semibold text-slate-600 mb-1`}>
                  {t('openAccount.overdueDays')} <Text style={tw`text-red-500`}>*</Text>
                </Text>
                <TextInput
                  value={overDueDays}
                  onChangeText={(val) => {
                    setOverDueDays(val);
                    clearFieldError('overDueDays');
                  }}
                  placeholder="100"
                  placeholderTextColor="#94a3b8"
                  keyboardType="numeric"
                  style={tw`bg-slate-50 border ${errors.overDueDays ? 'border-red-400' : 'border-slate-200'} rounded-xl px-3 py-2.5 text-sm text-slate-800`}
                />
                {errors.overDueDays ? <Text style={tw`text-[11px] text-red-600 mt-1`}>{errors.overDueDays}</Text> : null}
              </View>
            </View>

            <View style={tw`flex-row gap-3 mb-3`}>
              <View style={tw`flex-1`}>
                <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.82} style={tw`text-xs font-semibold text-slate-600 mb-1`}>
                  {t('openAccount.noOfDues')} <Text style={tw`text-red-500`}>*</Text>
                </Text>
                <TextInput
                  value={noOfDue}
                  onChangeText={(val) => {
                    setNoOfDue(val);
                    clearFieldError('noOfDue');
                  }}
                  placeholder="100"
                  placeholderTextColor="#94a3b8"
                  keyboardType="numeric"
                  maxLength={3}
                  style={tw`bg-slate-50 border ${errors.noOfDue ? 'border-red-400' : 'border-slate-200'} rounded-xl px-3 py-2.5 text-sm text-slate-800`}
                />
                {errors.noOfDue ? <Text style={tw`text-[11px] text-red-600 mt-1`}>{errors.noOfDue}</Text> : null}
              </View>
              <View style={tw`flex-1`}>
                <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.82} style={tw`text-xs font-semibold text-slate-600 mb-1`}>
                  {t('openAccount.dueAmount')} <Text style={tw`text-red-500`}>*</Text>
                </Text>
                <TextInput
                  value={dueAmount}
                  onChangeText={(val) => {
                    setDueAmount(val);
                    clearFieldError('dueAmount');
                  }}
                  placeholder="0"
                  placeholderTextColor="#94a3b8"
                  keyboardType="numeric"
                  style={tw`bg-indigo-50 border ${errors.dueAmount ? 'border-red-400' : 'border-indigo-200'} rounded-xl px-3 py-2.5 text-sm font-bold text-indigo-800`}
                />
                {errors.dueAmount ? <Text style={tw`text-[11px] text-red-600 mt-1`}>{errors.dueAmount}</Text> : null}
              </View>
            </View>

            <Text style={tw`text-xs font-semibold text-slate-600 mb-1.5`}>{t('openAccount.loanFrequency')}</Text>
            <View style={tw`flex-row gap-2 mb-3`}>
              {loanTypeOptions.map((opt) => {
                const selected = loanType === opt;
                return (
                  <Pressable
                    key={opt}
                    onPress={() => setLoanType(opt)}
                    style={tw`flex-1 py-2.5 px-1 rounded-xl items-center border ${selected ? 'bg-indigo-600 border-indigo-600' : 'bg-slate-50 border-slate-200'
                      }`}
                  >
                    <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85} style={tw`text-xs font-bold ${selected ? 'text-white' : 'text-slate-700'}`}>
                      {t(`openAccount.${opt.toLowerCase()}`)}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {loanType === 'Weekly' && (
              <View style={tw`mb-3`}>
                <Text style={tw`text-xs font-semibold text-slate-600 mb-1.5`}>{t('openAccount.weeklyCollectionDay')}</Text>
                <View style={tw`flex-row flex-wrap gap-1.5`}>
                  {WEEKLY_DAYS.map((day) => {
                    const selected = weeklyDay === day;
                    return (
                      <Pressable
                        key={day}
                        onPress={() => setWeeklyDay(day)}
                        style={tw`px-3 py-1.5 rounded-lg border ${selected ? 'bg-indigo-600 border-indigo-600' : 'bg-slate-50 border-slate-200'
                          }`}
                      >
                        <Text style={tw`text-xs font-semibold ${selected ? 'text-white' : 'text-slate-700'}`}>
                          {t(`filterModal.${day.toLowerCase()}`)}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            )}

            <View style={tw`flex-row gap-3`}>
              <View style={tw`flex-1`}>
                <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.82} style={tw`text-xs font-semibold text-slate-600 mb-1`}>{t('openAccount.prevAccountNo')}</Text>
                <View style={tw`flex-row items-center gap-1.5`}>
                  <TextInput
                    value={previousCustomerAcNo}
                    onChangeText={(val) => {
                      setPreviousCustomerAcNo(val);
                      clearFieldError('previousCustomerAcNo');
                    }}
                    onBlur={handleVerifyPreviousAccount}
                    placeholder={t('openAccount.optional')}
                    placeholderTextColor="#94a3b8"
                    keyboardType="numeric"
                    maxLength={20}
                    style={tw`flex-1 bg-slate-50 border ${errors.previousCustomerAcNo ? 'border-red-400' : 'border-slate-200'} rounded-xl px-3 py-2.5 text-sm text-slate-800`}
                  />
                  {checkingPrevAcc ? <ActivityIndicator size="small" color="#4f46e5" /> : null}
                </View>
                {errors.previousCustomerAcNo ? <Text style={tw`text-[11px] text-red-600 mt-1`}>{errors.previousCustomerAcNo}</Text> : null}
              </View>
              <View style={tw`flex-1`}>
                <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.82} style={tw`text-xs font-semibold text-slate-600 mb-1`}>{t('openAccount.orderNo')}</Text>
                <TextInput
                  value={collectionOrderNo}
                  onChangeText={(val) => {
                    setCollectionOrderNo(val);
                    clearFieldError('collectionOrderNo');
                  }}
                  placeholder={t('openAccount.optional')}
                  placeholderTextColor="#94a3b8"
                  keyboardType="numeric"
                  maxLength={20}
                  style={tw`bg-slate-50 border ${errors.collectionOrderNo ? 'border-red-400' : 'border-slate-200'} rounded-xl px-3 py-2.5 text-sm text-slate-800`}
                />
                {errors.collectionOrderNo ? <Text style={tw`text-[11px] text-red-600 mt-1`}>{errors.collectionOrderNo}</Text> : null}
              </View>
            </View>
          </View>

          <Pressable
            onPress={handleSubmit}
            disabled={submitting}
            style={({ pressed }) => [
              tw`bg-indigo-600 rounded-2xl py-4 px-4 items-center justify-center`,
              { opacity: submitting || pressed ? 0.8 : 1 },
            ]}
          >
            {submitting ? (
              <ActivityIndicator color="#ffffff" />
            ) : (
              <Text style={tw`text-white text-base font-bold text-center`}>{t('openAccount.submit')}</Text>
            )}
          </Pressable>
        </ScrollView>
      )}

      <DatePickerModal
        visible={datePickerVisible}
        selectedDate={parseSlashDateToIso(openDate) || getLocalDateString()}
        minDate={accountType === 'RENEWAL' && closedAccountDate ? closedAccountDate : null}
        maxDate={getLocalDateString()}
        allowFuture={false}
        onSelectDate={(isoDate) => {
          setOpenDate(formatDateFull(isoDate));
          clearFieldError('openDate');
          if (accountType === 'RENEWAL' && enteredAccountNo.trim() && selectedLineNumber) {
            validateRenewalAccountAvailability(enteredAccountNo.trim(), selectedLineNumber);
          }
        }}
        onClose={() => setDatePickerVisible(false)}
        isDark={isDark}
      />
    </KeyboardAvoidingView>
  );
}
