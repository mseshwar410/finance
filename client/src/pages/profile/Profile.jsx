import React from 'react';
import { useAuth } from '../../authentication/AuthContext';
import { User, Mail, Phone, Shield, Calendar, MapPin, Edit, Settings } from 'lucide-react';

export default function Profile() {
  const { user } = useAuth();

  // Mock profile data - in real app this would come from API
  const profileData = {
    name: user?.name || 'User',
    email: 'user@lms.com',
    phone: user?.mobile || 'N/A',
    role: user?.role || 'user',
    joinDate: '2024-01-15',
    location: 'Mumbai, Maharashtra',
    department: 'Operations',
    lastLogin: new Date().toLocaleDateString(),
    status: 'Active'
  };

  const getRoleBadgeColor = (role) => {
    switch (role) {
      case 'superadmin': return 'bg-purple-100 text-purple-800';
      case 'admin': return 'bg-blue-100 text-blue-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-3 sm:p-4 md:p-6">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="bg-white rounded-xl sm:rounded-2xl shadow-sm p-4 sm:p-6 mb-6 border border-slate-200">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-purple-600 rounded-2xl flex items-center justify-center shadow-lg">
                <User className="w-8 h-8 text-white" />
              </div>
              <div>
                <h1 className="text-2xl lg:text-3xl font-bold text-slate-800">{profileData.name}</h1>
                <p className="text-slate-600 mt-1">User Profile & Settings</p>
              </div>
            </div>
            <div className="flex gap-3">
              <button className="flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50 transition-all duration-200">
                <Edit size={16} />
                Edit Profile
              </button>
              <button className="flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50 transition-all duration-200">
                <Settings size={16} />
                Settings
              </button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
          {/* Profile Info Card */}
          <div className="lg:col-span-2 space-y-4 sm:space-y-6">
            {/* Basic Information */}
            <div className="bg-white rounded-xl sm:rounded-2xl shadow-sm p-4 sm:p-6 border border-slate-200">
              <h2 className="text-xl font-semibold text-slate-800 mb-4">Basic Information</h2>
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg">
                    <User className="w-5 h-5 text-slate-500" />
                    <div>
                      <p className="text-xs text-slate-500">Full Name</p>
                      <p className="text-sm font-medium text-slate-800">{profileData.name}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg">
                    <Mail className="w-5 h-5 text-slate-500" />
                    <div>
                      <p className="text-xs text-slate-500">Email</p>
                      <p className="text-sm font-medium text-slate-800">{profileData.email}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg">
                    <Phone className="w-5 h-5 text-slate-500" />
                    <div>
                      <p className="text-xs text-slate-500">Phone</p>
                      <p className="text-sm font-medium text-slate-800">{profileData.phone}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg">
                    <MapPin className="w-5 h-5 text-slate-500" />
                    <div>
                      <p className="text-xs text-slate-500">Location</p>
                      <p className="text-sm font-medium text-slate-800">{profileData.location}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Account Information */}
            <div className="bg-white rounded-xl sm:rounded-2xl shadow-sm p-4 sm:p-6 border border-slate-200">
              <h2 className="text-xl font-semibold text-slate-800 mb-4">Account Information</h2>
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg">
                    <Shield className="w-5 h-5 text-slate-500" />
                    <div>
                      <p className="text-xs text-slate-500">Role</p>
                      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getRoleBadgeColor(profileData.role)}`}>
                        {profileData.role.charAt(0).toUpperCase() + profileData.role.slice(1)}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg">
                    <Calendar className="w-5 h-5 text-slate-500" />
                    <div>
                      <p className="text-xs text-slate-500">Join Date</p>
                      <p className="text-sm font-medium text-slate-800">{profileData.joinDate}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg">
                    <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                    <div>
                      <p className="text-xs text-slate-500">Status</p>
                      <p className="text-sm font-medium text-slate-800">{profileData.status}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg">
                    <Calendar className="w-5 h-5 text-slate-500" />
                    <div>
                      <p className="text-xs text-slate-500">Last Login</p>
                      <p className="text-sm font-medium text-slate-800">{profileData.lastLogin}</p>
                    </div>
                  </div>
                </div>
              </div>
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
                  <span className="text-sm font-medium text-slate-800">Edit Profile</span>
                </button>
                <button className="w-full flex items-center gap-3 p-3 text-left bg-slate-50 hover:bg-slate-100 rounded-lg transition-colors duration-200">
                  <Settings className="w-5 h-5 text-slate-600" />
                  <span className="text-sm font-medium text-slate-800">Account Settings</span>
                </button>
                <button className="w-full flex items-center gap-3 p-3 text-left bg-red-50 hover:bg-red-100 rounded-lg transition-colors duration-200">
                  <Shield className="w-5 h-5 text-red-600" />
                  <span className="text-sm font-medium text-red-800">Change Password</span>
                </button>
              </div>
            </div>

            {/* Activity Summary */}
            <div className="bg-white rounded-xl sm:rounded-2xl shadow-sm p-4 sm:p-6 border border-slate-200">
              <h3 className="text-lg font-semibold text-slate-800 mb-4">Activity Summary</h3>
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-slate-600">Total Logins</span>
                  <span className="text-sm font-semibold text-slate-800">42</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-slate-600">Last Activity</span>
                  <span className="text-sm font-semibold text-slate-800">Today</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-slate-600">Account Age</span>
                  <span className="text-sm font-semibold text-slate-800">3 months</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
