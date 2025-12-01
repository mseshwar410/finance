import React, { useState, useEffect } from 'react';
import { User, MapPin, Phone, CreditCard, Building2, FileText, Save, ArrowLeft, Edit, CheckCircle2 } from 'lucide-react';
import { useParams, useNavigate } from 'react-router-dom';
import { FormContainer, FormSection, InputField, SelectField, TextAreaField } from '../../components/forms';
import { addressSchema } from '../../schemas/addressSchema';

const handleSubmit = (data, methods) => {
  console.log('Form updated:', data);
  alert('Address updated successfully!');
  navigate('/address/list');
};

const handleBack = () => {
  navigate('/address/list');
};

export default function EditAddress() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(true);
  const [defaultValues, setDefaultValues] = useState({});

  // Simulate loading existing data
  useEffect(() => {
    const loadExistingData = async () => {
      setTimeout(() => {
        const existingData = {
          title: 'Mr',
          middleName: 'John',
          surname: 'Doe',
          fatherTitle: 'Mr',
          dob: '1990-01-15',
          aadhaar: '123456789012',
          address: '123 Main Street, Apartment 4B',
          area: 'Downtown',
          district: 'Central District',
          state: 'Maharashtra',
          city: 'Mumbai',
          taluk: 'Mumbai City',
          pincode: '400001',
          mobileNumber: '9876543210',
          phoneNumber: '02212345678',
          faxNumber: '',
          idProof1: 'PAN123456',
          idProof2: 'DL123456789',
          addressProof1: 'Utility Bill',
          addressProof2: 'Bank Statement',
          shopType: 'Retail',
          shopName: 'John\'s Store',
          custId: 'CUST001',
          creditLimit: '50000.00',
          intByCustomer: '12',
          intByEmployee: '10'
        };
        setDefaultValues(existingData);
        setIsLoading(false);
      }, 1000);
    };

    loadExistingData();
  }, [id]);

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

  if (isLoading) {
    return (
      <div className="p-3 sm:p-4 md:p-6">
        <div className="bg-white rounded-xl sm:rounded-2xl shadow-sm p-8 border border-gray-200 text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading address data...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-3 sm:p-4 md:p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="bg-white rounded-xl sm:rounded-2xl shadow-sm p-3 sm:p-4 md:p-6 mb-4 sm:mb-6 border border-slate-200">
          {/* Mobile Layout (sm and below) */}
          <div className="block sm:hidden">
            <div className="flex items-center gap-3 mb-3">
              <div className="bg-orange-500 p-2.5 rounded-xl flex-shrink-0">
                <Edit className="text-white" size={20} />
              </div>
              <div className="min-w-0 flex-1">
                <h1 className="text-lg font-bold text-slate-800 truncate">Edit Address</h1>
                <p className="text-slate-600 text-xs">Update customer information</p>
              </div>
            </div>
            <div className="flex flex-col gap-2">
              <button
                type="submit"
                form="edit-address-form"
                className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-orange-500 to-orange-600 text-white font-semibold hover:from-orange-600 hover:to-orange-700 transition-all duration-200 shadow-lg shadow-orange-500/30 text-sm w-full"
              >
                <Save size={16} />
                Update Address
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
              <div className="bg-orange-500 p-2.5 rounded-xl flex-shrink-0">
                <Edit className="text-white" size={24} />
              </div>
              <div className="min-w-0 flex-1">
                <h1 className="text-xl font-bold text-slate-800 truncate">Edit Address</h1>
                <p className="text-slate-600 text-sm">Update customer information</p>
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
                form="edit-address-form"
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-orange-500 to-orange-600 text-white font-semibold hover:from-orange-600 hover:to-orange-700 transition-all duration-200 shadow-lg shadow-orange-500/30 text-sm"
              >
                <Save size={16} />
                Update
              </button>
            </div>
          </div>

          {/* Desktop Layout (md and above) */}
          <div className="hidden md:flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="bg-orange-500 p-3 rounded-xl">
                <Edit className="text-white" size={28} />
              </div>
              <div>
                <h1 className="text-2xl lg:text-3xl font-bold text-slate-800">Edit Address</h1>
                <p className="text-slate-600 mt-1">Update customer address information</p>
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
                form="edit-address-form"
                className="flex items-center gap-2 px-8 py-3 rounded-xl bg-gradient-to-r from-orange-500 to-orange-600 text-white font-semibold hover:from-orange-600 hover:to-orange-700 transition-all duration-200 shadow-lg shadow-orange-500/30"
              >
                <Save size={18} />
                Update Address
              </button>
            </div>
          </div>
        </div>

        <FormContainer
          id="edit-address-form"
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
              <div className="bg-gradient-to-r from-orange-500 to-orange-600 p-2 rounded-xl">
                <Edit className="text-white" size={16} />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-slate-800">Edit Status</h3>
                <p className="text-slate-600 text-xs">Track changes</p>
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
              <div className="bg-gradient-to-r from-orange-500 to-orange-600 p-2.5 rounded-xl">
                <Edit className="text-white" size={18} />
              </div>
              <div>
                <h3 className="text-base font-semibold text-slate-800">Edit Status</h3>
                <p className="text-slate-600 text-xs">Track your changes</p>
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
              <div className="bg-gradient-to-r from-orange-500 to-orange-600 p-3 rounded-xl">
                <Edit className="text-white" size={20} />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-slate-800">Edit Status</h3>
                <p className="text-slate-600 text-sm">Track your changes</p>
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
