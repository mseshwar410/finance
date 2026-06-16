import React, { useState, useMemo } from 'react';
import { useForm, FormProvider } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as Yup from 'yup';
import { toast } from 'sonner';
import { 
  Plus, 
  RefreshCw, 
  Search, 
  AlertCircle,
  Users,
  Save,
  Key,
  Trash2,
  Shield,
  CheckCircle2,
  Lock,
  Mail,
  User,
  Phone
} from 'lucide-react';
import { 
  useGetUsersQuery,
  useCreateUserMutation,
  useToggleUserStatusMutation,
  useDeleteUserMutation,
  useGetRolesQuery
} from '~services/apiSlice';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../authentication/AuthContext';

const userSchema = Yup.object({
  name: Yup.string()
    .required("Name is required")
    .min(2, "Name must be at least 2 characters")
    .max(50, "Name must be at most 50 characters"),
  email: Yup.string()
    .email("Invalid email format")
    .required("Email is required"),
  phone: Yup.string()
    .matches(/^\d{10}$/, "Phone number must be exactly 10 digits")
    .required("Phone number is required"),
  password: Yup.string()
    .required("Password is required")
    .min(6, "Password must be at least 6 characters"),
  roleId: Yup.string()
    .required("Role is required"),
});

const defaultValues = {
  name: '',
  email: '',
  phone: '',
  password: '',
  roleId: '',
};

