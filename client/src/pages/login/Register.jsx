import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import * as Yup from "yup";
import { useState } from "react";
import { UserPlus, AlertCircle, Loader2, Mail, Lock, Eye, EyeOff, Hash, ArrowLeft } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useAuth } from "../../authentication/AuthContext";
import { useRoleRedirect } from "../../authentication/useRoleRedirect";

export default function Register() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const { redirectByRole } = useRoleRedirect();
  const [isLoading, setIsLoading] = useState(false);
  const [apiError, setApiError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Validation Schema
  const schema = Yup.object({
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
    uniqueCode: Yup.string()
      .optional()
      .matches(/^[A-Za-z]{3}$/, "Unique code must be exactly 3 letters")
      .transform((value) => value ? value.toUpperCase() : value),
    password: Yup.string()
      .required("Password is required")
      .min(8, "Password must be at least 8 characters")
      .matches(
        /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/,
        "Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character"
      ),
    confirmPassword: Yup.string()
      .required("Please confirm your password")
      .oneOf([Yup.ref('password')], "Passwords must match"),
  });

  // Hook Form
  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
    watch,
  } = useForm({
    resolver: yupResolver(schema),
  });

  const uniqueCodeValue = watch("uniqueCode");

  // Submit Handler
  const onSubmit = async (data) => {
    setIsLoading(true);
    setApiError("");

    try {
      const registrationData = {
        name: data.name,
        email: data.email,
        phone: data.phone,
        password: data.password,
        uniqueCode: data.uniqueCode || null,
      };

      const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/${import.meta.env.VITE_API_VERSION}/auth/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(registrationData),
      });

      const result = await response.json();

      if (response.ok && result.statusCode === 201) {
        // Show success toast
        toast.success("Account created successfully! Welcome to the system.");

        // Reset the form
        reset();

        // Auto-login the user
        try {
          const loginResponse = await login(data.email, data.password);
          if (loginResponse.success) {
            // Redirect to dashboard based on role
            setTimeout(() => {
              redirectByRole(loginResponse.user.role);
            }, 1000);
          } else {
            // If auto-login fails, redirect to login page
            setTimeout(() => {
              navigate("/login");
            }, 1000);
          }
        } catch (loginError) {
          console.error("Auto-login failed:", loginError);
          // Redirect to login page if auto-login fails
          setTimeout(() => {
            navigate("/login");
          }, 1000);
        }
      } else {
        setApiError(result.message || "Registration failed. Please try again.");
      }
    } catch (error) {
      setApiError("Network error. Please check your connection and try again.");
      console.error("Registration error:", error);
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

        {/* Back to Login */}
        <div className="mb-6">
          <Link
            to="/login"
            className="inline-flex items-center gap-2 text-slate-300 hover:text-white transition-colors duration-200"
          >
            <ArrowLeft size={16} />
            <span className="text-sm">Back to Login</span>
          </Link>
        </div>

        {/* Branding */}
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-gradient-to-br from-green-500 to-blue-600 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg">
            <UserPlus className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-wide">
            Create Account
          </h1>
          <p className="text-slate-300 text-sm sm:text-base mt-2">
            Join the Loan Management System
          </p>
        </div>

        {/* API Error Alert */}
        {apiError && (
          <div className="mb-6 p-4 bg-red-500/20 border border-red-500/30 rounded-xl backdrop-blur-sm">
            <div className="flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
              <div>
                <h4 className="text-red-300 font-semibold text-sm">Registration Failed</h4>
                <p className="text-red-200 text-sm mt-1">{apiError}</p>
              </div>
            </div>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">

          {/* Name */}
          <div className="space-y-3">
            <label className="flex items-center gap-2 text-slate-200 font-semibold text-sm sm:text-base">
              <UserPlus className="w-4 h-4" />
              Full Name
            </label>
            <div className="relative">
              <input
                {...register("name")}
                type="text"
                placeholder="Enter your full name"
                disabled={isLoading}
                className="w-full px-4 py-4 sm:py-5 rounded-xl bg-white/15 text-white placeholder:text-slate-300/70
                  border border-white/20 focus:ring-2 focus:ring-green-500/50 focus:border-green-400
                  outline-none transition-all duration-200 text-base sm:text-lg backdrop-blur-sm
                  disabled:opacity-50 disabled:cursor-not-allowed"
              />
            </div>
            {errors.name && (
              <div className="flex items-center gap-2 text-red-300 text-sm">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                {errors.name.message}
              </div>
            )}
          </div>

          {/* Email */}
          <div className="space-y-3">
            <label className="flex items-center gap-2 text-slate-200 font-semibold text-sm sm:text-base">
              <Mail className="w-4 h-4" />
              Email Address
            </label>
            <div className="relative">
              <input
                {...register("email")}
                type="email"
                placeholder="Enter your email address"
                disabled={isLoading}
                className="w-full px-4 py-4 sm:py-5 rounded-xl bg-white/15 text-white placeholder:text-slate-300/70
                  border border-white/20 focus:ring-2 focus:ring-green-500/50 focus:border-green-400
                  outline-none transition-all duration-200 text-base sm:text-lg backdrop-blur-sm
                  disabled:opacity-50 disabled:cursor-not-allowed"
              />
            </div>
            {errors.email && (
              <div className="flex items-center gap-2 text-red-300 text-sm">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                {errors.email.message}
              </div>
            )}
          </div>

          {/* Phone */}
          <div className="space-y-3">
            <label className="flex items-center gap-2 text-slate-200 font-semibold text-sm sm:text-base">
              <UserPlus className="w-4 h-4" />
              Phone Number
            </label>
            <div className="relative">
              <input
                {...register("phone")}
                type="tel"
                placeholder="Enter 10-digit phone number"
                disabled={isLoading}
                className="w-full px-4 py-4 sm:py-5 rounded-xl bg-white/15 text-white placeholder:text-slate-300/70
                  border border-white/20 focus:ring-2 focus:ring-green-500/50 focus:border-green-400
                  outline-none transition-all duration-200 text-base sm:text-lg backdrop-blur-sm
                  disabled:opacity-50 disabled:cursor-not-allowed"
              />
            </div>
            {errors.phone && (
              <div className="flex items-center gap-2 text-red-300 text-sm">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                {errors.phone.message}
              </div>
            )}
          </div>

          {/* Unique Code */}
          <div className="space-y-3">
            <label className="flex items-center gap-2 text-slate-200 font-semibold text-sm sm:text-base">
              <Hash className="w-4 h-4" />
              Unique Code <span className="text-slate-400 text-xs">(Optional)</span>
            </label>
            <div className="relative">
              <input
                {...register("uniqueCode")}
                type="text"
                placeholder="Enter 3-letter code (optional)"
                disabled={isLoading}
                maxLength={3}
                className="w-full px-4 py-4 sm:py-5 rounded-xl bg-white/15 text-white placeholder:text-slate-300/70
                  border border-white/20 focus:ring-2 focus:ring-green-500/50 focus:border-green-400
                  outline-none transition-all duration-200 text-base sm:text-lg backdrop-blur-sm uppercase
                  disabled:opacity-50 disabled:cursor-not-allowed"
              />
              {uniqueCodeValue && (
                <div className="absolute right-3 top-1/2 transform -translate-y-1/2 text-green-400 text-sm font-mono">
                  {uniqueCodeValue.toUpperCase()}
                </div>
              )}
            </div>
            {errors.uniqueCode && (
              <div className="flex items-center gap-2 text-red-300 text-sm">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                {errors.uniqueCode.message}
              </div>
            )}
            <p className="text-slate-400 text-xs">
              Optional 3-letter code (e.g., ABC, XYZ)
            </p>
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
                placeholder="Create a strong password"
                disabled={isLoading}
                className="w-full px-4 py-4 sm:py-5 pr-12 rounded-xl bg-white/15 text-white placeholder:text-slate-300/70
                  border border-white/20 focus:ring-2 focus:ring-green-500/50 focus:border-green-400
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

          {/* Confirm Password */}
          <div className="space-y-3">
            <label className="flex items-center gap-2 text-slate-200 font-semibold text-sm sm:text-base">
              <Lock className="w-4 h-4" />
              Confirm Password
            </label>
            <div className="relative">
              <input
                {...register("confirmPassword")}
                type={showConfirmPassword ? "text" : "password"}
                placeholder="Confirm your password"
                disabled={isLoading}
                className="w-full px-4 py-4 sm:py-5 pr-12 rounded-xl bg-white/15 text-white placeholder:text-slate-300/70
                  border border-white/20 focus:ring-2 focus:ring-green-500/50 focus:border-green-400
                  outline-none transition-all duration-200 text-base sm:text-lg backdrop-blur-sm
                  disabled:opacity-50 disabled:cursor-not-allowed"
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                disabled={isLoading}
                className="absolute right-3 top-1/2 transform -translate-y-1/2 text-slate-300 hover:text-white transition-colors disabled:opacity-50"
              >
                {showConfirmPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>
            {errors.confirmPassword && (
              <div className="flex items-center gap-2 text-red-300 text-sm">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                {errors.confirmPassword.message}
              </div>
            )}
          </div>

          {/* Register Button */}
          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-4 sm:py-5 text-base sm:text-lg font-semibold rounded-xl
              bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800
              disabled:from-gray-600 disabled:to-gray-700 disabled:cursor-not-allowed
              text-white shadow-xl shadow-green-500/30 transition-all duration-200
              active:scale-95 flex items-center justify-center gap-3"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                Creating Account...
              </>
            ) : (
              <>
                <UserPlus className="w-5 h-5" />
                Create Account
              </>
            )}
          </button>
        </form>

        {/* Login Link */}
        <div className="text-center mt-6">
          <p className="text-slate-300 text-sm">
            Already have an account?{" "}
            <Link to="/login" className="text-green-400 hover:text-green-300 font-semibold transition-colors duration-200">
              Sign In
            </Link>
          </p>
        </div>

        {/* Footer */}
        <div className="text-center mt-8 pt-6 border-t border-white/10">
          <p className="text-slate-400 text-xs">
            © {new Date().getFullYear()} LMS System — User Registration Portal
          </p>
        </div>
      </div>

    </div>
  );
}
