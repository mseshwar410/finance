import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import * as Yup from "yup";
import { useState, useEffect } from "react";
import { UserPlus, AlertCircle, Loader2, Mail, Lock, Eye, EyeOff, Hash, ArrowLeft, CheckCircle2 } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useRegisterUserMutation, useCheckUniqueCodeMutation } from "~services/apiSlice";

export default function Register() {
  const navigate = useNavigate();
  const [registerUser, { isLoading }] = useRegisterUserMutation();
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
      .required("Unique code is required")
      .matches(/^[A-Za-z]{3}$/, "Unique code must be exactly 3 letters")
      .transform((value) => value ? value.toUpperCase() : value),
    password: Yup.string()
      .required("Password is required")
      .min(8, "Password must be at least 8 characters")
      .matches(
        /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/,
        "Password must contain uppercase, lowercase, number and special character"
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

  const [checkUniqueCode] = useCheckUniqueCodeMutation();
  const [checkingCode, setCheckingCode] = useState(false);
  const [codeAvailable, setCodeAvailable] = useState(null); // null, true, false
  const [codeError, setCodeError] = useState("");

  useEffect(() => {
    if (!uniqueCodeValue) {
      setCodeAvailable(null);
      setCodeError("");
      return;
    }

    if (uniqueCodeValue.length !== 3) {
      setCodeAvailable(null);
      setCodeError("");
      return;
    }

    if (!/^[A-Za-z]{3}$/.test(uniqueCodeValue)) {
      setCodeAvailable(null);
      setCodeError("Unique code must be exactly 3 letters");
      return;
    }

    const delayDebounce = setTimeout(async () => {
      setCheckingCode(true);
      setCodeError("");
      try {
        const result = await checkUniqueCode({ code: uniqueCodeValue }).unwrap();
        const details = result.data || result;
        if (details.available) {
          setCodeAvailable(true);
          setCodeError("");
        } else {
          setCodeAvailable(false);
          setCodeError(details.message || "Unique code is already taken");
        }
      } catch (err) {
        setCodeAvailable(null);
        setCodeError("Failed to check code availability");
      } finally {
        setCheckingCode(false);
      }
    }, 400);

    return () => clearTimeout(delayDebounce);
  }, [uniqueCodeValue, checkUniqueCode]);

  // Submit Handler
  const onSubmit = async (data) => {
    setApiError("");

    if (checkingCode) {
      setApiError("Checking code availability. Please wait...");
      return;
    }

    if (uniqueCodeValue && uniqueCodeValue.length === 3 && codeAvailable === false) {
      setApiError("Unique code is already taken.");
      return;
    }

    try {
      const registrationData = {
        name: data.name,
        email: data.email,
        phone: data.phone,
        password: data.password,
        uniqueCode: data.uniqueCode || null,
      };

      const result = await registerUser(registrationData).unwrap();

      // Show success toast
      toast.success("Account created successfully! Please sign in.");

      // Reset the form
      reset();

      // Redirect to login page
      setTimeout(() => {
        navigate("/login");
      }, 1500);
    } catch (error) {
      setApiError(error?.data?.message || error?.message || "Registration failed. Please try again.");
      console.error("Registration error:", error);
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
      <div className="relative w-full max-w-lg md:max-w-2xl bg-white/10 backdrop-blur-2xl border border-white/20 rounded-2xl p-4 sm:p-6 md:p-8 shadow-2xl animate-in fade-in-50 duration-700 my-auto">

        {/* Back to Login & Branding in Single Row for compactness */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4 sm:mb-6 border-b border-white/10 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-green-500 to-blue-600 rounded-xl flex items-center justify-center shadow-lg">
              <UserPlus className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-extrabold text-white leading-tight">
                Create Account
              </h1>
              <p className="text-slate-300 text-xs">
                Join the Loan Management System
              </p>
            </div>
          </div>
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 text-slate-300 hover:text-white transition-colors duration-200 text-xs sm:text-sm font-semibold"
          >
            <ArrowLeft size={14} />
            Back to Login
          </Link>
        </div>

        {/* API Error Alert */}
        {apiError && (
          <div className="mb-4 p-3 bg-red-500/20 border border-red-500/30 rounded-xl backdrop-blur-sm">
            <div className="flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" />
              <div>
                <h4 className="text-red-300 font-semibold text-xs">Registration Failed</h4>
                <p className="text-red-200 text-xs mt-0.5">{apiError}</p>
              </div>
            </div>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-3.5">
            
            {/* Name */}
            <div className="space-y-1">
              <label className="flex items-center gap-1.5 text-slate-200 font-semibold text-xs sm:text-sm">
                <UserPlus className="w-3.5 h-3.5 text-green-400" />
                Full Name
              </label>
              <input
                {...register("name")}
                type="text"
                placeholder="Enter your full name"
                disabled={isLoading}
                className="w-full px-3 py-2 rounded-xl bg-white/10 text-white placeholder:text-slate-400/80
                  border border-white/15 focus:ring-2 focus:ring-green-500/50 focus:border-green-400
                  outline-none transition-all duration-200 text-sm backdrop-blur-sm
                  disabled:opacity-50 disabled:cursor-not-allowed"
              />
              {errors.name && (
                <div className="flex items-center gap-1 text-red-300 text-xs mt-0.5">
                  <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
                  {errors.name.message}
                </div>
              )}
            </div>

            {/* Email */}
            <div className="space-y-1">
              <label className="flex items-center gap-1.5 text-slate-200 font-semibold text-xs sm:text-sm">
                <Mail className="w-3.5 h-3.5 text-green-400" />
                Email Address
              </label>
              <input
                {...register("email")}
                type="email"
                placeholder="Enter email address"
                disabled={isLoading}
                className="w-full px-3 py-2 rounded-xl bg-white/10 text-white placeholder:text-slate-400/80
                  border border-white/15 focus:ring-2 focus:ring-green-500/50 focus:border-green-400
                  outline-none transition-all duration-200 text-sm backdrop-blur-sm
                  disabled:opacity-50 disabled:cursor-not-allowed"
              />
              {errors.email && (
                <div className="flex items-center gap-1 text-red-300 text-xs mt-0.5">
                  <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
                  {errors.email.message}
                </div>
              )}
            </div>

            {/* Phone */}
            <div className="space-y-1">
              <label className="flex items-center gap-1.5 text-slate-200 font-semibold text-xs sm:text-sm">
                <UserPlus className="w-3.5 h-3.5 text-green-400" />
                Phone Number
              </label>
              <input
                {...register("phone")}
                type="tel"
                placeholder="Enter 10-digit number"
                disabled={isLoading}
                className="w-full px-3 py-2 rounded-xl bg-white/10 text-white placeholder:text-slate-400/80
                  border border-white/15 focus:ring-2 focus:ring-green-500/50 focus:border-green-400
                  outline-none transition-all duration-200 text-sm backdrop-blur-sm
                  disabled:opacity-50 disabled:cursor-not-allowed"
              />
              {errors.phone && (
                <div className="flex items-center gap-1 text-red-300 text-xs mt-0.5">
                  <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
                  {errors.phone.message}
                </div>
              )}
            </div>

            {/* Unique Code */}
            <div className="space-y-1">
              <label className="flex items-center gap-1.5 text-slate-200 font-semibold text-xs sm:text-sm">
                <Hash className="w-3.5 h-3.5 text-green-400" />
                Unique Code
              </label>
              <div className="relative">
                <input
                  {...register("uniqueCode")}
                  type="text"
                  placeholder="Enter 3 letters"
                  disabled={isLoading}
                  maxLength={3}
                  className="w-full px-3 py-2 pr-10 rounded-xl bg-white/10 text-white placeholder:text-slate-400/80
                    border border-white/15 focus:ring-2 focus:ring-green-500/50 focus:border-green-400
                    outline-none transition-all duration-200 text-sm backdrop-blur-sm uppercase
                    disabled:opacity-50 disabled:cursor-not-allowed"
                />
                {uniqueCodeValue && (
                  <div className="absolute right-3 top-1/2 transform -translate-y-1/2 text-green-400 text-xs font-mono">
                    {uniqueCodeValue.toUpperCase()}
                  </div>
                )}
              </div>
              {errors.uniqueCode && (
                <div className="flex items-center gap-1 text-red-300 text-xs mt-0.5">
                  <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
                  {errors.uniqueCode.message}
                </div>
              )}
              {!errors.uniqueCode && checkingCode && (
                <div className="flex items-center gap-1 text-slate-300 text-xs mt-0.5 animate-pulse">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-slate-400" />
                  Checking unique code availability...
                </div>
              )}
              {!errors.uniqueCode && !checkingCode && codeError && (
                <div className="flex items-center gap-1 text-red-300 text-xs mt-0.5">
                  <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
                  {codeError}
                </div>
              )}
              {!errors.uniqueCode && !checkingCode && codeAvailable === true && (
                <div className="flex items-center gap-1 text-green-300 text-xs mt-0.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-green-400 flex-shrink-0" />
                  Unique code is available!
                </div>
              )}
            </div>

            {/* Password */}
            <div className="space-y-1">
              <label className="flex items-center gap-1.5 text-slate-200 font-semibold text-xs sm:text-sm">
                <Lock className="w-3.5 h-3.5 text-green-400" />
                Password
              </label>
              <div className="relative">
                <input
                  {...register("password")}
                  type={showPassword ? "text" : "password"}
                  placeholder="Create password"
                  disabled={isLoading}
                  className="w-full px-3 py-2 pr-10 rounded-xl bg-white/10 text-white placeholder:text-slate-400/80
                    border border-white/15 focus:ring-2 focus:ring-green-500/50 focus:border-green-400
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

            {/* Confirm Password */}
            <div className="space-y-1">
              <label className="flex items-center gap-1.5 text-slate-200 font-semibold text-xs sm:text-sm">
                <Lock className="w-3.5 h-3.5 text-green-400" />
                Confirm Password
              </label>
              <div className="relative">
                <input
                  {...register("confirmPassword")}
                  type={showConfirmPassword ? "text" : "password"}
                  placeholder="Confirm password"
                  disabled={isLoading}
                  className="w-full px-3 py-2 pr-10 rounded-xl bg-white/10 text-white placeholder:text-slate-400/80
                    border border-white/15 focus:ring-2 focus:ring-green-500/50 focus:border-green-400
                    outline-none transition-all duration-200 text-sm backdrop-blur-sm
                    disabled:opacity-50 disabled:cursor-not-allowed"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  disabled={isLoading}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-slate-300 hover:text-white transition-colors disabled:opacity-50"
                >
                  {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {errors.confirmPassword && (
                <div className="flex items-center gap-1 text-red-300 text-xs mt-0.5">
                  <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
                  {errors.confirmPassword.message}
                </div>
              )}
            </div>

          </div>

          {/* Register Button */}
          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-3 text-sm sm:text-base font-semibold rounded-xl mt-2
              bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800
              disabled:from-gray-600 disabled:to-gray-700 disabled:cursor-not-allowed
              text-white shadow-lg shadow-green-500/20 transition-all duration-200
              active:scale-95 flex items-center justify-center gap-2"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Creating Account...
              </>
            ) : (
              <>
                <UserPlus className="w-4 h-4" />
                Create Account
              </>
            )}
          </button>
        </form>

        {/* Login Link & Footer in Single Compact Block */}
        <div className="text-center mt-4 pt-4 border-t border-white/10">
          <p className="text-slate-300 text-xs">
            Already have an account?{" "}
            <Link to="/login" className="text-green-400 hover:text-green-300 font-semibold transition-colors duration-200">
              Sign In
            </Link>
          </p>
          <p className="text-slate-400 text-[10px] mt-2">
            © {new Date().getFullYear()} LMS System — User Registration Portal
          </p>
        </div>
      </div>

    </div>
  );
}
