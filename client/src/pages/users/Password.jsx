import React, { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as Yup from 'yup';
import { toast } from 'sonner';
import { useLocation, useNavigate } from 'react-router-dom';
import { Lock, AlertCircle, Save, ArrowLeft, Key } from 'lucide-react';
import { useChangePasswordMutation } from '~services/apiSlice';

const schema = Yup.object({
  password: Yup.string()
    .required("New password is required")
    .min(6, "Password must be at least 6 characters"),
  confirmPassword: Yup.string()
    .required("Please confirm your password")
    .oneOf([Yup.ref('password')], "Passwords must match"),
});

export default function PasswordChange() {
  const location = useLocation();
  const navigate = useNavigate();
  const { userId, userName } = location.state || {};

  // Redirect if no user data was passed via state
  useEffect(() => {
    if (!userId) {
      toast.error("Please select a user first");
      navigate('/users/add');
    }
  }, [userId, navigate]);

  const [changePassword, { isLoading }] = useChangePasswordMutation();

  const { register, handleSubmit, formState: { errors }, reset } = useForm({
    resolver: yupResolver(schema),
    defaultValues: { password: '', confirmPassword: '' }
  });

  const onSubmit = async (data) => {
    try {
      await changePassword({ id: userId, password: data.password }).unwrap();
      toast.success(`Password for ${userName} updated successfully!`);
      reset();
      navigate('/users/add');
    } catch (err) {
      console.error(err);
      const msg = err?.data?.message || err.message || 'Failed to change password';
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
            <div className="p-2 rounded-lg text-white bg-amber-500">
              <Key size={16} />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-bold text-slate-800">
                Change Password
              </h2>
              <p className="text-[10px] sm:text-xs text-slate-400">Update credentials for {userName}</p>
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

          {/* New Password */}
          <div className="space-y-1">
            <label className="flex items-center gap-1.5 text-slate-700 font-semibold text-xs sm:text-sm">
              <Lock size={14} className="text-slate-400" />
              New Password
            </label>
            <input
              {...register("password")}
              type="password"
              placeholder="Enter new password"
              disabled={isLoading}
              className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-800 placeholder:text-slate-400 focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 outline-none transition-all duration-200 text-sm"
            />
            {errors.password && (
              <div className="flex items-center gap-1 text-rose-500 text-xs mt-0.5">
                <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
                {errors.password.message}
              </div>
            )}
          </div>

          {/* Confirm Password */}
          <div className="space-y-1">
            <label className="flex items-center gap-1.5 text-slate-700 font-semibold text-xs sm:text-sm">
              <Lock size={14} className="text-slate-400" />
              Confirm Password
            </label>
            <input
              {...register("confirmPassword")}
              type="password"
              placeholder="Confirm new password"
              disabled={isLoading}
              className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-800 placeholder:text-slate-400 focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 outline-none transition-all duration-200 text-sm"
            />
            {errors.confirmPassword && (
              <div className="flex items-center gap-1 text-rose-500 text-xs mt-0.5">
                <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
                {errors.confirmPassword.message}
              </div>
            )}
          </div>

          {/* Submit Button */}
          <div className="flex gap-3 mt-2 border-t border-slate-100 pt-4">
            <button
              type="submit"
              disabled={isLoading}
              className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-white font-bold transition-all shadow-md text-xs sm:text-sm cursor-pointer bg-gradient-to-r from-amber-500 to-orange-600 shadow-amber-500/20 hover:from-amber-600 hover:to-orange-700"
            >
              <Save size={16} />
              {isLoading ? 'Updating...' : 'Update Password'}
            </button>
          </div>
        </form>

      </div>
    </div>
  );
}
