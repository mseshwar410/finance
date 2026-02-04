import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import * as Yup from "yup";
import { useState } from "react";
import { LogIn, AlertCircle, CheckCircle2, Loader2, Smartphone, Lock, Eye, EyeOff } from "lucide-react";
import { Link } from "react-router-dom";

import { useAuth } from "../../authentication/AuthContext";
import { useRoleRedirect } from "../../authentication/useRoleRedirect";

export default function Login() {
  const { login } = useAuth();
  const { redirectByRole } = useRoleRedirect();
  const [isLoading, setIsLoading] = useState(false);
  const [apiError, setApiError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loginSuccess, setLoginSuccess] = useState(false);

  const { user } = useAuth();
  if (user) {
      redirectByRole(user.role);
  }

  // Validation Schema
  const schema = Yup.object({
    identifier: Yup.string()
      .required("Email or mobile number is required")
      .test("email-or-mobile", "Must be a valid email or 10-digit mobile number", function(value) {
        if (!value) return false;
        // Check if it's a valid email
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (emailRegex.test(value)) return true;
        // Check if it's a 10-digit mobile number
        const mobileRegex = /^\d{10}$/;
        return mobileRegex.test(value);
      }),
    password: Yup.string().required("Password is required"),
  });

  // Hook Form
  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm({
    resolver: yupResolver(schema),
  });

  // Submit Handler with real API call
  const onSubmit = async (data) => {
    setIsLoading(true);
    setApiError("");
    setLoginSuccess(false);

    try {
      const response = await login(data.identifier, data.password);

      if (response.success) {
        setLoginSuccess(true);

        // Small delay for success animation
        setTimeout(() => {
          redirectByRole(response.user.role);
        }, 1000);
      } else {
        setApiError(response.error || "Login failed. Please try again.");
      }
    } catch (error) {
      setApiError("Network error. Please check your connection and try again.");
      console.error("Login error:", error);
    } finally {
      setIsLoading(false);
    }
  };

return (
  <div className="min-h-screen w-full bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center px-4 py-6 sm:px-6 sm:py-8 md:px-8">

    {/* Background Pattern */}
    <div className="absolute inset-0 opacity-10">
      <div className="absolute top-20 left-10 w-32 h-32 bg-blue-500/20 rounded-full blur-xl"></div>
      <div className="absolute bottom-20 right-10 w-40 h-40 bg-purple-500/20 rounded-full blur-xl"></div>
      <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-60 h-60 bg-indigo-500/10 rounded-full blur-2xl"></div>
    </div>

    {/* Main Container */}
    <div className="relative w-full max-w-sm sm:max-w-md md:max-w-lg bg-white/10 backdrop-blur-2xl border border-white/20 rounded-2xl sm:rounded-3xl p-6 sm:p-8 md:p-10 shadow-2xl animate-in fade-in-50 duration-700">

      {/* Success Overlay */}
      {loginSuccess && (
        <div className="absolute inset-0 bg-green-500/90 backdrop-blur-sm rounded-2xl sm:rounded-3xl flex items-center justify-center z-10">
          <div className="text-center">
            <CheckCircle2 className="w-16 h-16 text-white mx-auto mb-4 animate-pulse" />
            <h3 className="text-xl font-bold text-white mb-2">Login Successful!</h3>
            <p className="text-green-100">Redirecting to dashboard...</p>
          </div>
        </div>
      )}

      {/* Branding */}
      <div className="text-center mb-8">
        <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-purple-600 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg">
          <LogIn className="w-8 h-8 text-white" />
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-wide">
          Welcome Back
        </h1>
        <p className="text-slate-300 text-sm sm:text-base mt-2">
          Loan Management System
        </p>
      </div>

      {/* API Error Alert */}
      {apiError && (
        <div className="mb-6 p-4 bg-red-500/20 border border-red-500/30 rounded-xl backdrop-blur-sm">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
            <div>
              <h4 className="text-red-300 font-semibold text-sm">Login Failed</h4>
              <p className="text-red-200 text-sm mt-1">{apiError}</p>
            </div>
          </div>
        </div>
      )}

      {/* Form */}
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">

        {/* Email or Mobile */}
        <div className="space-y-3">
          <label className="flex items-center gap-2 text-slate-200 font-semibold text-sm sm:text-base">
            <Smartphone className="w-4 h-4" />
            Email or Mobile Number
          </label>
          <div className="relative">
            <input
              {...register("identifier")}
              type="text"
              placeholder="Enter your email or 10-digit mobile number"
              disabled={isLoading}
              className="w-full px-4 py-4 sm:py-5 rounded-xl bg-white/15 text-white placeholder:text-slate-300/70
                border border-white/20 focus:ring-2 focus:ring-blue-500/50 focus:border-blue-400
                outline-none transition-all duration-200 text-base sm:text-lg backdrop-blur-sm
                disabled:opacity-50 disabled:cursor-not-allowed"
            />
          </div>
          {errors.identifier && (
            <div className="flex items-center gap-2 text-red-300 text-sm">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              {errors.identifier.message}
            </div>
          )}
        </div>

        {/* Password */}
        <div className="space-y-3">
          <label className="flex items-center gap-2 text-slate-200 font-semibold text-sm sm:text-base">
            <Lock className="w-4 h-4" />
            Password
          </label>
          <div className="relative">
            <input
              {...register("password")}
              type={showPassword ? "text" : "password"}
              placeholder="Enter your password"
              disabled={isLoading}
              className="w-full px-4 py-4 sm:py-5 pr-12 rounded-xl bg-white/15 text-white placeholder:text-slate-300/70
                border border-white/20 focus:ring-2 focus:ring-blue-500/50 focus:border-blue-400
                outline-none transition-all duration-200 text-base sm:text-lg backdrop-blur-sm
                disabled:opacity-50 disabled:cursor-not-allowed"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              disabled={isLoading}
              className="absolute right-3 top-1/2 transform -translate-y-1/2 text-slate-300 hover:text-white transition-colors disabled:opacity-50"
            >
              {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
            </button>
          </div>
          {errors.password && (
            <div className="flex items-center gap-2 text-red-300 text-sm">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              {errors.password.message}
            </div>
          )}
        </div>

        {/* Login Button */}
        <button
          type="submit"
          disabled={isLoading}
          className="w-full py-4 sm:py-5 text-base sm:text-lg font-semibold rounded-xl
            bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800
            disabled:from-gray-600 disabled:to-gray-700 disabled:cursor-not-allowed
            text-white shadow-xl shadow-blue-500/30 transition-all duration-200
            active:scale-95 flex items-center justify-center gap-3"
        >
          {isLoading ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              Signing In...
            </>
          ) : (
            <>
              <LogIn className="w-5 h-5" />
              Sign In
            </>
          )}
        </button>
      </form>

      {/* Register Link */}
      <div className="text-center mt-6">
        <p className="text-slate-300 text-sm">
          Don't have an account?{" "}
          <Link to="/register" className="text-blue-400 hover:text-blue-300 font-semibold transition-colors duration-200">
            Create Account
          </Link>
        </p>
      </div>

      {/* Demo Credentials Info */}
     

      {/* Footer */}
      <div className="text-center mt-8 pt-6 border-t border-white/10">
        <p className="text-slate-400 text-xs">
          © {new Date().getFullYear()} LMS System — Secure Login Portal
        </p>
      </div>
    </div>

  </div>
);


}
