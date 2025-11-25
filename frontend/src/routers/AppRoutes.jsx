import { Route } from "react-router-dom";
import RequireAuth from "./../authentication/RequireAuth";

import SuperAdminLayout from "../layouts/SuperAdminLayout";
import AdminEmployeeLayout from "../layouts/AdminLayout";

import Login from "../pages/login";
import SuperAdminDashboard from "../pages/SuperAdminDashboard";
import AdminDashboard from "../pages/AdminDashboard";
import EmployeeDashboard from "../pages/EmployeeDashboard";
import AddAddress from "@/pages/address/AddAddress";

export const appRoutes = (
  <>
    {/* PUBLIC ROUTE */}
    <Route path="/login" element={<Login />} />
    <Route path="/" element={<Login />} />

    {/* SUPERADMIN */}
    <Route
      path="/superadmin"
      element={
        <RequireAuth>
          <SuperAdminLayout />
        </RequireAuth>
      }
    >
      <Route index element={<SuperAdminDashboard />} />
    </Route>

    {/* ADMIN */}
    <Route
      element={
        <RequireAuth>
          <AdminEmployeeLayout />
        </RequireAuth>
      }
    >
      <Route index element={<AdminDashboard />} />
      <Route path="add-address" element={<AddAddress />} />
    </Route>

    {/* EMPLOYEE */}
    <Route
      path="/employee"
      element={
        <RequireAuth>
          <AdminEmployeeLayout />
        </RequireAuth>
      }
    >
      <Route index element={<EmployeeDashboard />} />
    </Route>

    {/* DEFAULT */}
    <Route path="*" element={<>Not found 404 </>} />
  </>
);
