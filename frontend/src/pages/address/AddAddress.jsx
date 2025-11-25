import React, { useState } from 'react';
import { User, MapPin, Phone, CreditCard, Building2, FileText, Save, ArrowLeft } from 'lucide-react';

// export default function AddAddress() {
//   const [formData, setFormData] = useState({
//     firstName: '',
//     middleName: '',
//     surname: '',
//     fatherName: '',
//     dob: '',
//     address: '',
//     pincode: '',
//     area: '',
//     district: '',
//     state: '',
//     city: '',
//     taluk: '',
//     mobileNumber: '',
//     phoneNumber: '',
//     faxNumber: '',
//     idProof1: '',
//     idProof2: '',
//     addressProof1: '',
//     addressProof2: '',
//     aadhaar: '',
//     shopType: '',
//     shopName: '',
//     creditLimit: '0.00',
//     intByCustomer: '',
//     intByEmployee: '',
//     custId: ''
//   });

//   const handleChange = (e) => {
//     setFormData({ ...formData, [e.target.name]: e.target.value });
//   };

//   const handleSubmit = () => {
//     console.log('Form submitted:', formData);
//   };

//   const handleBack = () => {
//     window.history.back();
//   };

//   return (
//     <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-6">
//       <div className="max-w-7xl mx-auto">
//         {/* Header */}
//         <div className="bg-white rounded-2xl shadow-sm p-6 mb-6 border border-slate-200">
//           <h1 className="text-3xl font-bold text-slate-800 flex items-center gap-3">
//             <div className="bg-blue-500 p-3 rounded-xl">
//               <User className="text-white" size={28} />
//             </div>
//             Add New Address
//           </h1>
//           <p className="text-slate-600 mt-2 ml-16">Complete the form below to add a new customer address</p>
//         </div>

//         {/* Personal Information */}
//         <div className="bg-white rounded-2xl shadow-sm p-6 mb-6 border border-slate-200">
//           <h2 className="text-xl font-semibold text-slate-800 mb-6 flex items-center gap-2">
//             <User className="text-blue-500" size={20} />
//             Personal Information
//           </h2>
//           <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
//             <div>
//               <label className="block text-sm font-medium text-slate-700 mb-2">
//                 Title
//               </label>
//               <select
//                 name="firstName"
//                 value={formData.firstName}
//                 onChange={handleChange}
//                 className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
//               >
//                 <option value="">Select</option>
//                 <option value="Mr">Mr</option>
//                 <option value="Mrs">Mrs</option>
//                 <option value="Ms">Ms</option>
//                 <option value="Dr">Dr</option>
//               </select>
//             </div>
//             <div>
//               <label className="block text-sm font-medium text-slate-700 mb-2">
//                 Middle Name
//               </label>
//               <input
//                 type="text"
//                 name="middleName"
//                 value={formData.middleName}
//                 onChange={handleChange}
//                 className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
//                 placeholder="Enter middle name"
//               />
//             </div>
//             <div>
//               <label className="block text-sm font-medium text-slate-700 mb-2">
//                 Surname
//               </label>
//               <input
//                 type="text"
//                 name="surname"
//                 value={formData.surname}
//                 onChange={handleChange}
//                 className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
//                 placeholder="Enter surname"
//               />
//             </div>
//             <div>
//               <label className="block text-sm font-medium text-slate-700 mb-2">
//                 Father's Title
//               </label>
//               <select
//                 name="fatherName"
//                 value={formData.fatherName}
//                 onChange={handleChange}
//                 className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
//               >
//                 <option value="">Select</option>
//                 <option value="Mr">Mr</option>
//                 <option value="Late">Late</option>
//               </select>
//             </div>
//             <div>
//               <label className="block text-sm font-medium text-slate-700 mb-2">
//                 Date of Birth
//               </label>
//               <input
//                 type="date"
//                 name="dob"
//                 value={formData.dob}
//                 onChange={handleChange}
//                 className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
//               />
//             </div>
//             <div>
//               <label className="block text-sm font-medium text-slate-700 mb-2">
//                 Aadhaar Number
//               </label>
//               <input
//                 type="text"
//                 name="aadhaar"
//                 value={formData.aadhaar}
//                 onChange={handleChange}
//                 className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
//                 placeholder="Enter Aadhaar number"
//               />
//             </div>
//           </div>
//         </div>

