import React, { useState, useEffect, useMemo } from 'react';
import { toast } from 'sonner';
import { Calendar, Clock, Plus, Trash2, Edit2, RefreshCw, TrendingUp, TrendingDown, DollarSign, AlertCircle } from 'lucide-react';
import dayjs from 'dayjs';
import { useGetLinesQuery, useGetUsersQuery, useGetExpenseMastersQuery, useGetVouchersQuery, useCreateVoucherMutation, useUpdateVoucherMutation, useDeleteVoucherMutation } from '~services/apiSlice';

export default function VoucherPage() {
  // --- Local State for Form ---
  const [editingId, setEditingId] = useState(null);
  const [voucherType, setVoucherType] = useState('RECEIPT');
  const [category, setCategory] = useState('');
  const [voucherDate, setVoucherDate] = useState(dayjs().format('YYYY-MM-DD'));
  const [amount, setAmount] = useState('');
  const [remarks, setRemarks] = useState('');
  
  // Dependent fields
  const [lineNumber, setLineNumber] = useState('');
  const [employeeId, setEmployeeId] = useState('');
  const [expenseId, setExpenseId] = useState('');



  // --- API Queries & Mutations ---
  const { data: linesData, isLoading: isLoadingLines } = useGetLinesQuery();
  const { data: usersData, isLoading: isLoadingUsers } = useGetUsersQuery();
  const { data: expensesData, isLoading: isLoadingExpenses } = useGetExpenseMastersQuery();

  // Query only today's vouchers for the quick entry list
  const todayStr = useMemo(() => dayjs().format('YYYY-MM-DD'), []);
  const voucherParams = useMemo(() => {
    return {
      dateFrom: todayStr,
      dateTo: todayStr
    };
  }, [todayStr]);

  const { data: vouchersData, isLoading: isLoadingVouchers } = useGetVouchersQuery(voucherParams);
  
  const [createVoucher, { isLoading: isCreating }] = useCreateVoucherMutation();
  const [updateVoucher, { isLoading: isUpdating }] = useUpdateVoucherMutation();
  const [deleteVoucher] = useDeleteVoucherMutation();

  // --- Category Options Mapping ---
  const paymentCategories = [
    { value: 'LINE_VOUCHER', label: 'Line Voucher' },
    { value: 'EMPLOYEE_VOUCHER', label: 'Employee Voucher' },
    { value: 'EXPENSE_VOUCHER', label: 'Expense Voucher' },
    { value: 'LINE_MINUS_VOUCHER', label: 'Line Minus Voucher' },
    { value: 'LINE_RETURN_VOUCHER', label: 'Line Return Voucher' }
  ];

  const receiptCategories = [
    { value: 'LINE_INVESTMENT_VOUCHER', label: 'Line Investment Voucher' },
    { value: 'LINE_VOUCHER', label: 'Line Voucher' },
    { value: 'EMPLOYEE_VOUCHER', label: 'Employee Voucher' },
    { value: 'LINE_PLUS_VOUCHER', label: 'Line Plus Voucher' }
  ];

  const categoriesForType = useMemo(() => {
    return voucherType === 'RECEIPT' ? receiptCategories : paymentCategories;
  }, [voucherType]);

  // Reset dependent fields when Voucher Type changes
  useEffect(() => {
    setCategory('');
    resetDependentFields();
  }, [voucherType]);

  // Reset dependent fields when Category changes
  useEffect(() => {
    resetDependentFields();
  }, [category]);

  // Reset dependent expense/customer IDs when lineNumber changes
  useEffect(() => {
    setExpenseId('');
  }, [lineNumber]);

  const resetDependentFields = () => {
    setLineNumber('');
    setEmployeeId('');
    setExpenseId('');
  };

  // --- Dynamic Visibility Checks ---
  const showLineField = useMemo(() => {
    const lineCategories = [
      'LINE_VOUCHER',
      'LINE_RETURN_VOUCHER',
      'LINE_MINUS_VOUCHER',
      'LINE_INVESTMENT_VOUCHER',
      'LINE_PLUS_VOUCHER',
      'EXPENSE_VOUCHER'
    ];
    return lineCategories.includes(category);
  }, [category]);

  const showEmployeeField = useMemo(() => {
    const employeeCategories = [
      'EMPLOYEE_VOUCHER',
      'LINE_VOUCHER',
      'LINE_RETURN_VOUCHER',
      'LINE_INVESTMENT_VOUCHER'
    ];
    return employeeCategories.includes(category);
  }, [category]);

  const showExpenseField = useMemo(() => {
    return category === 'EXPENSE_VOUCHER';
  }, [category]);

  // --- Parse Dropdown Options ---
  const lineOptions = useMemo(() => {
    const raw = linesData?.data || linesData;
    return Array.isArray(raw) ? raw : [];
  }, [linesData]);

  const activeEmployees = useMemo(() => {
    const raw = usersData?.data || usersData;
    return Array.isArray(raw) ? raw.filter(u => u.status === 'ACTIVE') : [];
  }, [usersData]);

  const activeExpenses = useMemo(() => {
    const raw = expensesData?.data || expensesData;
    if (!Array.isArray(raw)) return [];
    let list = raw.filter(e => e.status === 'ACTIVE');
    if (lineNumber) {
      list = list.filter(e => e.lineNumber === parseInt(lineNumber, 10));
    }
    return list;
  }, [expensesData, lineNumber]);

  const vouchersList = useMemo(() => {
    const raw = vouchersData?.data || vouchersData;
    return Array.isArray(raw) ? raw : [];
  }, [vouchersData]);

  // --- Form Handlers ---
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!category) {
      toast.error('Please select a category');
      return;
    }

    if (dayjs(voucherDate).isAfter(dayjs(), 'day')) {
      toast.error('Voucher date cannot be in the future');
      return;
    }

    if (!amount || isNaN(amount) || parseFloat(amount) <= 0) {
      toast.error('Please enter a valid positive amount');
      return;
    }

    const payload = {
      voucherType,
      category,
      voucherDate,
      amount: parseFloat(amount),
      remarks: remarks || null,
      lineNumber: showLineField && lineNumber ? parseInt(lineNumber, 10) : null,
      employeeId: showEmployeeField && employeeId ? parseInt(employeeId, 10) : null,
      expenseId: showExpenseField && expenseId ? parseInt(expenseId, 10) : null
    };

    try {
      if (editingId) {
        await updateVoucher({ id: editingId, body: payload }).unwrap();
        toast.success('Voucher updated successfully!');
      } else {
        await createVoucher(payload).unwrap();
        toast.success('Voucher created successfully!');
      }
      resetForm();
    } catch (err) {
      console.error(err);
      toast.error(err?.data?.message || 'Failed to save voucher');
    }
  };

  const handleEdit = (v) => {
    setEditingId(v.id);
    setVoucherType(v.voucherType);
    // Timeout to prevent category auto-resetting values
    setTimeout(() => {
      setCategory(v.category);
      setVoucherDate(dayjs(v.voucherDate).format('YYYY-MM-DD'));
      setAmount(String(v.amount));
      setRemarks(v.remarks || '');
      setLineNumber(v.lineNumber ? String(v.lineNumber) : '');
      setEmployeeId(v.employeeId ? String(v.employeeId) : '');
      setExpenseId(v.expenseId ? String(v.expenseId) : '');
    }, 50);
  };

  const handleDelete = async (id) => {
    if (!confirm('Are you sure you want to delete this voucher?')) return;
    try {
      await deleteVoucher(id).unwrap();
      toast.success('Voucher deleted successfully!');
    } catch (err) {
      console.error(err);
      toast.error('Failed to delete voucher');
    }
  };

  const resetForm = () => {
    setEditingId(null);
    setVoucherType('RECEIPT');
    setCategory('');
    setVoucherDate(dayjs().format('YYYY-MM-DD'));
    setAmount('');
    setRemarks('');
    resetDependentFields();
  };



  // Helper formatting
  const formatAmount = (val) => {
    return Number(val).toLocaleString('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 2
    });
  };

  const formatCategoryLabel = (cat) => {
    return cat.replace(/_/g, ' ');
  };

  return (
    <div className="bg-slate-50 min-h-screen p-4 sm:p-6 lg:p-8 font-sans">
      <div className="max-w-7xl mx-auto space-y-6">
        
        {/* Header section */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">Voucher Entry</h1>
            <p className="text-slate-500 text-sm">Manage receipts, payments, employee bonuses, expenses, and investment logs</p>
          </div>
          <button 
            onClick={() => refetchVouchers()}
            className="flex items-center gap-1.5 px-4 py-2 bg-white border border-slate-200 rounded-xl text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors shadow-2xs cursor-pointer"
          >
            <RefreshCw size={14} className="text-slate-500" />
            Refresh
          </button>
        </div>

        {/* Dashboard split layout */}
        <div className={vouchersList.length > 0 ? "grid grid-cols-1 lg:grid-cols-12 gap-6 items-start" : "max-w-xl mx-auto"}>
          
          {/* LEFT COLUMN: Form Container */}
          <div className={`${vouchersList.length > 0 ? "lg:col-span-5" : ""} bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden`}>
            <div className="p-5 border-b border-slate-200 bg-slate-50/70">
              <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                <span className={`w-2 h-2 rounded-full ${editingId ? 'bg-amber-500' : 'bg-blue-600'}`}></span>
                {editingId ? 'Edit Voucher' : 'Create Voucher Entry'}
              </h2>
              <p className="text-xs text-slate-500 mt-1">Specify transaction context and amount details</p>
            </div>

            <form onSubmit={handleSubmit} className="p-5 space-y-4">
              
              {/* Voucher Type selection */}
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide mb-1.5">Voucher Type</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setVoucherType('RECEIPT')}
                    className={`py-2 px-4 rounded-xl border text-sm font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
                      voucherType === 'RECEIPT'
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-700 shadow-3xs'
                        : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <TrendingUp size={16} />
                    Receipt
                  </button>
                  <button
                    type="button"
                    onClick={() => setVoucherType('PAYMENT')}
                    className={`py-2 px-4 rounded-xl border text-sm font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
                      voucherType === 'PAYMENT'
                        ? 'bg-rose-50 border-rose-200 text-rose-700 shadow-3xs'
                        : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <TrendingDown size={16} />
                    Payment
                  </button>
                </div>
              </div>

              {/* Category selector */}
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide mb-1.5">Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  required
                  className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-sm font-medium text-slate-700 bg-white"
                >
                  <option value="">Select Category</option>
                  {categoriesForType.map((cat) => (
                    <option key={cat.value} value={cat.value}>
                      {cat.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Line selection field */}
              {showLineField && (
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide mb-1.5">Line Number</label>
                  <select
                    value={lineNumber}
                    onChange={(e) => setLineNumber(e.target.value)}
                    required
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-sm font-medium text-slate-700 bg-white"
                  >
                    <option value="">Select Line</option>
                    {lineOptions.map((opt) => (
                      <option key={opt.id} value={opt.lineNumber}>
                        {opt.lineName} ({opt.lineNumber})
                      </option>
                    ))}
                  </select>
                </div>
              )}



              {/* Employee selection field */}
              {showEmployeeField && (
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide mb-1.5">Employee</label>
                  <select
                    value={employeeId}
                    onChange={(e) => setEmployeeId(e.target.value)}
                    required
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-sm font-medium text-slate-700 bg-white"
                  >
                    <option value="">Select Employee</option>
                    {activeEmployees.map((emp) => (
                      <option key={emp.id} value={emp.id}>
                        {emp.name} ({emp.role?.name || 'Staff'})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Expense selection field */}
              {showExpenseField && (
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide mb-1.5">Expense Master</label>
                  <select
                    value={expenseId}
                    onChange={(e) => setExpenseId(e.target.value)}
                    required
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-sm font-medium text-slate-700 bg-white"
                  >
                    <option value="">Select Expense Type</option>
                    {activeExpenses.map((exp) => (
                      <option key={exp.id} value={exp.id}>
                        {exp.expenseName}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Date Input */}
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide mb-1.5 flex items-center gap-1">
                  <Calendar size={12} className="text-slate-400" /> Date
                </label>
                <div className="relative w-full h-[42px] px-3.5 border border-slate-200 rounded-xl bg-white flex items-center justify-between focus-within:ring-2 focus-within:ring-blue-500/20 focus-within:border-blue-500">
                  <span className="text-sm font-medium text-slate-700 tabular-nums">
                    {voucherDate ? dayjs(voucherDate, 'YYYY-MM-DD').format('DD-MM-YYYY') : 'DD-MM-YYYY'}
                  </span>
                  <Calendar size={15} className="text-slate-400 shrink-0" />
                  <input
                    type="date"
                    value={voucherDate}
                    onChange={(e) => {
                      if (e.target.value) setVoucherDate(e.target.value);
                    }}
                    max={dayjs().format('YYYY-MM-DD')}
                    required
                    aria-label="Date"
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  />
                </div>
              </div>

              {/* Amount input */}
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide mb-1.5 flex items-center gap-1">
                  <DollarSign size={12} className="text-slate-400" /> Amount (INR)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="0.00"
                  required
                  className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-sm font-bold text-slate-800 bg-white"
                />
              </div>

              {/* Remarks */}
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide mb-1.5">Remarks / Details</label>
                <textarea
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  placeholder="Describe the purpose of this voucher entry..."
                  rows={3}
                  className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-sm font-medium text-slate-700 bg-white"
                />
              </div>

              {/* Submit Buttons */}
              <div className="flex gap-2.5 pt-3">
                <button
                  type="submit"
                  disabled={isCreating || isUpdating}
                  className="flex-1 py-3 px-4 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-sm font-bold transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <Plus size={16} />
                  {editingId ? 'Update Entry' : 'Create Entry'}
                </button>
                {editingId && (
                  <button
                    type="button"
                    onClick={resetForm}
                    className="py-3 px-4 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl text-sm font-semibold transition-all cursor-pointer"
                  >
                    Cancel
                  </button>
                )}
              </div>

            </form>
          </div>

          {vouchersList.length > 0 && (
            /* RIGHT COLUMN: Table Log */
            <div className="lg:col-span-7 space-y-4">
              
              {/* List / Table Container */}
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="p-4 border-b border-slate-200 bg-slate-50/70 flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-slate-800">Today's Vouchers</h3>
                    <p className="text-[10px] text-slate-500 mt-0.5">Showing vouchers submitted today</p>
                  </div>
                  <span className="text-[10px] px-2 py-0.5 bg-slate-200 text-slate-700 font-bold rounded-full">
                    {vouchersList.length} entries
                  </span>
                </div>

                {isLoadingVouchers ? (
                  <div className="p-8 text-center text-slate-500 text-sm">Loading ledger...</div>
                ) : vouchersList.length === 0 ? (
                  <div className="p-8 text-center text-slate-400 text-xs font-semibold">No vouchers submitted today.</div>
                ) : (
                  <>
                    {/* Mobile Card/Row View (No horizontal scroll) */}
                    <div className="block md:hidden divide-y divide-slate-100">
                      {vouchersList.map((v) => (
                        <div key={v.id} className="p-3.5 space-y-2 hover:bg-slate-50/60 transition-colors">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0 flex-1 space-y-1">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                  v.voucherType === 'RECEIPT'
                                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-100'
                                    : 'bg-rose-50 text-rose-700 border border-rose-100'
                                }`}>
                                  {v.voucherType}
                                </span>
                                <span className="text-[11px] font-semibold text-slate-500">
                                  {dayjs(v.voucherDate).format('DD/MM/YYYY')}
                                </span>
                              </div>
                              <p className="text-xs font-bold text-slate-800 truncate">
                                {formatCategoryLabel(v.category)}
                              </p>
                            </div>
                            <span className="text-sm font-extrabold text-slate-900 font-mono shrink-0">
                              {formatAmount(v.amount)}
                            </span>
                          </div>

                          <div className="flex items-end justify-between gap-2 pt-1">
                            <div className="min-w-0 flex-1 space-y-0.5">
                              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px]">
                                {v.lineNumber && (
                                  <span className="font-bold text-slate-600">Line: {v.lineNumber}</span>
                                )}
                                {v.employee && (
                                  <span className="text-amber-700 font-semibold">Emp: {v.employee.name}</span>
                                )}
                                {v.expense && (
                                  <span className="text-purple-700 font-semibold">Exp: {v.expense.expenseName}</span>
                                )}
                              </div>
                              {v.remarks && (
                                <p className="text-[11px] text-slate-400 italic truncate" title={v.remarks}>
                                  "{v.remarks}"
                                </p>
                              )}
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => handleEdit(v)}
                                className="p-2 text-slate-600 hover:text-blue-600 bg-slate-50 hover:bg-blue-50 border border-slate-200 rounded-lg transition-all cursor-pointer"
                                title="Edit Entry"
                                aria-label="Edit Entry"
                              >
                                <Edit2 size={14} />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDelete(v.id)}
                                className="p-2 text-slate-600 hover:text-rose-600 bg-slate-50 hover:bg-rose-50 border border-slate-200 rounded-lg transition-all cursor-pointer"
                                title="Delete Entry"
                                aria-label="Delete Entry"
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Desktop Table View */}
                    <div className="hidden md:block overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-b border-slate-200 bg-slate-50 text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                            <th className="py-3 px-4">Date</th>
                            <th className="py-3 px-4">Type</th>
                            <th className="py-3 px-4">Category</th>
                            <th className="py-3 px-4">Details</th>
                            <th className="py-3 px-4 text-right">Amount</th>
                            <th className="py-3 px-4 text-center">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-xs text-slate-700">
                          {vouchersList.map((v) => (
                            <tr key={v.id} className="hover:bg-slate-50/50 transition-colors">
                              <td className="py-3.5 px-4 font-semibold whitespace-nowrap text-slate-700">
                                {dayjs(v.voucherDate).format('DD/MM/YYYY')}
                              </td>
                              <td className="py-3.5 px-4 whitespace-nowrap">
                                <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                                  v.voucherType === 'RECEIPT'
                                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-100'
                                    : 'bg-rose-50 text-rose-700 border border-rose-100'
                                }`}>
                                  {v.voucherType}
                                </span>
                              </td>
                              <td className="py-3.5 px-4 font-semibold whitespace-nowrap">
                                {formatCategoryLabel(v.category)}
                              </td>
                              <td className="py-3.5 px-4 max-w-[200px] truncate">
                                <div className="space-y-0.5">
                                  {v.lineNumber && (
                                    <div className="text-[10px] font-bold text-slate-600">Line: {v.lineNumber}</div>
                                  )}
                                  {v.employee && (
                                    <div className="text-[10px] text-amber-700 font-semibold">
                                      Emp: {v.employee.name}
                                    </div>
                                  )}
                                  {v.expense && (
                                    <div className="text-[10px] text-purple-700 font-semibold">
                                      Exp: {v.expense.expenseName}
                                    </div>
                                  )}
                                  {v.remarks && (
                                    <div className="text-[9px] text-slate-400 italic" title={v.remarks}>
                                      "{v.remarks}"
                                    </div>
                                  )}
                                </div>
                              </td>
                              <td className="py-3.5 px-4 text-right font-extrabold text-slate-900 font-mono">
                                {formatAmount(v.amount)}
                              </td>
                              <td className="py-3.5 px-4">
                                <div className="flex items-center justify-center gap-1">
                                  <button
                                    onClick={() => handleEdit(v)}
                                    className="p-1 text-slate-500 hover:text-blue-600 hover:bg-slate-100 rounded transition-all cursor-pointer"
                                    title="Edit Entry"
                                  >
                                    <Edit2 size={13} />
                                  </button>
                                  <button
                                    onClick={() => handleDelete(v.id)}
                                    className="p-1 text-slate-500 hover:text-rose-600 hover:bg-slate-100 rounded transition-all cursor-pointer"
                                    title="Delete Entry"
                                  >
                                    <Trash2 size={13} />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </>
                )}
              </div>

            </div>
          )}

        </div>

      </div>
    </div>
  );
}