export default function AddUsers() {
  const navigate = useNavigate();
  const { user: loggedInUser } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [statusUpdatingId, setStatusUpdatingId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  
  // API Queries and Mutations
  const { data: usersList, isLoading: isUsersLoading, refetch } = useGetUsersQuery();
  const { data: rolesData, isLoading: isRolesLoading } = useGetRolesQuery();
  const [createUser, { isLoading: isCreating }] = useCreateUserMutation();
  const [toggleUserStatus] = useToggleUserStatusMutation();
  const [deleteUser] = useDeleteUserMutation();

  // Setup Form
  const methods = useForm({
    resolver: yupResolver(userSchema),
    defaultValues
  });

  const { reset, handleSubmit, register, setValue, formState: { errors } } = methods;

  // Extract roles list
  const rawRoles = rolesData?.data?.roles || rolesData?.roles || [];
  const rolesList = Array.isArray(rawRoles) ? rawRoles.filter(r => r.code !== 'SUPER_ADMIN' && r.code !== 'ADMIN') : [];

  // Automatically select the 'Staff' role by default when roles list loads
  React.useEffect(() => {
    if (rolesList.length > 0) {
      const staffRole = rolesList.find(r => r.name?.toLowerCase() === 'staff');
      if (staffRole) {
        setValue('roleId', staffRole.id);
      }
    }
  }, [rolesList, setValue]);

  // Map roles for quick lookup
  const roleLookup = useMemo(() => {
    const map = {};
    if (Array.isArray(rawRoles)) {
      rawRoles.forEach(role => {
        map[role.id] = role.name;
      });
    }
    return map;
  }, [rawRoles]);

  // Handle Form Submission (Create Staff User)
  const onSubmit = async (data) => {
    try {
      await createUser(data).unwrap();
      toast.success('Staff user created successfully!');
      const staffRole = rolesList.find(r => r.name?.toLowerCase() === 'staff');
      reset({
        ...defaultValues,
        roleId: staffRole ? staffRole.id : ''
      });
      refetch();
    } catch (err) {
      console.error(err);
      const msg = err?.data?.message || err.message || 'Failed to create user';
      toast.error(msg);
    }
  };

  // Toggle user status (Active / Inactive)
  const handleToggleStatus = async (userRecord) => {
    try {
      setStatusUpdatingId(userRecord.id);
      const newStatus = userRecord.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
      await toggleUserStatus({
        id: userRecord.id,
        status: newStatus
      }).unwrap();
      
      toast.success(`User status updated to ${newStatus}`);
      refetch();
    } catch (err) {
      console.error(err);
      toast.error('Failed to update status');
    } finally {
      setStatusUpdatingId(null);
    }
  };

  // Delete User
  const handleDeleteUser = async (userId) => {
    if (!window.confirm("Are you sure you want to delete this user? This action cannot be undone.")) {
      return;
    }
    try {
      setDeletingId(userId);
      await deleteUser(userId).unwrap();
      toast.success('User deleted successfully');
      refetch();
    } catch (err) {
      console.error(err);
      toast.error('Failed to delete user');
    } finally {
      setDeletingId(null);
    }
  };

  // Normalize users list
  const users = usersList?.data || usersList || [];

  // Filtered users based on search query
  const filteredUsers = useMemo(() => {
    let list = users;
    if (loggedInUser?.role === 'staff') {
      list = users.filter(u => u.id === loggedInUser.id);
    }
    if (!searchQuery) return list;
    const query = searchQuery.toLowerCase();
    return list.filter(u => 
      u.name.toLowerCase().includes(query) ||
      u.email.toLowerCase().includes(query) ||
      (u.phone && u.phone.includes(query)) ||
      (roleLookup[u.roleId] && roleLookup[u.roleId].toLowerCase().includes(query))
    );
  }, [users, searchQuery, roleLookup, loggedInUser]);

  return (
    <div className="bg-gradient-to-br from-slate-50 to-slate-100 p-3 sm:p-4 md:p-6 min-h-screen">
      <div className="max-w-7xl mx-auto flex flex-col gap-4 sm:gap-6">
        
        {/* Header Bar */}
        <div className="bg-white rounded-2xl shadow-sm p-4 border border-slate-200">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="bg-gradient-to-tr from-green-500 to-emerald-600 p-2.5 rounded-xl text-white shadow-md shadow-green-500/20">
                <Users size={22} />
              </div>
              <div>
                <h1 className="text-lg sm:text-xl font-black text-slate-800 leading-tight">User Management</h1>
                <p className="text-slate-500 text-xs sm:text-sm">Manage staff roles, access privileges, and security</p>
              </div>
            </div>
            <button
              onClick={() => refetch()}
              className="flex items-center justify-center gap-1.5 px-4 py-2 border border-slate-200 rounded-xl text-slate-700 hover:bg-slate-50 transition-all font-semibold text-xs sm:text-sm shadow-sm cursor-pointer self-start sm:self-auto"
            >
              <RefreshCw size={14} />
              Reload List
            </button>
          </div>
        </div>

        {/* Main Workspace Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* Create User Form Panel */}
          {loggedInUser?.role !== 'staff' && (
            <div className="lg:col-span-4">
              <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden sticky top-6">
                
                {/* Form Title Header */}
                <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 bg-slate-50/50">
                  <div className="flex items-center gap-2">
                    <div className="p-2 rounded-lg text-white bg-green-500">
                      <Plus size={16} />
                    </div>
                    <h2 className="text-sm sm:text-base font-bold text-slate-800">
                      Create Staff User
                    </h2>
                  </div>
                </div>

                {/* Form Body */}
                <FormProvider {...methods}>
                  <form onSubmit={handleSubmit(onSubmit)} className="p-5 flex flex-col gap-4">
                    
                    {/* Name */}
                    <div className="space-y-1">
                      <label className="flex items-center gap-1.5 text-slate-700 font-semibold text-xs sm:text-sm">
                        <User size={14} className="text-slate-400" />
                        Full Name
                      </label>
                      <input
                        {...register("name")}
                        type="text"
                        placeholder="e.g. John Doe"
                        disabled={isCreating}
                        className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-800 placeholder:text-slate-400 focus:ring-2 focus:ring-green-500/20 focus:border-green-500 outline-none transition-all duration-200 text-sm"
                      />
                      {errors.name && (
                        <div className="flex items-center gap-1 text-rose-500 text-xs mt-0.5">
                          <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
                          {errors.name.message}
                        </div>
                      )}
                    </div>

                    {/* Email */}
                    <div className="space-y-1">
                      <label className="flex items-center gap-1.5 text-slate-700 font-semibold text-xs sm:text-sm">
                        <Mail size={14} className="text-slate-400" />
                        Email Address
                      </label>
                      <input
                        {...register("email")}
                        type="email"
                        placeholder="john@example.com"
                        disabled={isCreating}
                        className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-800 placeholder:text-slate-400 focus:ring-2 focus:ring-green-500/20 focus:border-green-500 outline-none transition-all duration-200 text-sm"
                      />
                      {errors.email && (
                        <div className="flex items-center gap-1 text-rose-500 text-xs mt-0.5">
                          <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
                          {errors.email.message}
                        </div>
                      )}
                    </div>

                    {/* Phone */}
                    <div className="space-y-1">
                      <label className="flex items-center gap-1.5 text-slate-700 font-semibold text-xs sm:text-sm">
                        <Phone size={14} className="text-slate-400" />
                        Mobile Number
                      </label>
                      <input
                        {...register("phone")}
                        type="text"
                        placeholder="10-digit number"
                        disabled={isCreating}
                        maxLength={10}
                        className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-800 placeholder:text-slate-400 focus:ring-2 focus:ring-green-500/20 focus:border-green-500 outline-none transition-all duration-200 text-sm"
                      />
                      {errors.phone && (
                        <div className="flex items-center gap-1 text-rose-500 text-xs mt-0.5">
                          <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
                          {errors.phone.message}
                        </div>
                      )}
                    </div>

                    {/* Password */}
                    <div className="space-y-1">
                      <label className="flex items-center gap-1.5 text-slate-700 font-semibold text-xs sm:text-sm">
                        <Lock size={14} className="text-slate-400" />
                        Password
                      </label>
                      <input
                        {...register("password")}
                        type="password"
                        placeholder="Minimum 6 characters"
                        disabled={isCreating}
                        className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-800 placeholder:text-slate-400 focus:ring-2 focus:ring-green-500/20 focus:border-green-500 outline-none transition-all duration-200 text-sm"
                      />
                      {errors.password && (
                        <div className="flex items-center gap-1 text-rose-500 text-xs mt-0.5">
                          <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
                          {errors.password.message}
                        </div>
                      )}
                    </div>

                    {/* Role Selection */}
                    <div className="space-y-1">
                      <label className="flex items-center gap-1.5 text-slate-700 font-semibold text-xs sm:text-sm">
                        <Shield size={14} className="text-slate-400" />
                        Assign Role
                      </label>
                      <select
                        {...register("roleId")}
                        disabled={isCreating || isRolesLoading}
                        className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-800 focus:ring-2 focus:ring-green-500/20 focus:border-green-500 outline-none transition-all duration-200 text-sm cursor-pointer"
                      >
                        <option value="">Select Role</option>
                        {rolesList.map(role => (
                          <option key={role.id} value={role.id}>{role.name}</option>
                        ))}
                      </select>
                      {errors.roleId && (
                        <div className="flex items-center gap-1 text-rose-500 text-xs mt-0.5">
                          <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
                          {errors.roleId.message}
                        </div>
                      )}
                    </div>

                    {/* Submit Button */}
                    <div className="pt-2 flex gap-3">
                      <button
                        type="button"
                        onClick={() => reset(defaultValues)}
                        disabled={isCreating}
                        className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 transition-all font-semibold text-xs sm:text-sm cursor-pointer disabled:opacity-50"
                      >
                        Reset
                      </button>
                      <button
                        type="submit"
                        disabled={isCreating}
                        className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-white font-bold transition-all shadow-md text-xs sm:text-sm cursor-pointer bg-gradient-to-r from-green-500 to-emerald-600 shadow-green-500/20 hover:from-green-600 hover:to-emerald-700"
                      >
                        <Save size={16} />
                        {isCreating ? 'Saving...' : 'Create User'}
                      </button>
                    </div>
                  </form>
                </FormProvider>

              </div>
            </div>
          )}

          {/* User Directory Table Panel */}
          <div className={loggedInUser?.role === 'staff' ? "lg:col-span-12 flex flex-col gap-4" : "lg:col-span-8 flex flex-col gap-4"}>
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden flex flex-col">
              
              {/* List Header and Search */}
              <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50/20">
                <div className="flex items-center gap-2.5">
                  <div className="bg-slate-100 p-2 rounded-xl text-slate-600">
                    <Users size={18} />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-800">Staff & Users</h3>
                    <p className="text-slate-400 text-xs">Directory of active users in this organization</p>
                  </div>
                </div>

                {/* Quick Search */}
                <div className="relative max-w-xs w-full">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
                    <Search size={16} />
                  </span>
                  <input
                    type="text"
                    placeholder="Search users by name, email..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-xl text-xs sm:text-sm focus:ring-2 focus:ring-green-500/20 focus:border-green-500 outline-none transition-all text-slate-700"
                  />
                </div>
              </div>

              {/* Table Content */}
              <div className="overflow-x-auto">
                {isUsersLoading ? (
                  <div className="p-8 text-center text-slate-500 flex flex-col items-center justify-center gap-2">
                    <RefreshCw className="animate-spin text-green-500" size={24} />
                    <span className="text-sm font-medium">Loading users list...</span>
                  </div>
                ) : filteredUsers.length === 0 ? (
                  <div className="p-12 text-center text-slate-500 flex flex-col items-center justify-center gap-3">
                    <div className="text-5xl">👥</div>
                    <h4 className="text-sm font-bold text-slate-700">No Users Found</h4>
                    <p className="text-xs text-slate-400 max-w-xs">
                      {searchQuery ? 'No match found for your search.' : 'Add your first staff user to manage the organization.'}
                    </p>
                  </div>
                ) : (
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 text-[11px] sm:text-xs font-bold text-slate-500 uppercase border-b border-slate-100">
                        <th className="py-3.5 px-4 sm:px-6">S.No</th>
                        <th className="py-3.5 px-4 sm:px-6">User Details</th>
                        <th className="py-3.5 px-4 sm:px-6">Contact Info</th>
                        <th className="py-3.5 px-4 sm:px-6">Role</th>
                        <th className="py-3.5 px-4 sm:px-6 text-center">Status</th>
                        <th className="py-3.5 px-4 sm:px-6 text-center">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredUsers.map((userRecord, index) => {
                        const roleName = roleLookup[userRecord.roleId] || userRecord.role?.name || 'N/A';
                        const isActive = userRecord.status === 'ACTIVE';
                        return (
                          <tr 
                            key={userRecord.id}
                            className="hover:bg-slate-50/50 transition-colors text-xs sm:text-sm"
                          >
                            <td className="py-3.5 px-4 sm:px-6 font-semibold text-slate-400">
                              {index + 1}
                            </td>
                            <td className="py-3.5 px-4 sm:px-6">
                              <div className="flex flex-col">
                                <span className="font-bold text-slate-800">{userRecord.name}</span>
                                <span className="text-slate-400 text-[10px] sm:text-xs font-medium">{userRecord.email}</span>
                              </div>
                            </td>
                            <td className="py-3.5 px-4 sm:px-6 font-semibold text-slate-700">
                              {userRecord.phone || 'N/A'}
                            </td>
                            <td className="py-3.5 px-4 sm:px-6">
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold bg-slate-100 text-slate-700 border border-slate-200">
                                <Shield size={12} className="text-slate-400" />
                                {roleName}
                              </span>
                            </td>
                            <td className="py-3.5 px-4 sm:px-6 text-center">
                              {loggedInUser?.role === 'staff' ? (
                                <span className={`inline-flex items-center justify-center gap-1.5 w-[96px] py-1 rounded-full text-[10px] sm:text-xs font-bold uppercase border ${
                                  isActive
                                    ? 'bg-green-50 text-green-700 border-green-200/50'
                                    : 'bg-rose-50 text-rose-700 border-rose-200/50'
                                }`}>
                                  <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${isActive ? 'bg-green-500' : 'bg-rose-500'}`}></span>
                                  <span>{userRecord.status}</span>
                                </span>
                              ) : (
                                <button
                                  onClick={() => handleToggleStatus(userRecord)}
                                  disabled={statusUpdatingId === userRecord.id}
                                  className={`inline-flex items-center justify-center gap-1.5 w-[96px] py-1 rounded-full text-[10px] sm:text-xs font-bold uppercase transition-all shadow-sm cursor-pointer ${
                                    statusUpdatingId === userRecord.id
                                      ? 'bg-slate-50 text-slate-500 border border-slate-200 cursor-wait'
                                      : isActive
                                      ? 'bg-green-50 text-green-700 border border-green-200/50 hover:bg-green-100'
                                      : 'bg-rose-50 text-rose-700 border border-rose-200/50 hover:bg-rose-100'
                                  }`}
                                >
                                  {statusUpdatingId === userRecord.id ? (
                                    <RefreshCw className="animate-spin text-slate-500 flex-shrink-0" size={10} />
                                  ) : (
                                    <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${isActive ? 'bg-green-500' : 'bg-rose-500'}`}></span>
                                  )}
                                  <span>
                                    {statusUpdatingId === userRecord.id ? 'Loading...' : userRecord.status}
                                  </span>
                                </button>
                              )}
                            </td>
                            <td className="py-3.5 px-4 sm:px-6 text-center">
                              <div className="flex items-center justify-center gap-2">
                                <button
                                  onClick={() => navigate('/users/password', { state: { userId: userRecord.id, userName: userRecord.name } })}
                                  title="Change Password"
                                  className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800 transition-colors cursor-pointer"
                                >
                                  <Lock size={15} />
                                </button>
                                {loggedInUser?.role !== 'staff' && (
                                  <>
                                    <button
                                      onClick={() => navigate('/users/roles', { state: { userId: userRecord.id, userName: userRecord.name, currentRoleId: userRecord.roleId } })}
                                      title="Change Role"
                                      className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800 transition-colors cursor-pointer"
                                    >
                                      <Shield size={15} />
                                    </button>
                                    <button
                                      onClick={() => handleDeleteUser(userRecord.id)}
                                      disabled={deletingId === userRecord.id}
                                      title="Delete User"
                                      className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 hover:text-rose-700 transition-colors cursor-pointer disabled:opacity-50"
                                    >
                                      <Trash2 size={15} />
                                    </button>
                                  </>
                                )}
                              </div>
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