//         {/* Address Details */}
//         <div className="bg-white rounded-2xl shadow-sm p-6 mb-6 border border-slate-200">
//           <h2 className="text-xl font-semibold text-slate-800 mb-6 flex items-center gap-2">
//             <MapPin className="text-green-500" size={20} />
//             Address Details
//           </h2>
//           <div className="grid grid-cols-1 gap-6 mb-6">
//             <div>
//               <label className="block text-sm font-medium text-slate-700 mb-2">
//                 Full Address
//               </label>
//               <textarea
//                 name="address"
//                 value={formData.address}
//                 onChange={handleChange}
//                 rows="3"
//                 className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all resize-none"
//                 placeholder="Enter complete address"
//               />
//             </div>
//           </div>
//           <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
//             <div>
//               <label className="block text-sm font-medium text-slate-700 mb-2">
//                 Area
//               </label>
//               <select
//                 name="area"
//                 value={formData.area}
//                 onChange={handleChange}
//                 className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all"
//               >
//                 <option value="">Select Area</option>
//               </select>
//             </div>
//             <div>
//               <label className="block text-sm font-medium text-slate-700 mb-2">
//                 District
//               </label>
//               <input
//                 type="text"
//                 name="district"
//                 value={formData.district}
//                 onChange={handleChange}
//                 className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all"
//                 placeholder="Enter district"
//               />
//             </div>
//             <div>
//               <label className="block text-sm font-medium text-slate-700 mb-2">
//                 State
//               </label>
//               <input
//                 type="text"
//                 name="state"
//                 value={formData.state}
//                 onChange={handleChange}
//                 className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all"
//                 placeholder="Enter state"
//               />
//             </div>
//             <div>
//               <label className="block text-sm font-medium text-slate-700 mb-2">
//                 City
//               </label>
//               <input
//                 type="text"
//                 name="city"
//                 value={formData.city}
//                 onChange={handleChange}
//                 className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all"
//                 placeholder="Enter city"
//               />
//             </div>
//             <div>
//               <label className="block text-sm font-medium text-slate-700 mb-2">
//                 Taluk
//               </label>
//               <input
//                 type="text"
//                 name="taluk"
//                 value={formData.taluk}
//                 onChange={handleChange}
//                 className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all"
//                 placeholder="Enter taluk"
//               />
//             </div>
//             <div>
//               <label className="block text-sm font-medium text-slate-700 mb-2">
//                 PIN Code
//               </label>
//               <input
//                 type="text"
//                 name="pincode"
//                 value={formData.pincode}
//                 onChange={handleChange}
//                 className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all"
//                 placeholder="Enter PIN code"
//               />
//             </div>
//           </div>
//         </div>

//         {/* Contact Information */}
//         <div className="bg-white rounded-2xl shadow-sm p-6 mb-6 border border-slate-200">
//           <h2 className="text-xl font-semibold text-slate-800 mb-6 flex items-center gap-2">
//             <Phone className="text-purple-500" size={20} />
//             Contact Information
//           </h2>
//           <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
//             <div>
//               <label className="block text-sm font-medium text-slate-700 mb-2">
//                 Mobile Number
//               </label>
//               <input
//                 type="tel"
//                 name="mobileNumber"
//                 value={formData.mobileNumber}
//                 onChange={handleChange}
//                 className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all"
//                 placeholder="Enter mobile number"
//               />
//             </div>
//             <div>
//               <label className="block text-sm font-medium text-slate-700 mb-2">
//                 Phone Number
//               </label>
//               <input
//                 type="tel"
//                 name="phoneNumber"
//                 value={formData.phoneNumber}
//                 onChange={handleChange}
//                 className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all"
//                 placeholder="Enter phone number"
//               />
//             </div>
//             <div>
//               <label className="block text-sm font-medium text-slate-700 mb-2">
//                 Fax Number
//               </label>
//               <input
//                 type="tel"
//                 name="faxNumber"
//                 value={formData.faxNumber}
//                 onChange={handleChange}
//                 className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all"
//                 placeholder="Enter fax number"
//               />
//             </div>
//           </div>
//         </div>

