import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { toast } from 'sonner';
import { Search, Edit, Lock, Calendar, Hash, CreditCard, User, Activity, AlertTriangle, CheckCircle, Save, ShieldAlert, DollarSign, Calculator, FileText } from 'lucide-react';
import { useLazySearchAccountByNumberQuery, useUpdateLoanAccountMutation } from '~services/apiSlice';
import { LineSelect } from '~components/forms';
import { isValidAccountNo, getAccountNoRangeErrorMessage } from '../../utils/accountNoValidator';
import { useAuth } from '../../authentication/AuthContext';
import { useTranslation } from 'react-i18next';

function SummaryRow({ label, value, highlight = false, alert = false, onClick = null }) {
  return (
    <div
      className={`flex flex-col gap-0.5 ${onClick ? 'cursor-pointer group select-none hover:bg-slate-50 p-1.5 rounded-lg -m-1.5 transition-all' : ''}`}
      onClick={onClick}
    >
      <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide flex items-center gap-1">
        {label}
      </span>
      <span className={`font-bold text-sm ${alert ? 'text-rose-600' : highlight ? 'text-emerald-600' : onClick ? 'text-blue-600 group-hover:text-blue-800 group-hover:underline' : 'text-slate-800'
        }`}>
        {value}
      </span>
    </div>
  );
}

