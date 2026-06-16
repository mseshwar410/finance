import React, { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as Yup from 'yup';
import { toast } from 'sonner';
import { useLocation, useNavigate } from 'react-router-dom';
import { Shield, AlertCircle, Save, ArrowLeft, RefreshCw } from 'lucide-react';
import { useUpdateUserRoleMutation, useGetRolesQuery } from '~services/apiSlice';

const schema = Yup.object({
  roleId: Yup.string()
    .required("Please select a role"),
});

export default function RoleControl() {
  const location = useLocation();
  const navigate = useNavigate();
  const { userId, userName, currentRoleId } = location.state || {};

  // Redirect if no user data was passed via state
  useEffect(() => {
    if (!userId) {
      toast.error("Please select a user first");
      navigate('/users/add');
    }
  }, [userId, navigate]);

  const { data: rolesData, isLoading: isRolesLoading } = useGetRolesQuery();
  const [updateUserRole, { isLoading: isUpdating }] = useUpdateUserRoleMutation();

  const { register, handleSubmit, formState: { errors } } = useForm({
    resolver: yupResolver(schema),
    defaultValues: { roleId: currentRoleId || '' }
  });

  const rawRoles = rolesData?.data?.roles || rolesData?.roles || [];
  const rolesList = Array.isArray(rawRoles) ? rawRoles.filter(r => r.code !== 'SUPER_ADMIN' && r.code !== 'ADMIN') : [];

  const onSubmit = async (data) => {
    try {
      await updateUserRole({ id: userId, roleId: data.roleId }).unwrap();
      toast.success(`Role for ${userName} updated successfully!`);
      navigate('/users/add');
    } catch (err) {
      console.error(err);
      const msg = err?.data?.message || err.message || 'Failed to update user role';
      toast.error(msg);
    }
  };

  if (!userId) return null;

  return (
    <div className="bg-gradient-to-br from-slate-50 to-slate-100 p-3 sm:p-4 md:p-6 min-h-screen flex items-center justify-center">
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 w-full max-w-md overflow-hidden">
        
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 bg-slate-50/50">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-lg text-white bg-indigo-500">
              <Shield size={16} />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-bold text-slate-800">
                Change User Role
              </h2>
              <p className="text-[10px] sm:text-xs text-slate-400">Update system access level for {userName}</p>
            </div>
          </div>
          <button
            onClick={() => navigate('/users/add')}
            className="inline-flex items-center gap-1 text-slate-500 hover:text-slate-800 transition-colors text-xs font-semibold"
          >
            <ArrowLeft size={14} />
            Back
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit(onSubmit)} className="p-5 flex flex-col gap-4">
          
          {/* User Display */}
          <div className="bg-slate-50 border border-slate-100 rounded-xl p-3 text-xs sm:text-sm text-slate-600">
            <span className="font-semibold text-slate-500 block mb-0.5">Target Account</span>
            <span className="font-bold text-slate-800">{userName}</span>
          </div>

          {/* Role Selection */}
          <div className="space-y-1">
            <label className="flex items-center gap-1.5 text-slate-700 font-semibold text-xs sm:text-sm">
              <Shield size={14} className="text-slate-400" />
              Access Role
            </label>
            {isRolesLoading ? (
              <div className="flex items-center gap-2 text-slate-500 text-sm py-2">
                <RefreshCw size={14} className="animate-spin" />
                Loading roles list...
              </div>
            ) : (
              <select
                {...register("roleId")}
                disabled={isUpdating}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-800 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all duration-200 text-sm cursor-pointer"
              >
                <option value="">Select Role</option>
                {rolesList.map(role => (
                  <option key={role.id} value={role.id}>{role.name}</option>
                ))}
              </select>
            )}
            {errors.roleId && (
              <div className="flex items-center gap-1 text-rose-500 text-xs mt-0.5">
                <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
                {errors.roleId.message}
              </div>
            )}
          </div>

          {/* Submit Button */}
          <div className="flex gap-3 mt-2 border-t border-slate-100 pt-4">
            <button
              type="submit"
              disabled={isUpdating || isRolesLoading}
              className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-white font-bold transition-all shadow-md text-xs sm:text-sm cursor-pointer bg-gradient-to-r from-indigo-500 to-indigo-600 shadow-indigo-500/20 hover:from-indigo-600 hover:to-indigo-700"
            >
              <Save size={16} />
              {isUpdating ? 'Saving...' : 'Update Role'}
            </button>
          </div>
        </form>

      </div>
    </div>
  );
}