//         {/* Verification Documents */}
//         <div className="bg-white rounded-2xl shadow-sm p-6 mb-6 border border-slate-200">
//           <h2 className="text-xl font-semibold text-slate-800 mb-6 flex items-center gap-2">
//             <FileText className="text-orange-500" size={20} />
//             Verification Documents
//           </h2>
//           <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
//             <div>
//               <label className="block text-sm font-medium text-slate-700 mb-2">
//                 ID Proof 1
//               </label>
//               <input
//                 type="text"
//                 name="idProof1"
//                 value={formData.idProof1}
//                 onChange={handleChange}
//                 className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:ring-2 focus:ring-orange-500 focus:border-transparent transition-all"
//                 placeholder="Enter ID proof 1"
//               />
//             </div>
//             <div>
//               <label className="block text-sm font-medium text-slate-700 mb-2">
//                 ID Proof 2
//               </label>
//               <input
//                 type="text"
//                 name="idProof2"
//                 value={formData.idProof2}
//                 onChange={handleChange}
//                 className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:ring-2 focus:ring-orange-500 focus:border-transparent transition-all"
//                 placeholder="Enter ID proof 2"
//               />
//             </div>
//             <div>
//               <label className="block text-sm font-medium text-slate-700 mb-2">
//                 Address Proof 1
//               </label>
//               <input
//                 type="text"
//                 name="addressProof1"
//                 value={formData.addressProof1}
//                 onChange={handleChange}
//                 className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:ring-2 focus:ring-orange-500 focus:border-transparent transition-all"
//                 placeholder="Enter address proof 1"
//               />
//             </div>
//             <div>
//               <label className="block text-sm font-medium text-slate-700 mb-2">
//                 Address Proof 2
//               </label>
//               <input
//                 type="text"
//                 name="addressProof2"
//                 value={formData.addressProof2}
//                 onChange={handleChange}
//                 className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:ring-2 focus:ring-orange-500 focus:border-transparent transition-all"
//                 placeholder="Enter address proof 2"
//               />
//             </div>
//           </div>
//         </div>