export default function AccountEdit() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const { user: loggedInUser } = useAuth();

  const [triggerSearch, { isFetching: isSearching }] = useLazySearchAccountByNumberQuery();
  const [updateAccount, { isLoading: isUpdating }] = useUpdateLoanAccountMutation();

  const role = loggedInUser?.role?.toLowerCase();
  const isAuthorized = role === 'admin' || role === 'super_admin';

  // ── Search Form State ──
  const [searchLineNo, setSearchLineNo] = useState('');
  const [searchAccountNo, setSearchAccountNo] = useState('');
  const [accountDetails, setAccountDetails] = useState(null);
  const [searchError, setSearchError] = useState('');

  // ── Edit Form Fields State ──
  const [accountNo, setAccountNo] = useState('');
  const [loanAmount, setLoanAmount] = useState('');
  const [interestAmount, setInterestAmount] = useState('');
  const [noOfDue, setNoOfDue] = useState('');
  const [dueAmount, setDueAmount] = useState('');
  const [processingAmount, setProcessingAmount] = useState('');
  const [overDueDays, setOverDueDays] = useState('');
  const [previousCustomerAcNo, setPreviousCustomerAcNo] = useState('');
  const [loanType, setLoanType] = useState('Daily');
  const [weeklyDay, setWeeklyDay] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  const handleLineChange = (e) => {
    setSearchLineNo(e.target.value);
    setSearchAccountNo('');
    setAccountDetails(null);
    setSearchError('');
    clearFormFields();
  };

  const clearFormFields = () => {
    setAccountNo('');
    setLoanAmount('');
    setInterestAmount('');
    setNoOfDue('');
    setDueAmount('');
    setProcessingAmount('');
    setOverDueDays('');
    setPreviousCustomerAcNo('');
    setLoanType('Daily');
    setWeeklyDay('');
    setFieldErrors({});
  };

  const performSearch = useCallback(async (lineNo, accountNo) => {
    if (!lineNo) {
      setSearchError(t('select-line-first') || 'Select Line No first');
      return;
    }
    if (!accountNo) {
      setSearchError(t('val-acc-no-req') || 'Account Number is required');
      return;
    }

    if (!isValidAccountNo(null, accountNo)) {
      setSearchError(t('val-acc-no-range') || getAccountNoRangeErrorMessage());
      return;
    }

    try {
      setSearchError('');
      const raw = await triggerSearch({ accountNo, lineNumber: lineNo }).unwrap();
      const res = raw?.data || raw;
      if (!res || String(res.status || '').toUpperCase() !== 'ACTIVE') {
        setAccountDetails(null);
        clearFormFields();
        setSearchError('Account not active');
        toast.error('Account not active');
        return;
      }
      setAccountDetails(res);

      // Populate edit fields
      setAccountNo(res.accountNo?.toString() || '');
      setLoanAmount(res.loanAmount?.toString() || '');
      setInterestAmount(res.interestAmount?.toString() || '');
      setNoOfDue(res.noOfDue?.toString() || '');
      setDueAmount(res.dueAmount?.toString() || '');
      setProcessingAmount(res.processingAmount?.toString() || '0');
      setOverDueDays(res.overDueDays?.toString() || '100');
      setPreviousCustomerAcNo(res.previousCustomerAcNo || '');
      setLoanType(res.loanType || 'Daily');
      setWeeklyDay(res.weeklyDay || '');
      setFieldErrors({});

      toast.success(t('nearest-customer-loaded', { name: accountNo, distance: 0 }) || `Account ${accountNo} details loaded successfully!`);
    } catch (err) {
      setAccountDetails(null);
      clearFormFields();
      setSearchError(err?.data?.message || t('not-found') || 'Account not found.');
      toast.error(t('not-found') || 'Account not found.');
    }
  }, [triggerSearch, t]);

  const handleSearch = () => {
    performSearch(searchLineNo, searchAccountNo);
  };

  // Trigger search if navigating back with state
  useEffect(() => {
    if (location.state?.searchAccountNo && location.state?.searchLineNo) {
      setSearchLineNo(location.state.searchLineNo);
      setSearchAccountNo(location.state.searchAccountNo);
      performSearch(location.state.searchLineNo, location.state.searchAccountNo);

      // Clear navigation state
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [location.state, performSearch, navigate, location.pathname]);

  // Live calculations for Due Amount
  useEffect(() => {
    if (!accountDetails) return;
    const loanVal = parseFloat(loanAmount) || 0;
    const interestVal = parseFloat(interestAmount) || 0;
    const duesVal = parseInt(noOfDue, 10) || 0;

    if (duesVal > 0) {
      const calculated = Math.round((loanVal + interestVal) / duesVal).toString();
      setDueAmount(calculated);
    } else {
      setDueAmount('');
    }
  }, [loanAmount, interestAmount, noOfDue, accountDetails]);

  // Live credit limit validation
  useEffect(() => {
    if (!accountDetails) return;
    const loanVal = parseFloat(loanAmount) || 0;
    const interestVal = parseFloat(interestAmount) || 0;
    const totalVal = loanVal + interestVal;

    if (accountDetails.creditLimit && totalVal > accountDetails.creditLimit) {
      setFieldErrors(prev => ({
        ...prev,
        loanAmount: t('msg-amount-exceed-credit-limit') || 'Amount exceeds customer credit limit.'
      }));
    } else {
      setFieldErrors(prev => {
        if (prev.loanAmount === (t('msg-amount-exceed-credit-limit') || 'Amount exceeds customer credit limit.')) {
          const { loanAmount: _, ...rest } = prev;
          return rest;
        }
        return prev;
      });
    }
  }, [loanAmount, interestAmount, accountDetails, t]);

  // Save changes handler
  const handleSaveChanges = async (e) => {
    e.preventDefault();
    if (!accountDetails) return;

    if (!isAuthorized) {
      toast.error(t('admin-only-edit') || 'Only admin and superadmin are allowed to edit account details.');
      return;
    }

    if (accountDetails.status !== 'ACTIVE') {
      toast.error(t('active-only-edit') || 'Only active accounts can be edited.');
      return;
    }

    // Basic Validation
    const errors = {};
    if (!accountNo) errors.accountNo = t('val-acc-no-req') || 'Account Number is required';
    if (!loanAmount || parseFloat(loanAmount) <= 0) errors.loanAmount = t('loan-amount-greater-zero') || 'Loan Amount must be greater than 0';
    if (!interestAmount || parseFloat(interestAmount) < 0) errors.interestAmount = t('interest-amount-negative') || 'Interest Amount cannot be negative';
    if (!noOfDue || parseInt(noOfDue, 10) <= 0) errors.noOfDue = t('number-dues-greater-zero') || 'Number of Dues must be greater than 0';
    if (!dueAmount || parseFloat(dueAmount) <= 0) errors.dueAmount = t('due-amount-greater-zero') || 'Due Amount must be greater than 0';

    if (parseFloat(interestAmount) > parseFloat(loanAmount)) {
      errors.interestAmount = t('val-int-exceed-loan') || 'Interest amount cannot exceed loan amount.';
    }

    const totalVal = parseFloat(loanAmount || 0) + parseFloat(interestAmount || 0);
    if (accountDetails.creditLimit && totalVal > accountDetails.creditLimit) {
      errors.loanAmount = t('msg-amount-exceed-credit-limit') || 'Amount exceeds customer credit limit.';
    }

    if (processingAmount && parseFloat(processingAmount) < 0) {
      errors.processingAmount = t('processing-fee-negative') || 'Processing fee cannot be negative';
    }

    if (overDueDays && (parseInt(overDueDays, 10) <= 0 || isNaN(parseInt(overDueDays, 10)))) {
      errors.overDueDays = t('overdue-days-min') || 'Overdue days must be at least 1';
    }

    if (loanType === 'Weekly' && !weeklyDay) {
      errors.weeklyDay = t('select-weekly-day') || 'Please select a collection day.';
    }

    if (parseFloat(processingAmount || 0) > parseFloat(interestAmount || 0)) {
      errors.processingAmount = t('val-proc-exceed-interest') || 'Processing fee cannot exceed interest amount.';
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      toast.error(t('correct-validation-errors') || 'Please correct the validation errors.');
      return;
    }

    // Check account number range validity
    if (!isValidAccountNo(null, accountNo)) {
      setFieldErrors({ accountNo: t('val-acc-no-range') || getAccountNoRangeErrorMessage() });
      toast.error(t('val-acc-no-range-alert') || 'Account number must be between 1 and 999.');
      return;
    }

    try {
      setFieldErrors({});
      const payload = {
        id: accountDetails.id,
        accountNo,
        loanAmount: parseFloat(loanAmount),
        interestAmount: parseFloat(interestAmount),
        noOfDue: parseInt(noOfDue, 10),
        dueAmount: parseFloat(dueAmount),
        processingAmount: parseFloat(processingAmount || 0),
        overDueDays: parseInt(overDueDays || 100, 10),
        previousCustomerAcNo: previousCustomerAcNo || null,
        loanType,
        weeklyDay: loanType === 'Weekly' ? weeklyDay : null
      };

      await updateAccount(payload).unwrap();
      toast.success(t('account-updated-success') || 'Account details updated successfully!');

      // Update local state with updated fields
      setAccountDetails(prev => ({
        ...prev,
        accountNo: parseInt(accountNo, 10),
        loanAmount: parseFloat(loanAmount),
        interestAmount: parseFloat(interestAmount),
        noOfDue: parseInt(noOfDue, 10),
        dueAmount: parseFloat(dueAmount),
        processingAmount: parseFloat(processingAmount || 0),
        overDueDays: parseInt(overDueDays || 100, 10),
        previousCustomerAcNo: previousCustomerAcNo || null,
        loanType,
        weeklyDay: loanType === 'Weekly' ? weeklyDay : null
      }));
    } catch (err) {
      toast.error(err?.data?.message || t('failed-update-account') || 'Failed to update account.');
    }
  };

  const fmt = (v) => (v !== undefined && v !== null ? Number(v).toLocaleString('en-IN') : '0');

  const isActive = accountDetails?.status === 'ACTIVE';
  const showEditForm = accountDetails !== null;

  return (
    <div className="bg-gradient-to-br from-slate-50 to-slate-100 p-3 sm:p-4 md:p-6 min-h-screen">
      <div className="max-w-6xl mx-auto flex flex-col gap-4 sm:gap-6">

        {/* Header section */}
        <div className="bg-white rounded-2xl shadow-sm p-4 sm:p-5 border border-slate-200">
          <div className="flex items-center gap-3">
            <div className="bg-gradient-to-r from-purple-500 to-pink-500 p-2.5 rounded-xl text-white shadow-md shadow-purple-500/20">
              <Edit size={22} />
            </div>
            <div>
              <h1 className="text-lg sm:text-xl font-black text-slate-800 leading-tight">{t('account-edit')}</h1>
              <p className="text-slate-500 text-xs sm:text-sm">{t('account-edit-desc')}</p>
            </div>
          </div>
        </div>

        {/* Search bar section */}
        <div className="bg-white rounded-2xl shadow-sm p-5 border border-slate-200">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-slate-600 flex items-center gap-1.5">
                <Hash className="text-slate-400" size={13} />
                <span>{t('line-number')}</span>
                <span className="text-red-500">*</span>
              </label>
              <LineSelect
                value={searchLineNo}
                onChange={handleLineChange}
                placeholder={t('select-line')}
                compact
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-slate-600 flex items-center gap-1.5">
                <CreditCard className="text-slate-400" size={13} />
                <span>{t('account-number') || 'Account Number'}</span>
                <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={searchAccountNo}
                  disabled={!searchLineNo}
                  maxLength={3}
                  placeholder={searchLineNo ? t('enter-ac-number') : t('select-line-first')}
                  onChange={(e) => {
                    setSearchAccountNo(e.target.value.replace(/\D/g, ''));
                    setSearchError('');
                    setAccountDetails(null);
                    clearFormFields();
                  }}
                  onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                  className={`w-full px-3 py-2 pr-10 rounded-lg border text-slate-800 text-sm outline-none focus:ring-2 focus:border-transparent ${!searchLineNo ? 'border-slate-200 bg-slate-50 text-slate-400 cursor-not-allowed select-none' :
                      searchError ? 'border-red-300 bg-red-50 focus:ring-red-400' : 'border-slate-300 bg-white focus:ring-blue-500'
                    }`}
                />
                <button
                  type="button"
                  onClick={handleSearch}
                  disabled={isSearching || !searchLineNo}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-600 transition-colors disabled:opacity-50"
                >
                  <Search size={14} />
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={handleSearch}
              disabled={isSearching || !searchLineNo}
              className="px-5 py-2 rounded-lg bg-slate-800 hover:bg-slate-900 text-white font-bold text-sm transition-all shadow-md disabled:bg-slate-300 disabled:cursor-not-allowed cursor-pointer"
            >
              {isSearching ? t('searching') : t('search')}
            </button>
          </div>
          {searchError && <p className="text-xs text-red-500 mt-2 font-semibold flex items-center gap-1">⚠ {searchError}</p>}
        </div>

        {showEditForm ? (
          <div className="flex flex-col gap-6">

            {/* Account Info Details Card */}
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-4">
              <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-3 mb-3">
                <div className="flex items-center gap-2">
                  <h3 className="text-xs font-bold uppercase tracking-widest text-slate-400">
                    {t('account-overview')}
                  </h3>
                  <div className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${isActive
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                      : 'bg-rose-50 border-rose-200 text-rose-800'
                    }`}>
                    <Activity size={10} className={isActive ? 'text-emerald-600' : 'text-rose-600'} />
                    <span>{accountDetails.status === 'ACTIVE' ? t('active') : accountDetails.status === 'CLOSED' ? t('inactive') : accountDetails.status || t('active')}</span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-8 gap-4">
                <SummaryRow label={t('customer-name')} value={accountDetails.customerName || accountDetails.customerCode} />
                <SummaryRow label={t('id-code')} value={accountDetails.customerCode} />
                <SummaryRow label={t('mobile-number')} value={accountDetails.phone || 'N/A'} />
                <SummaryRow
                  label={t('credit-limit')}
                  value={accountDetails.creditLimit !== undefined && accountDetails.creditLimit !== null ? `₹${fmt(accountDetails.creditLimit)}` : '₹0'}
                  onClick={accountDetails.customerCode ? () => navigate(`/address/edit/${accountDetails.customerCode}`, { state: { from: '/account/edit', searchAccountNo, searchLineNo } }) : null}
                />
                <SummaryRow label={t('total-collected-label')} value={`₹${fmt((accountDetails.loanAmount ?? 0) + (accountDetails.interestAmount ?? 0))}`} />
                <SummaryRow label={t('total-paid')} value={`₹${fmt(accountDetails.paidAmount ?? 0)}`} highlight />
                <SummaryRow label={t('balance')} value={`₹${fmt(accountDetails.balanceAmount ?? 0)}`} alert={(accountDetails.balanceAmount ?? 0) > 0} />
                <SummaryRow label={t('overdue-days')} value={accountDetails.overDueDays !== undefined && accountDetails.overDueDays !== null ? `${accountDetails.overDueDays} ${t('duration-days') || 'Days'}` : `100 ${t('duration-days') || 'Days'}`} />
              </div>
            </div>

            {/* Account Edit Form */}
            <div className="w-full">
              <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
                <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 bg-slate-50/50">
                  <h3 className="font-bold text-slate-800 text-sm sm:text-base">{t('edit-account-form')}</h3>
                  {!isAuthorized && (
                    <span className="flex items-center gap-1 text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200 px-2 py-1 rounded-lg">
                      <ShieldAlert size={12} />
                      {t('view-only') || 'View Only'}
                    </span>
                  )}
                </div>

                <form onSubmit={handleSaveChanges} className="p-5 space-y-4">
                  {/* View Only Warning Banner */}
                  {!isAuthorized && (
                    <div className="bg-amber-50 border border-amber-200 rounded-xl p-3.5 flex items-start gap-2.5">
                      <ShieldAlert className="text-amber-600 mt-0.5" size={16} />
                      <div>
                        <h4 className="font-bold text-amber-800 text-xs uppercase tracking-wide">{t('privilege-restriction')}</h4>
                        <p className="text-amber-700 text-xs mt-0.5 leading-relaxed font-semibold">
                          {t('privilege-restriction-desc')}
                        </p>
                      </div>
                    </div>
                  )}

                  {!isActive && (
                    <div className="bg-rose-50 border border-rose-200 rounded-xl p-3.5 flex items-start gap-2.5">
                      <AlertTriangle className="text-rose-600 mt-0.5" size={16} />
                      <div>
                        <h4 className="font-bold text-rose-800 text-xs uppercase tracking-wide">{t('status-restriction')}</h4>
                        <p className="text-rose-700 text-xs mt-0.5 leading-relaxed font-semibold">
                          {t('status-restriction-desc')}
                        </p>
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Account Number */}
                    <div className="flex flex-col gap-1.5">
                      <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                        <CreditCard size={13} className="text-slate-400" />
                        <span>{t('account-number') || 'Account Number'}</span>
                        <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={accountNo}
                        disabled={true}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-100 text-slate-500 text-sm outline-none cursor-not-allowed select-none"
                      />
                    </div>

                    {/* Open Date (Read-Only) */}
                    <div className="flex flex-col gap-1.5">
                      <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                        <Calendar size={13} className="text-slate-400" />
                        <span>{t('open-date') || 'Open Date'}</span>
                      </label>
                      <input
                        type="text"
                        value={accountDetails.openDate ? new Date(accountDetails.openDate).toLocaleDateString('en-GB') : '-'}
                        disabled={true}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-100 text-slate-500 text-sm outline-none cursor-not-allowed select-none"
                      />
                    </div>

                    {/* Loan Frequency */}
                    <div className="flex flex-col gap-1.5">
                      <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                        <Activity size={13} className="text-slate-400" />
                        <span>{t('loan-frequency') || 'Loan Frequency'}</span>
                      </label>
                      <select
                        value={loanType}
                        onChange={(e) => {
                          setLoanType(e.target.value);
                          if (e.target.value !== 'Weekly') {
                            setFieldErrors(prev => {
                              const { weeklyDay: _, ...rest } = prev;
                              return rest;
                            });
                          }
                        }}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-slate-800 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                      >
                        <option value="Daily">Daily</option>
                        <option value="Weekly">Weekly</option>
                        <option value="Monthly">Monthly</option>
                      </select>
                    </div>

                    {loanType === 'Weekly' && (
                      <div className="flex flex-col gap-1.5">
                        <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                          <Calendar size={13} className="text-slate-400" />
                          <span>{t('collection-day') || 'Collection Day'}</span>
                          <span className="text-red-500">*</span>
                        </label>
                        <select
                          value={weeklyDay}
                          onChange={(e) => {
                            setWeeklyDay(e.target.value);
                            setFieldErrors(prev => {
                              const { weeklyDay: _, ...rest } = prev;
                              return rest;
                            });
                          }}
                          className={`w-full px-3 py-2 rounded-xl border bg-white text-slate-800 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 ${fieldErrors.weeklyDay ? 'border-rose-400' : 'border-slate-200'}`}
                        >
                          <option value="">Select Day</option>
                          {['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'].map((day) => (
                            <option key={day} value={day}>{day}</option>
                          ))}
                        </select>
                        {fieldErrors.weeklyDay && <span className="text-xs text-rose-500 font-medium">{fieldErrors.weeklyDay}</span>}
                      </div>
                    )}

                    {/* Loan Amount */}
                    <div className="flex flex-col gap-1.5">
                      <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                        <DollarSign size={13} className="text-slate-400" />
                        <span>{t('loan-amount') || 'Loan Amount'}</span>
                        <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="number"
                        value={loanAmount}
                        disabled={!isAuthorized || !isActive}
                        onKeyDown={(e) => e.key === '.' && e.preventDefault()}
                        onChange={(e) => {
                          setLoanAmount(e.target.value);
                          setFieldErrors(prev => ({ ...prev, loanAmount: null }));
                        }}
                        className={`w-full px-3 py-2 rounded-xl border text-sm outline-none transition-all ${fieldErrors.loanAmount
                            ? 'border-red-300 bg-red-50 focus:ring-2 focus:ring-red-500'
                            : 'border-slate-200 bg-slate-50 focus:ring-2 focus:ring-blue-500 focus:bg-white'
                          } disabled:opacity-60 disabled:cursor-not-allowed`}
                      />
                      {fieldErrors.loanAmount && (
                        <p className="text-xs text-red-500 font-semibold mt-0.5">⚠ {fieldErrors.loanAmount}</p>
                      )}
                    </div>

                    {/* Interest Amount */}
                    <div className="flex flex-col gap-1.5">
                      <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                        <Calculator size={13} className="text-slate-400" />
                        <span>{t('interest-amount') || 'Interest Amount'}</span>
                        <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="number"
                        value={interestAmount}
                        disabled={!isAuthorized || !isActive}
                        onKeyDown={(e) => e.key === '.' && e.preventDefault()}
                        onChange={(e) => {
                          setInterestAmount(e.target.value);
                          setFieldErrors(prev => ({ ...prev, interestAmount: null }));
                        }}
                        className={`w-full px-3 py-2 rounded-xl border text-sm outline-none transition-all ${fieldErrors.interestAmount
                            ? 'border-red-300 bg-red-50 focus:ring-2 focus:ring-red-500'
                            : 'border-slate-200 bg-slate-50 focus:ring-2 focus:ring-blue-500 focus:bg-white'
                          } disabled:opacity-60 disabled:cursor-not-allowed`}
                      />
                      {fieldErrors.interestAmount && (
                        <p className="text-xs text-red-500 font-semibold mt-0.5">⚠ {fieldErrors.interestAmount}</p>
                      )}
                    </div>

                    {/* Number of Due */}
                    <div className="flex flex-col gap-1.5">
                      <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                        <Calculator size={13} className="text-slate-400" />
                        <span>{t('number-of-due') || 'Number of Due'}</span>
                        <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="number"
                        value={noOfDue}
                        disabled={!isAuthorized || !isActive}
                        onKeyDown={(e) => e.key === '.' && e.preventDefault()}
                        onChange={(e) => {
                          setNoOfDue(e.target.value);
                          setFieldErrors(prev => ({ ...prev, noOfDue: null }));
                        }}
                        className={`w-full px-3 py-2 rounded-xl border text-sm outline-none transition-all ${fieldErrors.noOfDue
                            ? 'border-red-300 bg-red-50 focus:ring-2 focus:ring-red-500'
                            : 'border-slate-200 bg-slate-50 focus:ring-2 focus:ring-blue-500 focus:bg-white'
                          } disabled:opacity-60 disabled:cursor-not-allowed`}
                      />
                      {fieldErrors.noOfDue && (
                        <p className="text-xs text-red-500 font-semibold mt-0.5">⚠ {fieldErrors.noOfDue}</p>
                      )}
                    </div>

                    {/* Due Amount */}
                    <div className="flex flex-col gap-1.5">
                      <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                        <DollarSign size={13} className="text-slate-400" />
                        <span>{t('due-amt') || 'Due Amount'}</span>
                        <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="number"
                        value={dueAmount}
                        disabled={!isAuthorized || !isActive}
                        onKeyDown={(e) => e.key === '.' && e.preventDefault()}
                        onChange={(e) => {
                          setDueAmount(e.target.value);
                          setFieldErrors(prev => ({ ...prev, dueAmount: null }));
                        }}
                        className={`w-full px-3 py-2 rounded-xl border text-sm outline-none transition-all ${fieldErrors.dueAmount
                            ? 'border-red-300 bg-red-50 focus:ring-2 focus:ring-red-500'
                            : 'border-slate-200 bg-slate-50 focus:ring-2 focus:ring-blue-500 focus:bg-white'
                          } disabled:opacity-60 disabled:cursor-not-allowed`}
                      />
                      {fieldErrors.dueAmount && (
                        <p className="text-xs text-red-500 font-semibold mt-0.5">⚠ {fieldErrors.dueAmount}</p>
                      )}
                    </div>

                    {/* Processing Fee */}
                    <div className="flex flex-col gap-1.5">
                      <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                        <DollarSign size={13} className="text-slate-400" />
                        <span>{t('processing-amount')}</span>
                      </label>
                      <input
                        type="number"
                        value={processingAmount}
                        disabled={!isAuthorized || !isActive}
                        onKeyDown={(e) => e.key === '.' && e.preventDefault()}
                        onChange={(e) => {
                          setProcessingAmount(e.target.value);
                          setFieldErrors(prev => ({ ...prev, processingAmount: null }));
                        }}
                        className={`w-full px-3 py-2 rounded-xl border text-sm outline-none transition-all ${fieldErrors.processingAmount
                            ? 'border-red-300 bg-red-50 focus:ring-2 focus:ring-red-500'
                            : 'border-slate-200 bg-slate-50 focus:ring-2 focus:ring-blue-500 focus:bg-white'
                          } disabled:opacity-60 disabled:cursor-not-allowed`}
                      />
                      {fieldErrors.processingAmount && (
                        <p className="text-xs text-red-500 font-semibold mt-0.5">⚠ {fieldErrors.processingAmount}</p>
                      )}
                    </div>

                    {/* Overdue Days */}
                    <div className="flex flex-col gap-1.5">
                      <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                        <Calculator size={13} className="text-slate-400" />
                        <span>{t('overdue-days')}</span>
                      </label>
                      <input
                        type="number"
                        value={overDueDays}
                        disabled={!isAuthorized || !isActive}
                        onKeyDown={(e) => e.key === '.' && e.preventDefault()}
                        onChange={(e) => {
                          setOverDueDays(e.target.value);
                          setFieldErrors(prev => ({ ...prev, overDueDays: null }));
                        }}
                        className={`w-full px-3 py-2 rounded-xl border text-sm outline-none transition-all ${fieldErrors.overDueDays
                            ? 'border-red-300 bg-red-50 focus:ring-2 focus:ring-red-500'
                            : 'border-slate-200 bg-slate-50 focus:ring-2 focus:ring-blue-500 focus:bg-white'
                          } disabled:opacity-60 disabled:cursor-not-allowed`}
                      />
                      {fieldErrors.overDueDays && (
                        <p className="text-xs text-red-500 font-semibold mt-0.5">⚠ {fieldErrors.overDueDays}</p>
                      )}
                    </div>

                    {/* Previous Account No */}
                    <div className="flex flex-col gap-1.5">
                      <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                        <FileText size={13} className="text-slate-400" />
                        <span>{t('previous-account-no') || 'Previous Account No'}</span>
                      </label>
                      <input
                        type="text"
                        value={previousCustomerAcNo}
                        disabled={!isAuthorized || !isActive}
                        onChange={(e) => {
                          setPreviousCustomerAcNo(e.target.value.replace(/\D/g, ''));
                        }}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-sm outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white disabled:opacity-60 disabled:cursor-not-allowed"
                      />
                    </div>
                  </div>

                  {/* Form actions */}
                  {isAuthorized && isActive && (
                    <div className="flex justify-end gap-3 pt-4 border-t border-slate-100 mt-4">
                      <button
                        type="button"
                        onClick={() => navigate(-1)}
                        className="px-5 py-2 rounded-lg border border-slate-200 text-slate-600 font-semibold hover:bg-slate-50 text-sm transition-all cursor-pointer"
                      >
                        {t('cancel') || 'Cancel'}
                      </button>
                      <button
                        type="submit"
                        disabled={isUpdating}
                        className="flex items-center gap-2 px-6 py-2 rounded-lg bg-gradient-to-r from-purple-500 to-pink-600 text-white font-bold hover:from-purple-600 hover:to-pink-700 transition-all shadow-md shadow-purple-500/20 disabled:from-slate-300 disabled:to-slate-400 disabled:cursor-not-allowed text-sm cursor-pointer"
                      >
                        <Save size={15} />
                        {isUpdating ? (t('saving') || 'Saving...') : (t('save') || 'Save Changes')}
                      </button>
                    </div>
                  )}
                </form>
              </div>
            </div>

          </div>
        ) : (
          /* Empty Search State */
          <div className="flex flex-col items-center justify-center py-20 text-center border-2 border-dashed border-slate-200 rounded-2xl bg-white p-6">
            <div className="w-16 h-16 rounded-2xl bg-slate-50 flex items-center justify-center mb-4 border border-slate-100">
              <Edit className="text-slate-400 animate-pulse" size={26} />
            </div>
            <h4 className="font-extrabold text-slate-700 text-base">{t('select-loan-ac-edit')}</h4>
            <p className="text-xs text-slate-400 mt-1 max-w-sm leading-relaxed font-semibold">
              {t('select-loan-ac-edit-desc')}
            </p>
          </div>
        )}

      </div>
    </div>
  );
}
