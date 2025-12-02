import React from 'react';
import { useNavigate } from 'react-router-dom';
import { CreditCard, User, Calendar, DollarSign, Calculator, FileText, Save, ArrowLeft } from 'lucide-react';
import { FormContainer, FormSection, InputField, SelectField } from '../../components/forms';
import { accountOpenSchema } from '../../schemas/accountOpenSchema';

export default function AccountOpen() {
  const navigate = useNavigate();

  const defaultValues = {
    accountType: 'NEW',
    customerId: '',
    lineNo: '',
    openDate: '17-11-2025',
    accountNo: '',
    loanAmount: '',
    interestAmount: '',
    processingAmount: '',
    noOfDue: '',
    dueAmount: '',
    previousCustomerAcNo: '',
    collectionOrderNo: ''
  };

  const handleSubmit = (data, methods) => {
    console.log('Account Open Form Data:', data);
    alert('Account opened successfully!');
    methods.reset(defaultValues);
  };

  const handleBack = () => {
    navigate(-1);
  };

  const accountTypeOptions = [
    { value: 'NEW', label: 'NEW' },
    { value: 'EXISTING', label: 'EXISTING' },
    { value: 'RENEWAL', label: 'RENEWAL' }
  ];

  const lineOptions = [
    { value: '', label: 'Select Line' },
    { value: 'LINE1', label: 'Line 1' },
    { value: 'LINE2', label: 'Line 2' },
    { value: 'LINE3', label: 'Line 3' },
    { value: 'LINE4', label: 'Line 4' },
    { value: 'LINE5', label: 'Line 5' }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-3 sm:p-4 md:p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="bg-white rounded-xl sm:rounded-2xl shadow-sm p-3 sm:p-4 md:p-6 mb-4 sm:mb-6 border border-slate-200">
          {/* Mobile Layout (sm and below) */}
          <div className="block sm:hidden">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-3">
                <div className="bg-purple-500 p-2.5 rounded-xl flex-shrink-0">
                  <CreditCard className="text-white" size={20} />
                </div>
                <div>
                  <h1 className="text-lg font-bold text-slate-800">Account Open</h1>
                  <p className="text-slate-600 text-xs">Create new account</p>
                </div>
              </div>
              <button
                onClick={handleBack}
                className="flex items-center justify-center gap-2 px-3 py-2 rounded-xl border-2 border-slate-300 text-slate-700 font-semibold hover:bg-slate-50 transition-all duration-200 shadow-sm text-sm"
              >
                <ArrowLeft size={16} />
              </button>
            </div>
          </div>

          {/* Tablet/Desktop Layout (sm and above) */}
          <div className="hidden sm:flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="bg-purple-500 p-3 rounded-xl">
                <CreditCard className="text-white" size={28} />
              </div>
              <div>
                <h1 className="text-2xl lg:text-3xl font-bold text-slate-800">Account Opening</h1>
                <p className="text-slate-600 mt-1">Create new customer account</p>
              </div>
            </div>
            <div className="flex justify-start">
              <button
                onClick={handleBack}
                className="flex items-center gap-2 px-6 py-3 rounded-xl border-2 border-slate-300 text-slate-700 font-semibold hover:bg-slate-50 transition-all duration-200 shadow-sm"
              >
                <ArrowLeft size={18} />
                Back
              </button>
            </div>
          </div>
        </div>

        {/* Single Card Form Container */}
        <div className="bg-white rounded-xl sm:rounded-2xl shadow-sm border border-slate-200">
          <FormContainer
            defaultValues={defaultValues}
            validationSchema={accountOpenSchema}
            onSubmit={handleSubmit}
            mode="onTouched"
          >
            {/* Form Content - All fields in one card */}
            <div className="p-4 sm:p-6 md:p-8">

              {/* Form Title */}
              <div className="mb-6">
                <h2 className="text-xl font-semibold text-slate-800 mb-2">Account Details</h2>
                <p className="text-slate-600 text-sm">Fill in all the required information to open a new account</p>
              </div>

              {/* All Fields in Single Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">

                {/* Account Type */}
                <SelectField name="accountType" label="Account Type" options={accountTypeOptions} required />

                {/* Account Number */}
                <InputField name="accountNo" label="Account Number" placeholder="Enter account number" />

                {/* Line Number */}
                <SelectField name="lineNo" label="Line Number" options={lineOptions} />

                {/* Open Date */}
                <InputField name="openDate" label="Open Date" placeholder="DD-MM-YYYY" />

                {/* Customer ID */}
                <InputField name="customerId" label="Customer ID" placeholder="Enter customer ID" />

                {/* Previous Account No */}
                <InputField name="previousCustomerAcNo" label="Previous Account No" placeholder="Enter previous account" />

                {/* Loan Amount */}
                <InputField name="loanAmount" label="Loan Amount" type="number" step="0.01" placeholder="0.00" />

                {/* Interest Amount */}
                <InputField name="interestAmount" label="Interest Amount" type="number" step="0.01" placeholder="0.00" />

                {/* Processing Amount */}
                <InputField name="processingAmount" label="Processing Amount" type="number" step="0.01" placeholder="0.00" />

                {/* Number of Due */}
                <InputField name="noOfDue" label="Number of Due" type="number" placeholder="0" />

                {/* Due Amount */}
                <InputField name="dueAmount" label="Due Amount" type="number" step="0.01" placeholder="0.00" />

                {/* Collection Order No */}
                <InputField name="collectionOrderNo" label="Collection Order No" placeholder="Enter collection order" />

              </div>

              {/* Action Buttons - Mobile: Centered Full Width, Desktop: Right Aligned */}
              <div className="mt-8 sm:mt-10">
                {/* Mobile Layout */}
                <div className="block sm:hidden">
                  <button
                    type="submit"
                    className="w-full py-4 px-6 rounded-xl bg-gradient-to-r from-purple-500 to-pink-600 text-white font-semibold hover:from-purple-600 hover:to-pink-700 transition-all duration-200 shadow-lg shadow-purple-500/30 text-base"
                  >
                    <Save size={20} className="inline mr-2" />
                    Open Account
                  </button>
                </div>

                {/* Desktop Layout */}
                <div className="hidden sm:flex justify-center">
                  <button
                    type="submit"
                    className="px-8 py-3 rounded-xl bg-gradient-to-r from-purple-500 to-pink-600 text-white font-semibold hover:from-purple-600 hover:to-pink-700 transition-all duration-200 shadow-lg shadow-purple-500/30"
                  >
                    <Save size={18} className="inline mr-2" />
                    Open Account
                  </button>
                </div>
              </div>

            </div>
          </FormContainer>
        </div>
      </div>
    </div>
  );
}