//         {/* Business Information */}
//         <div className="bg-white rounded-2xl shadow-sm p-6 mb-6 border border-slate-200">
//           <h2 className="text-xl font-semibold text-slate-800 mb-6 flex items-center gap-2">
//             <Building2 className="text-cyan-500" size={20} />
//             Business Information
//           </h2>
//           <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
//             <div>
//               <label className="block text-sm font-medium text-slate-700 mb-2">
//                 Shop Type
//               </label>
//               <input
//                 type="text"
//                 name="shopType"
//                 value={formData.shopType}
//                 onChange={handleChange}
//                 className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:ring-2 focus:ring-cyan-500 focus:border-transparent transition-all"
//                 placeholder="Enter shop type"
//               />
//             </div>
//             <div>
//               <label className="block text-sm font-medium text-slate-700 mb-2">
//                 Shop Name
//               </label>
//               <input
//                 type="text"
//                 name="shopName"
//                 value={formData.shopName}
//                 onChange={handleChange}
//                 className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:ring-2 focus:ring-cyan-500 focus:border-transparent transition-all"
//                 placeholder="Enter shop name"
//               />
//             </div>
//             <div>
//               <label className="block text-sm font-medium text-slate-700 mb-2">
//                 Customer ID
//               </label>
//               <input
//                 type="text"
//                 name="custId"
//                 value={formData.custId}
//                 onChange={handleChange}
//                 className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:ring-2 focus:ring-cyan-500 focus:border-transparent transition-all"
//                 placeholder="Enter customer ID"
//               />
//             </div>
//             <div>
//               <label className="block text-sm font-medium text-slate-700 mb-2 flex items-center gap-2">
//                 <CreditCard className="text-cyan-500" size={16} />
//                 Credit Limit
//               </label>
//               <input
//                 type="text"
//                 name="creditLimit"
//                 value={formData.creditLimit}
//                 onChange={handleChange}
//                 className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:ring-2 focus:ring-cyan-500 focus:border-transparent transition-all"
//                 placeholder="0.00"
//               />
//             </div>
//             <div>
//               <label className="block text-sm font-medium text-slate-700 mb-2">
//                 Interest by Customer
//               </label>
//               <input
//                 type="text"
//                 name="intByCustomer"
//                 value={formData.intByCustomer}
//                 onChange={handleChange}
//                 className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:ring-2 focus:ring-cyan-500 focus:border-transparent transition-all"
//                 placeholder="Enter interest"
//               />
//             </div>
//             <div>
//               <label className="block text-sm font-medium text-slate-700 mb-2">
//                 Interest by Employee
//               </label>
//               <input
//                 type="text"
//                 name="intByEmployee"
//                 value={formData.intByEmployee}
//                 onChange={handleChange}
//                 className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:ring-2 focus:ring-cyan-500 focus:border-transparent transition-all"
//                 placeholder="Enter interest"
//               />
//             </div>
//           </div>
//         </div>

//         {/* Action Buttons */}
//         <div className="bg-white rounded-2xl shadow-sm p-6 border border-slate-200">
//           <div className="flex gap-4 justify-end">
//             <button
//               onClick={handleBack}
//               className="px-8 py-3 rounded-xl border-2 border-slate-300 text-slate-700 font-semibold hover:bg-slate-50 transition-all duration-200 shadow-sm"
//             >
//               Back
//             </button>
//             <button
//               onClick={handleSubmit}
//               className="px-8 py-3 rounded-xl bg-gradient-to-r from-blue-500 to-blue-600 text-white font-semibold hover:from-blue-600 hover:to-blue-700 transition-all duration-200 shadow-lg shadow-blue-500/30"
//             >
//               Save Address
//             </button>
//           </div>
//         </div>
//       </div>
//     </div>
//   );
// }


import { } from 'lucide-react';

