import React from 'react';
import { useAuth } from '../../authentication/AuthContext';
import { useGetProfileQuery } from '../../services/apiSlice';
import { User, Mail, Phone, Shield, Calendar, MapPin, Edit, Settings, Building, CreditCard, Sparkles } from 'lucide-react';
import ErrorTriggerTest from '../../components/ErrorTriggerTest';

export default function Profile() {
  const { user } = useAuth();
  const { data: profileResp, isLoading, error } = useGetProfileQuery();
  const profile = profileResp?.data || profileResp;

  const getRoleBadgeColor = (role) => {
    switch (role) {
      case 'super_admin': return 'bg-purple-100 text-purple-800 border-purple-200';
      case 'admin': return 'bg-blue-100 text-blue-800 border-blue-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-3">
          <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-slate-500 text-sm font-semibold">Loading profile information...</p>
        </div>
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 max-w-md w-full text-center space-y-4">
          <div className="w-12 h-12 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto">
            <Shield size={24} />
          </div>
          <h2 className="text-lg font-bold text-slate-800 font-sans">Failed to Load Profile</h2>
          <p className="text-sm text-slate-600">We could not load your user profile details. Please try reloading the page.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-3 sm:p-4 md:p-6">
      <div className="max-w-4xl mx-auto">
        
        {/* Header */}
        <div className="bg-white rounded-xl sm:rounded-2xl shadow-sm p-4 sm:p-6 mb-6 border border-slate-200">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-purple-600 rounded-2xl flex items-center justify-center shadow-lg text-white">
                <User className="w-8 h-8" />
              </div>
              <div>
                <h1 className="text-2xl lg:text-3xl font-bold text-slate-800">{profile.name}</h1>
                <p className="text-slate-600 mt-1">User Profile & Settings</p>
              </div>
            </div>
            <div className="flex gap-3">
              <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border ${getRoleBadgeColor(profile.role)}`}>
                <Shield size={12} />
                {profile.role ? profile.role.toUpperCase().replace('_', ' ') : 'USER'}
              </span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
          {/* Profile Info Cards */}
          <div className="lg:col-span-2 space-y-4 sm:space-y-6">
            
            {/* Basic Information */}
            <div className="bg-white rounded-xl sm:rounded-2xl shadow-sm p-4 sm:p-6 border border-slate-200">
              <h2 className="text-xl font-semibold text-slate-800 mb-4">Basic Information</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg">
                  <User className="w-5 h-5 text-slate-500" />
                  <div>
                    <p className="text-xs text-slate-500">Full Name</p>
                    <p className="text-sm font-medium text-slate-800">{profile.name}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg">
                  <Mail className="w-5 h-5 text-slate-500" />
                  <div>
                    <p className="text-xs text-slate-500">Email Address</p>
                    <p className="text-sm font-medium text-slate-800 break-all">{profile.email}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg">
                  <Phone className="w-5 h-5 text-slate-500" />
                  <div>
                    <p className="text-xs text-slate-500">Mobile Phone</p>
                    <p className="text-sm font-medium text-slate-800">{profile.phone}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg">
                  <Calendar className="w-5 h-5 text-slate-500" />
                  <div>
                    <p className="text-xs text-slate-500">Member Since</p>
                    <p className="text-sm font-medium text-slate-800">
                      {profile.createdAt ? new Date(profile.createdAt).toLocaleDateString() : 'N/A'}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Branch / Client Organization Details */}
            {profile.client && (
              <div className="bg-white rounded-xl sm:rounded-2xl shadow-sm p-4 sm:p-6 border border-slate-200">
                <h2 className="text-xl font-semibold text-slate-800 mb-4 flex items-center gap-2">
                  <Building className="w-5 h-5 text-slate-500" />
                  Branch & Organization Details
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg">
                    <Building className="w-5 h-5 text-slate-500" />
                    <div>
                      <p className="text-xs text-slate-500">Organization Name</p>
                      <p className="text-sm font-medium text-slate-800">{profile.client.name}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg">
                    <Sparkles className="w-5 h-5 text-slate-500" />
                    <div>
                      <p className="text-xs text-slate-500">Branch / Unique Code</p>
                      <p className="text-sm font-bold text-slate-800 uppercase font-mono">{profile.client.uniqueCode}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg">
                    <div className={`w-2 h-2 rounded-full ${profile.client.status === 'ACTIVE' ? 'bg-emerald-500' : 'bg-red-500'}`}></div>
                    <div>
                      <p className="text-xs text-slate-500">Organization Status</p>
                      <p className="text-sm font-semibold text-slate-800">{profile.client.status}</p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Subscription Information */}
            <div className="bg-white rounded-xl sm:rounded-2xl shadow-sm p-4 sm:p-6 border border-slate-200">
              <h2 className="text-xl font-semibold text-slate-800 mb-4 flex items-center gap-2">
                <CreditCard className="w-5 h-5 text-slate-500" />
                Subscription Details
              </h2>
              {profile.subscription ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg">
                    <CreditCard className="w-5 h-5 text-slate-500" />
                    <div>
                      <p className="text-xs text-slate-500">Plan Tier</p>
                      <p className="text-sm font-bold text-slate-800 uppercase">{profile.subscription.planName}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg">
                    <Shield className="w-5 h-5 text-slate-500" />
                    <div>
                      <p className="text-xs text-slate-500">Billing Status</p>
                      <span className={`inline-flex px-2 py-0.5 rounded text-xs font-semibold ${
                        profile.subscription.status === 'ACTIVE' ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'
                      }`}>
                        {profile.subscription.status}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg">
                    <Calendar className="w-5 h-5 text-slate-500" />
                    <div>
                      <p className="text-xs text-slate-500">Activation Date</p>
                      <p className="text-sm font-medium text-slate-800">
                        {new Date(profile.subscription.startDate).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg">
                    <Calendar className="w-5 h-5 text-slate-500" />
                    <div>
                      <p className="text-xs text-slate-500">Renewal Date</p>
                      <p className="text-sm font-medium text-slate-800">
                        {profile.subscription.endDate ? new Date(profile.subscription.endDate).toLocaleDateString() : 'N/A (Lifetime)'}
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl text-center space-y-2">
                  <p className="text-slate-500 text-sm font-medium">No active subscription plan configured.</p>
                  <p className="text-xs text-slate-400">Please contact the super admin to setup a subscription plan for your organization.</p>
                </div>
              )}
            </div>

          </div>

          {/* Sidebar */}
          <div className="space-y-4 sm:space-y-6">
            
            {/* Quick Actions */}
            <div className="bg-white rounded-xl sm:rounded-2xl shadow-sm p-4 sm:p-6 border border-slate-200">
              <h3 className="text-lg font-semibold text-slate-800 mb-4">Quick Actions</h3>
              <div className="space-y-3">
                <button className="w-full flex items-center gap-3 p-3 text-left bg-slate-50 hover:bg-slate-100 rounded-lg transition-colors duration-200">
                  <Edit className="w-5 h-5 text-slate-600" />
                  <span className="text-sm font-medium text-slate-800">Edit Details</span>
                </button>
                <button className="w-full flex items-center gap-3 p-3 text-left bg-slate-50 hover:bg-slate-100 rounded-lg transition-colors duration-200">
                  <Settings className="w-5 h-5 text-slate-600" />
                  <span className="text-sm font-medium text-slate-800">Security Settings</span>
                </button>
              </div>
            </div>

            {/* Error testing component */}
            <ErrorTriggerTest />
          </div>
        </div>
      </div>
    </div>
  );
}
