import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import * as Yup from "yup";

import { useAuth } from "../../authentication/AuthContext";
import { useRoleRedirect } from "../../authentication/useRoleRedirect";

export default function Login() {
  const { login } = useAuth();
  const { redirectByRole } = useRoleRedirect();

  
  const { user } = useAuth();
  if (user) {
      redirectByRole(user.role);
  }

  // Validation Schema
  const schema = Yup.object({
    mobile: Yup.string()
      .matches(/^\d{10}$/, "Mobile must be 10 digits")
      .required("Mobile is required"),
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

  // Submit Handler
const onSubmit = (data) => {
  let role = "admin";
  if (data.mobile === "1111") role = "superadmin";
  if (data.mobile === "2222") role = "admin";

  const userData = { name: "User", role };

  // 🔥 Save to localStorage
  localStorage.setItem("user", JSON.stringify(userData));

  login(userData);
  redirectByRole(role);
};

return (
  <div className="min-h-screen w-full bg-gradient-to-b from-slate-900 to-slate-800 flex items-center justify-center px-5 py-10">

    {/* Wrapper (Better for mobile) */}
    <div className="w-full max-w-sm sm:max-w-md bg-white/10 backdrop-blur-xl border border-white/20 rounded-xl sm:rounded-2xl p-4 sm:p-6 md:p-8 shadow-xl animate-in fade-in-50 duration-700">

      {/* Branding */}
      <div className="text-center mb-8">
        <h1 className="text-4xl font-extrabold text-white tracking-wide">
          LMS Login
        </h1>
        <p className="text-slate-300 text-sm mt-2">
          Manage Loans • Customers • Collections
        </p>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        
        {/* Mobile */}
        <div className="space-y-2">
          <label className="text-slate-200 font-medium text-base">Mobile Number</label>
          <input
            {...register("mobile")}
            type="text"
            placeholder="Enter 10-digit mobile"
            className="w-full px-4 py-3.5 rounded-xl bg-white/20 text-white placeholder:text-slate-300 
              border border-white/30 focus:ring-2 focus:ring-blue-500 outline-none transition-all
              text-lg"
          />
          {errors.mobile && (
            <p className="text-red-400 text-sm">{errors.mobile.message}</p>
          )}
        </div>

        {/* Password */}
        <div className="space-y-2">
          <label className="text-slate-200 font-medium text-base">Password</label>
          <input
            {...register("password")}
            type="password"
            placeholder="Enter password"
            className="w-full px-4 py-3.5 rounded-xl bg-white/20 text-white placeholder:text-slate-300 
              border border-white/30 focus:ring-2 focus:ring-blue-500 outline-none transition-all
              text-lg"
          />
          {errors.password && (
            <p className="text-red-400 text-sm">{errors.password.message}</p>
          )}
        </div>

        {/* Login Button */}
        <button
          type="submit"
          className="w-full py-3.5 text-lg font-semibold rounded-xl bg-blue-600 hover:bg-blue-700 
            text-white shadow-lg shadow-blue-500/20 transition-all active:scale-95"
        >
          Login
        </button>
      </form>

      {/* Footer */}
      <p className="text-center text-slate-400 text-xs mt-8">
        © {new Date().getFullYear()} LMS System — All Rights Reserved
      </p>
    </div>

  </div>
);


}