export default function AddressForm() {
  const [formData, setFormData] = useState({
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
    creditLimit: '0.00',
    intByCustomer: '',
    intByEmployee: ''
  });

  const [errors, setErrors] = useState({});

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  const validateForm = () => {
    const newErrors = {};
    if (!formData.middleName) newErrors.middleName = 'Required';
    if (!formData.surname) newErrors.surname = 'Required';
    if (!formData.mobileNumber) newErrors.mobileNumber = 'Required';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = () => {
    if (validateForm()) {
      console.log('Form submitted:', formData);
      alert('Form submitted successfully!');
    }
  };

  const handleBack = () => {
    window.history.back();
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-4">
      <div className="max-w-7xl mx-auto">
        {/* Compact Header */}
        <div className="bg-gradient-to-r from-blue-600 to-blue-700 rounded-xl shadow-lg p-4 mb-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="bg-white/20 p-2 rounded-lg backdrop-blur-sm">
                <User className="text-white" size={24} />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-white">Add New Address</h1>
                <p className="text-blue-100 text-sm">Complete customer information</p>
              </div>
            </div>
            <div className="flex gap-2">
              <button
                onClick={handleBack}
                className="flex items-center gap-2 px-4 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-white backdrop-blur-sm transition-all"
              >
                <ArrowLeft size={18} />
                Back
              </button>
              <button
                onClick={handleSubmit}
                className="flex items-center gap-2 px-6 py-2 rounded-lg bg-white text-blue-600 font-semibold hover:bg-blue-50 transition-all shadow-lg"
              >
                <Save size={18} />
                Save
              </button>
            </div>
          </div>
        </div>

        {/* Two Column Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Left Column */}
          <div className="space-y-4">
            {/* Personal Information */}
            <div className="bg-slate-800/50 backdrop-blur-sm rounded-xl shadow-lg p-4 border border-slate-700">
              <h2 className="text-lg font-semibold text-white mb-3 flex items-center gap-2">
                <User className="text-blue-400" size={18} />
                Personal Information
              </h2>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Title</label>
                  <select
                    name="title"
                    value={formData.title}
                    onChange={handleChange}
                    className="w-full px-3 py-2 text-sm rounded-lg bg-slate-700 border border-slate-600 text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="">Select</option>
                    <option value="Mr">Mr</option>
                    <option value="Mrs">Mrs</option>
                    <option value="Ms">Ms</option>
                    <option value="Dr">Dr</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Middle Name *</label>
                  <input
                    type="text"
                    name="middleName"
                    value={formData.middleName}
                    onChange={handleChange}
                    className={`w-full px-3 py-2 text-sm rounded-lg bg-slate-700 border ${errors.middleName ? 'border-red-500' : 'border-slate-600'} text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent`}
                    placeholder="Middle name"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Surname *</label>
                  <input
                    type="text"
                    name="surname"
                    value={formData.surname}
                    onChange={handleChange}
                    className={`w-full px-3 py-2 text-sm rounded-lg bg-slate-700 border ${errors.surname ? 'border-red-500' : 'border-slate-600'} text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent`}
                    placeholder="Surname"
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3 mt-3">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Father's Title</label>
                  <select
                    name="fatherTitle"
                    value={formData.fatherTitle}
                    onChange={handleChange}
                    className="w-full px-3 py-2 text-sm rounded-lg bg-slate-700 border border-slate-600 text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="">Select</option>
                    <option value="Mr">Mr</option>
                    <option value="Late">Late</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Date of Birth</label>
                  <input
                    type="date"
                    name="dob"
                    value={formData.dob}
                    onChange={handleChange}
                    className="w-full px-3 py-2 text-sm rounded-lg bg-slate-700 border border-slate-600 text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Aadhaar</label>
                  <input
                    type="text"
                    name="aadhaar"
                    value={formData.aadhaar}
                    onChange={handleChange}
                    className="w-full px-3 py-2 text-sm rounded-lg bg-slate-700 border border-slate-600 text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="Aadhaar no."
                  />
                </div>
              </div>
            </div>

            {/* Address Details */}
            <div className="bg-slate-800/50 backdrop-blur-sm rounded-xl shadow-lg p-4 border border-slate-700">
              <h2 className="text-lg font-semibold text-white mb-3 flex items-center gap-2">
                <MapPin className="text-green-400" size={18} />
                Address Details
              </h2>
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Full Address</label>
                  <textarea
                    name="address"
                    value={formData.address}
                    onChange={handleChange}
                    rows="2"
                    className="w-full px-3 py-2 text-sm rounded-lg bg-slate-700 border border-slate-600 text-white focus:ring-2 focus:ring-green-500 focus:border-transparent resize-none"
                    placeholder="Enter complete address"
                  />
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">Area</label>
                    <select
                      name="area"
                      value={formData.area}
                      onChange={handleChange}
                      className="w-full px-3 py-2 text-sm rounded-lg bg-slate-700 border border-slate-600 text-white focus:ring-2 focus:ring-green-500 focus:border-transparent"
                    >
                      <option value="">Select</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">District</label>
                    <input
                      type="text"
                      name="district"
                      value={formData.district}
                      onChange={handleChange}
                      className="w-full px-3 py-2 text-sm rounded-lg bg-slate-700 border border-slate-600 text-white focus:ring-2 focus:ring-green-500 focus:border-transparent"
                      placeholder="District"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">State</label>
                    <input
                      type="text"
                      name="state"
                      value={formData.state}
                      onChange={handleChange}
                      className="w-full px-3 py-2 text-sm rounded-lg bg-slate-700 border border-slate-600 text-white focus:ring-2 focus:ring-green-500 focus:border-transparent"
                      placeholder="State"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">City</label>
                    <input
                      type="text"
                      name="city"
                      value={formData.city}
                      onChange={handleChange}
                      className="w-full px-3 py-2 text-sm rounded-lg bg-slate-700 border border-slate-600 text-white focus:ring-2 focus:ring-green-500 focus:border-transparent"
                      placeholder="City"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">Taluk</label>
                    <input
                      type="text"
                      name="taluk"
                      value={formData.taluk}
                      onChange={handleChange}
                      className="w-full px-3 py-2 text-sm rounded-lg bg-slate-700 border border-slate-600 text-white focus:ring-2 focus:ring-green-500 focus:border-transparent"
                      placeholder="Taluk"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">PIN Code</label>
                    <input
                      type="text"
                      name="pincode"
                      value={formData.pincode}
                      onChange={handleChange}
                      className="w-full px-3 py-2 text-sm rounded-lg bg-slate-700 border border-slate-600 text-white focus:ring-2 focus:ring-green-500 focus:border-transparent"
                      placeholder="PIN"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Contact Information */}
            <div className="bg-slate-800/50 backdrop-blur-sm rounded-xl shadow-lg p-4 border border-slate-700">
              <h2 className="text-lg font-semibold text-white mb-3 flex items-center gap-2">
                <Phone className="text-purple-400" size={18} />
                Contact Information
              </h2>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Mobile *</label>
                  <input
                    type="tel"
                    name="mobileNumber"
                    value={formData.mobileNumber}
                    onChange={handleChange}
                    className={`w-full px-3 py-2 text-sm rounded-lg bg-slate-700 border ${errors.mobileNumber ? 'border-red-500' : 'border-slate-600'} text-white focus:ring-2 focus:ring-purple-500 focus:border-transparent`}
                    placeholder="Mobile"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Phone</label>
                  <input
                    type="tel"
                    name="phoneNumber"
                    value={formData.phoneNumber}
                    onChange={handleChange}
                    className="w-full px-3 py-2 text-sm rounded-lg bg-slate-700 border border-slate-600 text-white focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                    placeholder="Phone"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Fax</label>
                  <input
                    type="tel"
                    name="faxNumber"
                    value={formData.faxNumber}
                    onChange={handleChange}
                    className="w-full px-3 py-2 text-sm rounded-lg bg-slate-700 border border-slate-600 text-white focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                    placeholder="Fax"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Right Column */}
          <div className="space-y-4">
            {/* Verification Documents */}
            <div className="bg-slate-800/50 backdrop-blur-sm rounded-xl shadow-lg p-4 border border-slate-700">
              <h2 className="text-lg font-semibold text-white mb-3 flex items-center gap-2">
                <FileText className="text-orange-400" size={18} />
                Verification Documents
              </h2>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">ID Proof 1</label>
                  <input
                    type="text"
                    name="idProof1"
                    value={formData.idProof1}
                    onChange={handleChange}
                    className="w-full px-3 py-2 text-sm rounded-lg bg-slate-700 border border-slate-600 text-white focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                    placeholder="ID Proof 1"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">ID Proof 2</label>
                  <input
                    type="text"
                    name="idProof2"
                    value={formData.idProof2}
                    onChange={handleChange}
                    className="w-full px-3 py-2 text-sm rounded-lg bg-slate-700 border border-slate-600 text-white focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                    placeholder="ID Proof 2"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Address Proof 1</label>
                  <input
                    type="text"
                    name="addressProof1"
                    value={formData.addressProof1}
                    onChange={handleChange}
                    className="w-full px-3 py-2 text-sm rounded-lg bg-slate-700 border border-slate-600 text-white focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                    placeholder="Address Proof 1"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Address Proof 2</label>
                  <input
                    type="text"
                    name="addressProof2"
                    value={formData.addressProof2}
                    onChange={handleChange}
                    className="w-full px-3 py-2 text-sm rounded-lg bg-slate-700 border border-slate-600 text-white focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                    placeholder="Address Proof 2"
                  />
                </div>
              </div>
            </div>

            {/* Business Information */}
            <div className="bg-slate-800/50 backdrop-blur-sm rounded-xl shadow-lg p-4 border border-slate-700">
              <h2 className="text-lg font-semibold text-white mb-3 flex items-center gap-2">
                <Building2 className="text-cyan-400" size={18} />
                Business Information
              </h2>
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">Shop Type</label>
                    <input
                      type="text"
                      name="shopType"
                      value={formData.shopType}
                      onChange={handleChange}
                      className="w-full px-3 py-2 text-sm rounded-lg bg-slate-700 border border-slate-600 text-white focus:ring-2 focus:ring-cyan-500 focus:border-transparent"
                      placeholder="Shop type"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">Shop Name</label>
                    <input
                      type="text"
                      name="shopName"
                      value={formData.shopName}
                      onChange={handleChange}
                      className="w-full px-3 py-2 text-sm rounded-lg bg-slate-700 border border-slate-600 text-white focus:ring-2 focus:ring-cyan-500 focus:border-transparent"
                      placeholder="Shop name"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">Customer ID</label>
                    <input
                      type="text"
                      name="custId"
                      value={formData.custId}
                      onChange={handleChange}
                      className="w-full px-3 py-2 text-sm rounded-lg bg-slate-700 border border-slate-600 text-white focus:ring-2 focus:ring-cyan-500 focus:border-transparent"
                      placeholder="Customer ID"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">Credit Limit</label>
                    <input
                      type="text"
                      name="creditLimit"
                      value={formData.creditLimit}
                      onChange={handleChange}
                      className="w-full px-3 py-2 text-sm rounded-lg bg-slate-700 border border-slate-600 text-white focus:ring-2 focus:ring-cyan-500 focus:border-transparent"
                      placeholder="0.00"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">Interest by Customer</label>
                    <input
                      type="text"
                      name="intByCustomer"
                      value={formData.intByCustomer}
                      onChange={handleChange}
                      className="w-full px-3 py-2 text-sm rounded-lg bg-slate-700 border border-slate-600 text-white focus:ring-2 focus:ring-cyan-500 focus:border-transparent"
                      placeholder="Interest"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">Interest by Employee</label>
                    <input
                      type="text"
                      name="intByEmployee"
                      value={formData.intByEmployee}
                      onChange={handleChange}
                      className="w-full px-3 py-2 text-sm rounded-lg bg-slate-700 border border-slate-600 text-white focus:ring-2 focus:ring-cyan-500 focus:border-transparent"
                      placeholder="Interest"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Quick Stats Card */}
            <div className="bg-gradient-to-br from-blue-600 to-blue-700 rounded-xl shadow-lg p-4 border border-blue-500">
              <h3 className="text-white font-semibold mb-2">Form Status</h3>
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="bg-white/10 backdrop-blur-sm rounded-lg p-2">
                  <div className="text-2xl font-bold text-white">
                    {Object.values(formData).filter(v => v !== '' && v !== '0.00').length}
                  </div>
                  <div className="text-xs text-blue-100">Fields Filled</div>
                </div>
                <div className="bg-white/10 backdrop-blur-sm rounded-lg p-2">
                  <div className="text-2xl font-bold text-white">
                    {Object.keys(errors).length}
                  </div>
                  <div className="text-xs text-blue-100">Errors</div>
                </div>
                <div className="bg-white/10 backdrop-blur-sm rounded-lg p-2">
                  <div className="text-2xl font-bold text-white">
                    {Math.round((Object.values(formData).filter(v => v !== '' && v !== '0.00').length / Object.keys(formData).length) * 100)}%
                  </div>
                  <div className="text-xs text-blue-100">Complete</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}