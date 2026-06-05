import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { User, MapPin, Phone, CreditCard, Building2, FileText, ArrowLeft, Edit, AlertCircle } from 'lucide-react';
import { useGetAddressByIdQuery } from '~services/apiSlice';

export default function ViewAddress() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data: addressResponse, isLoading, error } = useGetAddressByIdQuery(id);
  const [activeTab, setActiveTab] = useState('personal');

  if (isLoading) {
    return (
      <div className="p-3 sm:p-4 md:p-6 text-center">
        <div className="bg-white rounded-xl sm:rounded-2xl shadow-sm p-8 border border-slate-200">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
          <p className="text-gray-600 font-semibold">Loading address details...</p>
        </div>
      </div>
    );
  }

  if (error || !addressResponse) {
    return (
      <div className="p-3 sm:p-4 md:p-6 text-center">
        <div className="bg-white rounded-xl sm:rounded-2xl shadow-sm p-8 border border-slate-200">
          <div className="text-red-500 text-lg font-bold mb-4">Error: {error?.data?.message || 'Failed to load address details'}</div>
          <button
            onClick={() => navigate('/address/list')}
            className="flex items-center gap-2 px-4 py-2 bg-blue-500 text-white rounded-xl hover:bg-blue-600 transition-colors mx-auto font-semibold"
          >
            <ArrowLeft size={16} />
            Back to List
          </button>
        </div>
      </div>
    );
  }

  const address = addressResponse.data || addressResponse;

  const tabs = [
    { id: 'personal', label: 'Personal Info', icon: User, color: 'blue' },
    { id: 'address', label: 'Address Info', icon: MapPin, color: 'green' },
    { id: 'contact', label: 'Contact Details', icon: Phone, color: 'purple' },
    { id: 'docs', label: 'Documents', icon: FileText, color: 'orange' },
    { id: 'business', label: 'Business Info', icon: Building2, color: 'cyan' },
  ];

  const DetailItem = ({ label, value }) => (
    <div className="bg-slate-50 border border-slate-100 rounded-xl p-3 sm:p-4">
      <span className="block text-[11px] sm:text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">{label}</span>
      <span className="text-sm font-bold text-slate-800 break-words">{value || '—'}</span>
    </div>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-2 sm:p-4">
      <div className="max-w-7xl mx-auto flex flex-col gap-3">
        {/* Header */}
        <div className="bg-white rounded-xl sm:rounded-2xl shadow-sm p-3 border border-slate-200">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="bg-blue-500 p-2 rounded-xl flex-shrink-0">
                <User className="text-white" size={20} />
              </div>
              <div className="min-w-0">
                <h1 className="text-base sm:text-lg font-bold text-slate-800 leading-tight">
                  {address.title ? `${address.title} ` : ''}{address.middleName} {address.surname || ''}
                </h1>
                <p className="text-slate-500 text-[11px] sm:text-xs">Customer ID: {address.custId || address.id}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => navigate(`/address/edit/${address.id}`)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-orange-500 text-white font-semibold hover:bg-orange-600 transition-all duration-200 shadow-md shadow-orange-500/20 text-xs sm:text-sm"
              >
                <Edit size={14} />
                Edit
              </button>
              <button
                onClick={() => navigate('/address/list')}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-300 text-slate-700 font-semibold hover:bg-slate-50 transition-all duration-200 shadow-sm text-xs sm:text-sm"
              >
                <ArrowLeft size={14} />
                Back
              </button>
            </div>
          </div>
        </div>

        {/* Details Container */}
        <div className="bg-white rounded-xl sm:rounded-2xl shadow-sm border border-slate-200 overflow-hidden flex flex-col min-h-[400px]">
          {/* Tabs Navigation */}
          <div className="bg-slate-50 border-b border-slate-200 px-3 py-2 sm:px-4">
            <div className="flex flex-wrap gap-1 sm:gap-2">
              {tabs.map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex items-center gap-1.5 sm:gap-2 px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all duration-200 ${
                      isActive
                        ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20'
                        : 'text-slate-600 hover:bg-slate-200/70 hover:text-slate-800'
                    }`}
                  >
                    <Icon size={14} className="sm:w-4 sm:h-4" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Details Content */}
          <div className="p-4 sm:p-6 flex-1">
            {/* Personal Info Tab */}
            {activeTab === 'personal' && (
              <div className="space-y-4">
                <h3 className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-2">
                  <User size={16} className="text-blue-500" />
                  Personal details
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
                  <DetailItem label="Title" value={address.title} />
                  <DetailItem label="First Name" value={address.middleName} />
                  <DetailItem label="Surname" value={address.surname} />
                  <DetailItem label="Father's Title" value={address.fatherTitle} />
                  <DetailItem label="Date of Birth" value={address.dob} />
                  <DetailItem label="Aadhaar Number" value={address.aadhaar} />
                  <DetailItem label="Mobile Number" value={address.mobileNumber} />
                  <DetailItem label="Credit Limit" value={address.creditLimit !== null ? `₹${Number(address.creditLimit).toLocaleString()}` : ''} />
                </div>
                <div className="mt-4">
                  <DetailItem label="Full Address" value={address.address} />
                </div>
              </div>
            )}

            {/* Address Info Tab */}
            {activeTab === 'address' && (
              <div className="space-y-4">
                <h3 className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-2">
                  <MapPin size={16} className="text-green-500" />
                  Address details
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
                  <DetailItem label="PIN Code" value={address.pincode} />
                  <DetailItem label="Area" value={address.area} />
                  <DetailItem label="Taluk" value={address.taluk} />
                  <DetailItem label="City" value={address.city} />
                  <DetailItem label="District" value={address.district} />
                  <DetailItem label="State" value={address.state} />
                </div>
              </div>
            )}

            {/* Contact Details Tab */}
            {activeTab === 'contact' && (
              <div className="space-y-4">
                <h3 className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-2">
                  <Phone size={16} className="text-purple-500" />
                  Contact Info
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
                  <DetailItem label="Mobile Number" value={address.mobileNumber} />
                  <DetailItem label="Phone Number" value={address.phoneNumber} />
                  <DetailItem label="Fax Number" value={address.faxNumber} />
                </div>
              </div>
            )}

            {/* Verification Documents Tab */}
            {activeTab === 'docs' && (
              <div className="space-y-4">
                <h3 className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-2">
                  <FileText size={16} className="text-orange-500" />
                  Verification Documents
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                  <DetailItem label="ID Proof 1" value={address.idProof1} />
                  <DetailItem label="ID Proof 2" value={address.idProof2} />
                  <DetailItem label="Address Proof 1" value={address.addressProof1} />
                  <DetailItem label="Address Proof 2" value={address.addressProof2} />
                </div>
              </div>
            )}

            {/* Business Info Tab */}
            {activeTab === 'business' && (
              <div className="space-y-4">
                <h3 className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-2">
                  <Building2 size={16} className="text-cyan-500" />
                  Business Information
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
                  <DetailItem label="Shop Type" value={address.shopType} />
                  <DetailItem label="Shop Name" value={address.shopName} />
                  <DetailItem label="Customer ID" value={address.custId} />
                  <DetailItem label="Interest by Customer" value={address.intByCustomer} />
                  <DetailItem label="Interest by Employee" value={address.intByEmployee} />
                  <DetailItem label="Status" value={address.status} />
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
