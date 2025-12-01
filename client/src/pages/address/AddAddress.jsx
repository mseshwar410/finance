import React from 'react';
import { User, MapPin, Phone, CreditCard, Building2, FileText, Save, ArrowLeft, CheckCircle2 } from 'lucide-react';
import { FormContainer, FormSection, InputField, SelectField, TextAreaField } from '../../components/forms';
import { addressSchema } from '../../schemas/addressSchema';

const defaultValues = {
  title: '',
  middleName: '',
  surname: '',
  fatherTitle: '',
  dob: '',
  aadhaar: '',
  address: '',
  area: '',
  district: '',
  state: '',
  city: '',
  taluk: '',
  pincode: '',
  mobileNumber: '',
  phoneNumber: '',
  faxNumber: '',
  idProof1: '',
  idProof2: '',
  addressProof1: '',
  addressProof2: '',
  shopType: '',
  shopName: '',
  custId: '',
  creditLimit: '',
  intByCustomer: '',
  intByEmployee: ''
};

const handleSubmit = (data, methods) => {
  console.log('Form submitted:', data);
  alert('Address saved successfully!');
};

const handleBack = () => {
  window.history.back();
};

export default function AddAddress() {
  const titleOptions = [
    { value: 'Mr', label: 'Mr' },
    { value: 'Mrs', label: 'Mrs' },
    { value: 'Ms', label: 'Ms' },
    { value: 'Dr', label: 'Dr' }
  ];

  const fatherTitleOptions = [
    { value: 'Mr', label: 'Mr' },
    { value: 'Late', label: 'Late' }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-3 sm:p-4 md:p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="bg-white rounded-xl sm:rounded-2xl shadow-sm p-3 sm:p-4 md:p-6 mb-4 sm:mb-6 border border-slate-200">
          {/* Mobile Layout (sm and below) */}
          <div className="block sm:hidden">
            <div className="flex items-center gap-3 mb-3">
              <div className="bg-blue-500 p-2.5 rounded-xl flex-shrink-0">
                <User className="text-white" size={20} />
              </div>
              <div className="min-w-0 flex-1">
                <h1 className="text-lg font-bold text-slate-800 truncate">Add New Address</h1>
                <p className="text-slate-600 text-xs">Complete the form below</p>
              </div>
            </div>
            <div className="flex flex-col gap-2">
              <button
                type="submit"
                form="address-form"
                className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-blue-500 to-blue-600 text-white font-semibold hover:from-blue-600 hover:to-blue-700 transition-all duration-200 shadow-lg shadow-blue-500/30 text-sm w-full"
              >
                <Save size={16} />
                Save Address
              </button>
              <button
                onClick={handleBack}
                className="flex items-center justify-center gap-2 px-4 py-2 rounded-xl border-2 border-slate-300 text-slate-700 font-semibold hover:bg-slate-50 transition-all duration-200 shadow-sm text-sm w-full"
              >
                <ArrowLeft size={16} />
                Back
              </button>
            </div>
          </div>

          {/* Tablet Layout (sm to md) */}
          <div className="hidden sm:flex md:hidden items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="bg-blue-500 p-2.5 rounded-xl flex-shrink-0">
                <User className="text-white" size={24} />
              </div>
              <div className="min-w-0 flex-1">
                <h1 className="text-xl font-bold text-slate-800 truncate">Add New Address</h1>
                <p className="text-slate-600 text-sm">Complete the form below</p>
              </div>
            </div>
            <div className="flex gap-2">
              <button
                onClick={handleBack}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl border-2 border-slate-300 text-slate-700 font-semibold hover:bg-slate-50 transition-all duration-200 shadow-sm text-sm"
              >
                <ArrowLeft size={16} />
                Back
              </button>
              <button
                type="submit"
                form="address-form"
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-500 to-blue-600 text-white font-semibold hover:from-blue-600 hover:to-blue-700 transition-all duration-200 shadow-lg shadow-blue-500/30 text-sm"
              >
                <Save size={16} />
                Save
              </button>
            </div>
          </div>

          {/* Desktop Layout (md and above) */}
          <div className="hidden md:flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="bg-blue-500 p-3 rounded-xl">
                <User className="text-white" size={28} />
              </div>
              <div>
                <h1 className="text-2xl lg:text-3xl font-bold text-slate-800">Add New Address</h1>
                <p className="text-slate-600 mt-1">Complete the form below to add a new customer address</p>
              </div>
            </div>
            <div className="flex gap-3">
              <button
                onClick={handleBack}
                className="flex items-center gap-2 px-6 py-3 rounded-xl border-2 border-slate-300 text-slate-700 font-semibold hover:bg-slate-50 transition-all duration-200 shadow-sm"
              >
                <ArrowLeft size={18} />
                Back
              </button>
              <button
                type="submit"
                form="address-form"
                className="flex items-center gap-2 px-8 py-3 rounded-xl bg-gradient-to-r from-blue-500 to-blue-600 text-white font-semibold hover:from-blue-600 hover:to-blue-700 transition-all duration-200 shadow-lg shadow-blue-500/30"
              >
                <Save size={18} />
                Save Address
              </button>
            </div>
          </div>
        </div>

        <FormContainer
          id="address-form"
          validationSchema={addressSchema}
          defaultValues={defaultValues}
          onSubmit={handleSubmit}
        >

        {/* Personal Information */}
        <FormSection
          title="Personal Information"
          icon={User}
          iconColor="blue"
          className="mb-4 sm:mb-6"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
            <SelectField
              name="title"
              label="Title"
              options={titleOptions}
            />
            <InputField
              name="middleName"
              label="Middle Name"
              placeholder="Enter middle name"
              required
            />
            <InputField
              name="surname"
              label="Surname"
              placeholder="Enter surname"
              required
            />
            <SelectField
              name="fatherTitle"
              label="Father's Title"
              options={fatherTitleOptions}
            />
            <InputField
              name="dob"
              label="Date of Birth"
              type="date"
            />
            <InputField
              name="aadhaar"
              label="Aadhaar Number"
              placeholder="Enter Aadhaar number"
            />
          </div>
        </FormSection>

        {/* Address Details */}
        <FormSection
          title="Address Details"
          icon={MapPin}
          iconColor="green"
          className="mb-4 sm:mb-6"
        >
          <div className="mb-4 sm:mb-6">
            <TextAreaField
              name="address"
              label="Full Address"
              placeholder="Enter complete address"
              rows={3}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
            <SelectField
              name="area"
              label="Area"
              options={[{ value: '', label: 'Select Area' }]}
            />
            <InputField
              name="district"
              label="District"
              placeholder="Enter district"
            />
            <InputField
              name="state"
              label="State"
              placeholder="Enter state"
            />
            <InputField
              name="city"
              label="City"
              placeholder="Enter city"
            />
            <InputField
              name="taluk"
              label="Taluk"
              placeholder="Enter taluk"
            />
            <InputField
              name="pincode"
              label="PIN Code"
              placeholder="Enter PIN code"
            />
          </div>
        </FormSection>

        {/* Contact Information */}
        <FormSection
          title="Contact Information"
          icon={Phone}
          iconColor="purple"
          className="mb-4 sm:mb-6"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
            <InputField
              name="mobileNumber"
              label="Mobile Number"
              type="tel"
              placeholder="Enter mobile number"
              required
            />
            <InputField
              name="phoneNumber"
              label="Phone Number"
              type="tel"
              placeholder="Enter phone number"
            />
            <InputField
              name="faxNumber"
              label="Fax Number"
              type="tel"
              placeholder="Enter fax number"
            />
          </div>
        </FormSection>

        {/* Verification Documents */}
        <FormSection
          title="Verification Documents"
          icon={FileText}
          iconColor="orange"
          className="mb-4 sm:mb-6"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
            <InputField
              name="idProof1"
              label="ID Proof 1"
              placeholder="Enter ID proof 1"
            />
            <InputField
              name="idProof2"
              label="ID Proof 2"
              placeholder="Enter ID proof 2"
            />
            <InputField
              name="addressProof1"
              label="Address Proof 1"
              placeholder="Enter address proof 1"
            />
            <InputField
              name="addressProof2"
              label="Address Proof 2"
              placeholder="Enter address proof 2"
            />
          </div>
        </FormSection>

        {/* Business Information */}
        <FormSection
          title="Business Information"
          icon={Building2}
          iconColor="cyan"
          className="mb-4 sm:mb-6"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
            <InputField
              name="shopType"
              label="Shop Type"
              placeholder="Enter shop type"
            />
            <InputField
              name="shopName"
              label="Shop Name"
              placeholder="Enter shop name"
            />
            <InputField
              name="custId"
              label="Customer ID"
              placeholder="Enter customer ID"
            />
            <InputField
              name="creditLimit"
              label="Credit Limit"
              placeholder="0.00"
              icon={CreditCard}
            />
            <InputField
              name="intByCustomer"
              label="Interest by Customer"
              placeholder="Enter interest"
            />
            <InputField
              name="intByEmployee"
              label="Interest by Employee"
              placeholder="Enter interest"
            />
          </div>
        </FormSection>

        {/* Form Status */}
        <div className="bg-white rounded-xl sm:rounded-2xl shadow-sm p-3 sm:p-4 md:p-6 border border-slate-200">
          {/* Mobile Layout (sm and below) */}
          <div className="block sm:hidden">
            <div className="flex items-center gap-2 mb-3">
              <div className="bg-gradient-to-r from-blue-500 to-blue-600 p-2 rounded-xl">
                <CheckCircle2 className="text-white" size={16} />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-slate-800">Form Status</h3>
                <p className="text-slate-600 text-xs">Track progress</p>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div className="text-center bg-slate-50 rounded-lg p-2">
                <div className="text-base font-bold text-green-600">0</div>
                <div className="text-xs text-slate-500">Filled</div>
              </div>
              <div className="text-center bg-slate-50 rounded-lg p-2">
                <div className="text-base font-bold text-red-600">0</div>
                <div className="text-xs text-slate-500">Errors</div>
              </div>
              <div className="text-center bg-slate-50 rounded-lg p-2">
                <div className="text-base font-bold text-blue-600">0%</div>
                <div className="text-xs text-slate-500">Complete</div>
              </div>
            </div>
          </div>

          {/* Tablet Layout (sm to md) */}
          <div className="hidden sm:flex md:hidden items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="bg-gradient-to-r from-blue-500 to-blue-600 p-2.5 rounded-xl">
                <CheckCircle2 className="text-white" size={18} />
              </div>
              <div>
                <h3 className="text-base font-semibold text-slate-800">Form Status</h3>
                <p className="text-slate-600 text-xs">Track your progress</p>
              </div>
            </div>
            <div className="flex gap-3">
              <div className="text-center bg-slate-50 rounded-lg px-3 py-2">
                <div className="text-lg font-bold text-green-600">0</div>
                <div className="text-xs text-slate-500">Filled</div>
              </div>
              <div className="text-center bg-slate-50 rounded-lg px-3 py-2">
                <div className="text-lg font-bold text-red-600">0</div>
                <div className="text-xs text-slate-500">Errors</div>
              </div>
              <div className="text-center bg-slate-50 rounded-lg px-3 py-2">
                <div className="text-lg font-bold text-blue-600">0%</div>
                <div className="text-xs text-slate-500">Complete</div>
              </div>
            </div>
          </div>

          {/* Desktop Layout (md and above) */}
          <div className="hidden md:flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="bg-gradient-to-r from-blue-500 to-blue-600 p-3 rounded-xl">
                <CheckCircle2 className="text-white" size={20} />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-slate-800">Form Status</h3>
                <p className="text-slate-600 text-sm">Track your progress</p>
              </div>
            </div>
            <div className="flex gap-4">
              <div className="text-center">
                <div className="text-xl font-bold text-green-600">0</div>
                <div className="text-xs text-slate-500">Fields Filled</div>
              </div>
              <div className="text-center">
                <div className="text-xl font-bold text-red-600">0</div>
                <div className="text-xs text-slate-500">Errors</div>
              </div>
              <div className="text-center">
                <div className="text-xl font-bold text-blue-600">0%</div>
                <div className="text-xs text-slate-500">Complete</div>
              </div>
            </div>
          </div>
        </div>

        </FormContainer>
      </div>
    </div>
  );
}