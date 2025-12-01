import { useNavigate } from "react-router-dom";

export const useRoleRedirect = () => {
  const navigate = useNavigate();

  const redirectByRole = (role) => {
    if (role === "superadmin") navigate("/superadmin");
    else if (role === "admin") navigate("/add-address");
    else navigate("/employee");
  };

  return { redirectByRole };
};
