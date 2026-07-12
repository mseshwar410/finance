import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import * as Yup from "yup";
import { useState, useEffect } from "react";
import { LogIn, AlertCircle, CheckCircle2, Loader2, Smartphone, Lock, Eye, EyeOff, Mail, ArrowLeft } from "lucide-react";
import { Link } from "react-router-dom";

import { useAuth } from "../../authentication/AuthContext";
import { useRoleRedirect } from "../../authentication/useRoleRedirect";
import SessionLoader from "../../components/ui/SessionLoader";
import ForgotPassword from "./ForgotPassword";

export default function Login() {
  const { login, user, loading } = useAuth();
  const { redirectByRole } = useRoleRedirect();
  const [isLoading, setIsLoading] = useState(false);
  const [apiError, setApiError] = useState(() => {
    const storedError = sessionStorage.getItem("loginError");
    if (storedError) {
      sessionStorage.removeItem("loginError");
      return storedError;
    }
    return "";
  });
  const [showPassword, setShowPassword] = useState(false);
  const [loginSuccess, setLoginSuccess] = useState(false);

  // Forgot Password state
  const [isForgotPassword, setIsForgotPassword] = useState(false);

  // Validation Schema
  const schema = Yup.object({
    identifier: Yup.string()
      .required("Email or mobile number is required")
      .test("email-or-mobile", "Must be a valid email or 10-digit mobile number", function (value) {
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
  } = useForm({
    resolver: yupResolver(schema),
  });

  useEffect(() => {
    if (!loading && user) {
      redirectByRole(user.role);
    }
  }, [user, loading, redirectByRole]);

  if (loading) {
    return <SessionLoader dark={true} />;
  }

  // Submit Handler for Login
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
    <div className="min-h-screen w-full bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center p-3 sm:p-4">

      {/* Background Pattern */}
      <div className="absolute inset-0 opacity-10 pointer-events-none">
        <div className="absolute top-10 left-10 w-24 h-24 bg-blue-500/20 rounded-full blur-xl"></div>
        <div className="absolute bottom-10 right-10 w-32 h-32 bg-purple-500/20 rounded-full blur-xl"></div>
      </div>

      {/* Main Container */}
      <div className="relative w-full max-w-md bg-white/10 backdrop-blur-2xl border border-white/20 rounded-2xl p-4 sm:p-6 md:p-8 shadow-2xl animate-in fade-in-50 duration-700 my-auto overflow-hidden">

        {/* Success Overlay */}
        {loginSuccess && (
          <div className="absolute inset-0 bg-green-500/95 backdrop-blur-sm rounded-2xl flex items-center justify-center z-10">
            <div className="text-center p-4">
              <CheckCircle2 className="w-12 h-12 text-white mx-auto mb-3 animate-pulse" />
              <h3 className="text-lg font-bold text-white mb-1">Login Successful!</h3>
              <p className="text-green-100 text-xs">Redirecting to dashboard...</p>
            </div>
          </div>
        )}

        {isForgotPassword ? (
          <ForgotPassword onClose={() => setIsForgotPassword(false)} />
        ) : (
          <div>
            {/* Branding in compact layout */}
            <div className="flex items-center gap-3 mb-4 sm:mb-6 border-b border-white/10 pb-4">
              <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-xl flex items-center justify-center shadow-lg">
                <LogIn className="w-5 h-5 text-white" />
              </div>
              <div>
                <h1 className="text-xl sm:text-2xl font-extrabold text-white leading-tight">
                  Welcome Back
                </h1>
                <p className="text-slate-300 text-xs">
                  Loan Management System
                </p>
              </div>
            </div>

            {/* API Error Alert */}
            {apiError && (
              <div className="mb-4 p-3 bg-red-500/20 border border-red-500/30 rounded-xl backdrop-blur-sm">
                <div className="flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" />
                  <div>
                    <h4 className="text-red-300 font-semibold text-xs">Login Failed</h4>
                    <p className="text-red-200 text-xs mt-0.5">{apiError}</p>
                  </div>
                </div>
              </div>
            )}

            {/* Form */}
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">

              {/* Email or Mobile */}
              <div className="space-y-1">
                <label className="flex items-center gap-1.5 text-slate-200 font-semibold text-xs sm:text-sm">
                  <Smartphone className="w-3.5 h-3.5 text-blue-400" />
                  Email or Mobile Number
                </label>
                <input
                  {...register("identifier")}
                  type="text"
                  placeholder="Enter email or 10-digit number"
                  disabled={isLoading}
                  className="w-full px-3 py-2.5 rounded-xl bg-white/10 text-white placeholder:text-slate-400/80
                    border border-white/15 focus:ring-2 focus:ring-blue-500/50 focus:border-blue-400
                    outline-none transition-all duration-200 text-sm backdrop-blur-sm
                    disabled:opacity-50 disabled:cursor-not-allowed"
                />
                {errors.identifier && (
                  <div className="flex items-center gap-1 text-red-300 text-xs mt-0.5">
                    <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
                    {errors.identifier.message}
                  </div>
                )}
              </div>

              {/* Password */}
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="flex items-center gap-1.5 text-slate-200 font-semibold text-xs sm:text-sm">
                    <Lock className="w-3.5 h-3.5 text-blue-400" />
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setIsForgotPassword(true);
                      setForgotError("");
                      setForgotSuccess("");
                    }}
                    className="text-xs text-blue-400 hover:text-blue-300 font-semibold transition-colors"
                  >
                    Forgot Password?
                  </button>
                </div>
                <div className="relative">
                  <input
                    {...register("password")}
                    type={showPassword ? "text" : "password"}
                    placeholder="Enter your password"
                    disabled={isLoading}
                    className="w-full px-3 py-2.5 pr-10 rounded-xl bg-white/10 text-white placeholder:text-slate-400/80
                      border border-white/15 focus:ring-2 focus:ring-blue-500/50 focus:border-blue-400
                      outline-none transition-all duration-200 text-sm backdrop-blur-sm
                      disabled:opacity-50 disabled:cursor-not-allowed"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    disabled={isLoading}
                    className="absolute right-3 top-1/2 transform -translate-y-1/2 text-slate-300 hover:text-white transition-colors disabled:opacity-50"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {errors.password && (
                  <div className="flex items-center gap-1 text-red-300 text-xs mt-0.5">
                    <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
                    {errors.password.message}
                  </div>
                )}
              </div>

              {/* Login Button */}
              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3 text-sm sm:text-base font-semibold rounded-xl mt-2
                  bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800
                  disabled:from-gray-600 disabled:to-gray-700 disabled:cursor-not-allowed
                  text-white shadow-lg shadow-blue-500/20 transition-all duration-200
                  active:scale-95 flex items-center justify-center gap-2"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Signing In...
                  </>
                ) : (
                  <>
                    <LogIn className="w-4 h-4" />
                    Sign In
                  </>
                )}
              </button>
            </form>
          </div>
        )}

        {/* Register Link & Footer */}
        <div className="text-center mt-4 pt-4 border-t border-white/10">
          <p className="text-slate-300 text-xs">
            Don't have an account?{" "}
            <Link to="/register" className="text-blue-400 hover:text-blue-300 font-semibold transition-colors duration-200">
              Create Account
            </Link>
          </p>
          <p className="text-slate-400 text-[10px] mt-2">
            © {new Date().getFullYear()} LMS System — Secure Login Portal
          </p>
        </div>
      </div>

    </div>
  );
}

