import { useNavigate } from "react-router-dom";

export const useRoleRedirect = () => {
  const navigate = useNavigate();

  const redirectByRole = (role) => {
    if (role === "superadmin" || role === "super_admin") navigate("/superadmin");
    else if (role === "admin") navigate("/");
    else navigate("/employee");
  };

  return { redirectByRole };
};
