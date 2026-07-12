import { useForm } from "react-hook-form";
import { useState, useEffect } from "react";
import { Mail, KeyRound, Lock, Eye, EyeOff, Loader2, ArrowLeft, Send, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { useSendOtpMutation, useVerifyResetPasswordMutation } from "../../services/apiSlice";

export default function ForgotPassword({ onClose }) {
  const [step, setStep] = useState(1); // 1 = Email, 2 = OTP & New Password
  const [email, setEmail] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [countdown, setCountdown] = useState(0);

  const [sendOtp, { isLoading: isSendingOtp }] = useSendOtpMutation();
  const [verifyResetPassword, { isLoading: isResetting }] = useVerifyResetPasswordMutation();

  // Step 1: Email Form
  const {
    register: registerEmail,
    handleSubmit: handleEmailSubmit,
    formState: { errors: emailErrors },
  } = useForm();

  // Step 2: Verification Form
  const {
    register: registerReset,
    handleSubmit: handleResetSubmit,
    watch: watchReset,
    formState: { errors: resetErrors },
    setValue: setResetValue,
  } = useForm();

  const passwordVal = watchReset("password");

  // Countdown timer for resending OTP
  useEffect(() => {
    let timer;
    if (countdown > 0) {
      timer = setTimeout(() => setCountdown(countdown - 1), 1000);
    }
    return () => clearTimeout(timer);
  }, [countdown]);

  // Handle request/send OTP
  const onSendOtp = async (data) => {
    try {
      const response = await sendOtp({ email: data.email }).unwrap();
      setEmail(data.email);
      setStep(2);
      setCountdown(60); // 60s rate limit countdown
      toast.success(response.message || "OTP sent successfully to your email!");
    } catch (err) {
      toast.error(err?.data?.message || "Failed to send OTP. Please try again.");
    }
  };

  // Handle resending OTP
  const onResendOtp = async () => {
    if (countdown > 0) return;
    try {
      const response = await sendOtp({ email }).unwrap();
      setCountdown(60);
      toast.success(response.message || "A new OTP has been sent successfully!");
    } catch (err) {
      toast.error(err?.data?.message || "Failed to resend OTP. Please try again.");
    }
  };

  // Handle verification and reset
  const onVerifyAndReset = async (data) => {
    if (data.password !== data.confirmPassword) {
      toast.error("Passwords do not match");
      return;
    }

    try {
      const payload = {
        email,
        otp: data.otp,
        password: data.password,
        confirmPassword: data.confirmPassword,
      };

      const response = await verifyResetPassword(payload).unwrap();
      toast.success(response.message || "Password changed successfully!");

      // Close forgot password card to return to sign in
      setTimeout(() => {
        onClose();
      }, 500);
    } catch (err) {
      toast.error(err?.data?.message || "Failed to reset password. Please verify the OTP.");
    }
  };

  return (
    <div className="w-full">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6 border-b border-white/10 pb-4">
        <button
          type="button"
          onClick={onClose}
          className="w-10 h-10 bg-white/10 hover:bg-white/20 text-white rounded-xl flex items-center justify-center shadow-lg transition-all duration-200"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-white leading-tight">
            Reset Password
          </h1>
          <p className="text-slate-300 text-xs">
            {step === 1 ? "Verify email to receive OTP" : "Enter OTP and set new password"}
          </p>
        </div>
      </div>

      {step === 1 ? (
        /* STEP 1: REQUEST OTP */
        <form onSubmit={handleEmailSubmit(onSendOtp)} className="space-y-5">
          <div className="space-y-2">
            <label className="flex items-center gap-1.5 text-slate-200 font-semibold text-xs sm:text-sm">
              <Mail className="w-4 h-4 text-blue-400" />
              Email Address
            </label>
            <input
              type="email"
              placeholder="Enter your registered email"
              className={`w-full bg-white/5 border rounded-xl px-4 py-3 text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 transition-all duration-200 text-sm ${emailErrors.email ? "border-red-500/60 focus:ring-red-500/30" : "border-white/10"
                }`}
              {...registerEmail("email", {
                required: "Email address is required",
                pattern: {
                  value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                  message: "Please enter a valid email address",
                },
              })}
            />
            {emailErrors.email && (
              <p className="text-red-400 text-xs mt-1">{emailErrors.email.message}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={isSendingOtp}
            className="w-full bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700 text-white font-bold py-3 px-4 rounded-xl shadow-lg hover:shadow-indigo-500/25 disabled:opacity-50 transition-all duration-300 flex items-center justify-center gap-2 group text-sm sm:text-base mt-4"
          >
            {isSendingOtp ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <>
                Send OTP
                <Send className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
              </>
            )}
          </button>
        </form>
      ) : (
        /* STEP 2: VERIFY OTP & RESET PASSWORD */
        <form onSubmit={handleResetSubmit(onVerifyAndReset)} className="space-y-4">
          {/* OTP Input */}
          <div className="space-y-1.5">
            <label className="flex items-center gap-1.5 text-slate-200 font-semibold text-xs sm:text-sm">
              <KeyRound className="w-4 h-4 text-blue-400" />
              6-Digit OTP
            </label>
            <div className="relative">
              <input
                type="text"
                maxLength={6}
                placeholder="Enter 6-digit OTP"
                className={`w-full bg-white/5 border rounded-xl px-4 py-3 text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 transition-all duration-200 text-sm tracking-widest font-semibold ${resetErrors.otp ? "border-red-500/60 focus:ring-red-500/30" : "border-white/10"
                  }`}
                {...registerReset("otp", {
                  required: "OTP is required",
                  pattern: {
                    value: /^\d{6}$/,
                    message: "OTP must be exactly 6 digits",
                  },
                })}
              />
              {countdown > 0 ? (
                <span className="absolute right-3 top-3.5 text-xs text-slate-400 font-semibold">
                  Resend in {countdown}s
                </span>
              ) : (
                <button
                  type="button"
                  onClick={onResendOtp}
                  className="absolute right-3 top-2.5 text-xs bg-blue-500 hover:bg-blue-600 text-white font-bold px-2.5 py-1.5 rounded-lg shadow transition-all duration-200"
                >
                  Resend OTP
                </button>
              )}
            </div>
            {resetErrors.otp && (
              <p className="text-red-400 text-xs mt-1">{resetErrors.otp.message}</p>
            )}
          </div>

          {/* New Password */}
          <div className="space-y-1.5">
            <label className="flex items-center gap-1.5 text-slate-200 font-semibold text-xs sm:text-sm">
              <Lock className="w-4 h-4 text-blue-400" />
              New Password
            </label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                placeholder="Enter new password"
                className={`w-full bg-white/5 border rounded-xl pl-4 pr-10 py-3 text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 transition-all duration-200 text-sm ${resetErrors.password ? "border-red-500/60 focus:ring-red-500/30" : "border-white/10"
                  }`}
                {...registerReset("password", {
                  required: "Password is required",
                  minLength: {
                    value: 8,
                    message: "Password must be at least 8 characters",
                  },
                  pattern: {
                    value: /^(?=.*[a-zA-Z])(?=.*\d)/,
                    message: "Password must contain both letters and numbers",
                  },
                })}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-3.5 text-slate-400 hover:text-white"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {resetErrors.password && (
              <p className="text-red-400 text-xs mt-1">{resetErrors.password.message}</p>
            )}
          </div>

          {/* Confirm Password */}
          <div className="space-y-1.5">
            <label className="flex items-center gap-1.5 text-slate-200 font-semibold text-xs sm:text-sm">
              <Lock className="w-4 h-4 text-blue-400" />
              Confirm Password
            </label>
            <div className="relative">
              <input
                type={showConfirmPassword ? "text" : "password"}
                placeholder="Confirm your new password"
                className={`w-full bg-white/5 border rounded-xl pl-4 pr-10 py-3 text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 transition-all duration-200 text-sm ${resetErrors.confirmPassword ? "border-red-500/60 focus:ring-red-500/30" : "border-white/10"
                  }`}
                {...registerReset("confirmPassword", {
                  required: "Please confirm your password",
                  validate: (value) => value === passwordVal || "Passwords do not match",
                })}
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                className="absolute right-3 top-3.5 text-slate-400 hover:text-white"
              >
                {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {resetErrors.confirmPassword && (
              <p className="text-red-400 text-xs mt-1">{resetErrors.confirmPassword.message}</p>
            )}
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={isResetting}
            className="w-full bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700 text-white font-bold py-3 px-4 rounded-xl shadow-lg hover:shadow-indigo-500/25 disabled:opacity-50 transition-all duration-300 flex items-center justify-center gap-2 group text-sm sm:text-base mt-4"
          >
            {isResetting ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <>
                Verify & Reset Password
                <CheckCircle2 className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
              </>
            )}
          </button>
        </form>
      )}
    </div>
  );
}
