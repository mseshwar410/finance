import React, { useState, useEffect, useMemo } from 'react';
import { useForm, FormProvider } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { toast } from 'sonner';
import { Plus, Settings, RefreshCw, Search, AlertCircle, HelpCircle, ToggleLeft, ToggleRight, Layers, Save, CheckCircle2 } from 'lucide-react';
import { useGetExpenseMastersQuery, useCreateExpenseMasterMutation, useUpdateExpenseMasterMutation, useGetLinesQuery } from '~services/apiSlice';
import { LineSelect, InputField } from '~components/forms';
import { getExpenseMasterSchema } from '~src/schemas/expenseMasterSchema';
import { useLanguage } from '../../contexts/LanguageContext';

const defaultValues = {
  lineNumber: '',
  expenseName: '',
  status: 'ACTIVE'
};

export default function ExpenseMaster() {
  const { t } = useLanguage();
  const [searchQuery, setSearchQuery] = useState('');
  const [statusUpdatingId, setStatusUpdatingId] = useState(null);
  
  // API Queries and Mutations
  const { data: dbLines } = useGetLinesQuery();
  const { data: expensesList, isLoading: isExpensesLoading, refetch } = useGetExpenseMastersQuery();
  const [createExpense, { isLoading: isCreating }] = useCreateExpenseMasterMutation();
  const [updateExpense, { isLoading: isUpdating }] = useUpdateExpenseMasterMutation();

  const schema = useMemo(() => getExpenseMasterSchema(t), [t]);

  // Setup Form
  const methods = useForm({
    resolver: yupResolver(schema),
    defaultValues
  });

  const { reset, setValue, handleSubmit, formState: { errors } } = methods;

  // Map lines to lineNames for easy rendering
  const linesList = dbLines?.data || dbLines || [];
  const lineLookup = useMemo(() => {
    const map = {};
    if (Array.isArray(linesList)) {
      linesList.forEach(line => {
        map[line.lineNumber] = line.lineName;
      });
    }
    return map;
  }, [linesList]);

  // Handle Form Submission (Create)
  const onSubmit = async (data) => {
    try {
      const payload = {
        lineNumber: Number(data.lineNumber),
        expenseName: data.expenseName.trim(),
        status: 'ACTIVE'
      };

      await createExpense(payload).unwrap();
      toast.success(t('msg-expense-created'));
      reset(defaultValues);
    } catch (err) {
      console.error(err);
      const msg = err?.data?.message || err.message || t('failed-create-expense');
      toast.error(msg);
    }
  };

  // Toggle status directly from table
  const handleToggleStatus = async (expense) => {
    try {
      setStatusUpdatingId(expense.id);
      const newStatus = expense.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
      await updateExpense({
        id: expense.id,
        body: { status: newStatus }
      }).unwrap();
      
      // Wait for refetch to complete so we have fresh data in the cache before clearing loading state
      await refetch();
      
      toast.success(`${t('msg-status-updated')} (${newStatus})`);
    } catch (err) {
      console.error(err);
      toast.error(t('failed-update-status'));
    } finally {
      setStatusUpdatingId(null);
    }
  };

  // Normalize expenses list
  const expenses = expensesList?.data || expensesList || [];

  // Filtered expenses based on search query
  const filteredExpenses = useMemo(() => {
    if (!searchQuery) return expenses;
    const query = searchQuery.toLowerCase();
    return expenses.filter(exp => 
      exp.expenseName.toLowerCase().includes(query) ||
      String(exp.lineNumber).includes(query) ||
      (lineLookup[exp.lineNumber] && lineLookup[exp.lineNumber].toLowerCase().includes(query))
    );
  }, [expenses, searchQuery, lineLookup]);

  return (
    <div className="bg-gradient-to-br from-slate-50 to-slate-100 p-3 sm:p-4 md:p-6 min-h-screen">
      <div className="max-w-7xl mx-auto flex flex-col gap-4 sm:gap-6">
        
        {/* Header Bar */}
        <div className="bg-white rounded-2xl shadow-sm p-4 border border-slate-200">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="bg-gradient-to-tr from-indigo-500 to-purple-600 p-2.5 rounded-xl text-white shadow-md shadow-indigo-500/20">
                <Settings size={22} className="animate-spin-slow" />
              </div>
              <div>
                <h1 className="text-lg sm:text-xl font-black text-slate-800 leading-tight">{t('expense-master')}</h1>
                <p className="text-slate-500 text-xs sm:text-sm">{t('manage-lines-expenses')}</p>
              </div>
            </div>
            <button
              onClick={() => refetch()}
              className="flex items-center justify-center gap-1.5 px-4 py-2 border border-slate-200 rounded-xl text-slate-700 hover:bg-slate-50 transition-all font-semibold text-xs sm:text-sm shadow-sm cursor-pointer self-start sm:self-auto"
            >
              <RefreshCw size={14} />
              {t('reload') || 'Reload List'}
            </button>
          </div>
        </div>

        {/* Main Workspace Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* Create/Edit Form Panel */}
          <div className="lg:col-span-4">
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden sticky top-6">
              
              {/* Form Title Header */}
              <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 bg-slate-50/50">
                <div className="flex items-center gap-2">
                  <div className="p-2 rounded-lg text-white bg-indigo-500">
                    <Plus size={16} />
                  </div>
                  <h2 className="text-sm sm:text-base font-bold text-slate-800">
                    {t('add-expense')}
                  </h2>
                </div>
              </div>

              {/* Form Body */}
              <FormProvider {...methods}>
                <form onSubmit={handleSubmit(onSubmit)} className="p-5 flex flex-col gap-4">
                  
                  {/* Line Number Selection FIRST */}
                  <LineSelect
                    name="lineNumber"
                    label={t('line-number')}
                    placeholder={t('select-line')}
                    required
                  />

                  {/* Expense Name SECOND */}
                  <InputField
                    name="expenseName"
                    label={t('expense-name')}
                    placeholder={t('expense-name-placeholder')}
                    required
                  />

                  {/* Submit Button */}
                  <div className="flex gap-3 mt-2 border-t border-slate-100 pt-4">
                    <button
                      type="submit"
                      disabled={isCreating}
                      className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-white font-bold transition-all shadow-md text-xs sm:text-sm cursor-pointer bg-gradient-to-r from-indigo-500 to-purple-600 shadow-indigo-500/20 hover:from-indigo-600 hover:to-purple-700"
                    >
                      <Save size={16} />
                      {isCreating ? t('saving') : t('save')}
                    </button>
                  </div>
                </form>
              </FormProvider>

            </div>
          </div>

          {/* List/Table Panel */}
          <div className="lg:col-span-8 flex flex-col gap-4">
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden flex flex-col">
              
              {/* List Header and Search */}
              <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50/20">
                <div className="flex items-center gap-2.5">
                  <div className="bg-slate-100 p-2 rounded-xl text-slate-600">
                    <Layers size={18} />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-800">{t('configurations')}</h3>
                    <p className="text-slate-400 text-xs">{t('manage-expense-desc')}</p>
                  </div>
                </div>

                {/* Quick Search */}
                <div className="relative max-w-xs w-full">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
                    <Search size={16} />
                  </span>
                  <input
                    type="text"
                    placeholder={t('search-expenses')}
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-xl text-xs sm:text-sm focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all text-slate-700"
                  />
                </div>
              </div>

              {/* Table Content */}
              <div className="overflow-x-auto">
                {isExpensesLoading ? (
                  <div className="p-8 text-center text-slate-500 flex flex-col items-center justify-center gap-2">
                    <RefreshCw className="animate-spin text-indigo-500" size={24} />
                    <span className="text-sm font-medium">{t('loading-configurations')}</span>
                  </div>
                ) : filteredExpenses.length === 0 ? (
                  <div className="p-12 text-center text-slate-500 flex flex-col items-center justify-center gap-3">
                    <div className="text-5xl">💸</div>
                    <h4 className="text-sm font-bold text-slate-700">{t('no-expense-found')}</h4>
                    <p className="text-xs text-slate-400 max-w-xs">
                      {searchQuery ? t('no-match-search') : t('get-started-expense')}
                    </p>
                  </div>
                ) : (
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 text-[11px] sm:text-xs font-bold text-slate-500 uppercase border-b border-slate-100">
                        <th className="py-3.5 px-4 sm:px-6">{t('sno') || 'S.No'}</th>
                        <th className="py-3.5 px-4 sm:px-6">{t('line-info')}</th>
                        <th className="py-3.5 px-4 sm:px-6">{t('expense-name')}</th>
                        <th className="py-3.5 px-4 sm:px-6">{t('created-date')}</th>
                        <th className="py-3.5 px-4 sm:px-6 text-center">{t('status')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredExpenses.map((expense, index) => {
                        const lineName = lineLookup[expense.lineNumber] || `Line ${expense.lineNumber}`;
                        const isActive = expense.status === 'ACTIVE';
                        return (
                          <tr 
                            key={expense.id}
                            className="hover:bg-slate-50/50 transition-colors text-xs sm:text-sm"
                          >
                            <td className="py-3.5 px-4 sm:px-6 font-semibold text-slate-400">
                              {index + 1}
                            </td>
                            <td className="py-3.5 px-4 sm:px-6">
                              <div className="flex flex-col">
                                <span className="font-bold text-slate-800">{t('line-number-format', { lineNumber: expense.lineNumber })}</span>
                                <span className="text-slate-400 text-[10px] sm:text-xs font-medium">{lineName}</span>
                              </div>
                            </td>
                            <td className="py-3.5 px-4 sm:px-6 font-semibold text-slate-700">
                              {expense.expenseName}
                            </td>
                            <td className="py-3.5 px-4 sm:px-6 font-medium text-slate-500">
                              {expense.createdAt ? new Date(expense.createdAt).toLocaleDateString('en-GB') : 'N/A'}
                            </td>
                            <td className="py-3.5 px-4 sm:px-6 text-center">
                              <button
                                onClick={() => handleToggleStatus(expense)}
                                disabled={statusUpdatingId === expense.id}
                                className={`inline-flex items-center justify-center gap-1.5 w-[96px] py-1 rounded-full text-[10px] sm:text-xs font-bold uppercase transition-all shadow-sm cursor-pointer ${
                                  statusUpdatingId === expense.id
                                    ? 'bg-slate-50 text-slate-500 border border-slate-200 cursor-wait'
                                    : isActive
                                    ? 'bg-green-50 text-green-700 border border-green-200/50 hover:bg-green-100'
                                    : 'bg-rose-50 text-rose-700 border border-rose-200/50 hover:bg-rose-100'
                                }`}
                              >
                                {statusUpdatingId === expense.id ? (
                                  <RefreshCw className="animate-spin text-slate-500 flex-shrink-0" size={10} />
                                ) : (
                                  <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${isActive ? 'bg-green-500' : 'bg-rose-500'}`}></span>
                                )}
                                <span>
                                  {statusUpdatingId === expense.id ? t('loading') : isActive ? t('active') : t('inactive')}
                                </span>
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </div>

            </div>
          </div>

        </div>

      </div>
    </div>
  );
}
