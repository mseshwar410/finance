import { Route } from "react-router-dom";
import RequireAuth from "./../authentication/RequireAuth";

import SuperAdminLayout from "../layouts/SuperAdminLayout";
import AdminEmployeeLayout from "../layouts/AdminLayout";

import Login from "../pages/login";
import SuperAdminDashboard from "../pages/SuperAdminDashboard";
import AdminDashboard from "../pages/AdminDashboard";
import EmployeeDashboard from "../pages/EmployeeDashboard";

export const appRoutes = (
  <>
    {/* PUBLIC ROUTE */}
    <Route path="/login" element={<Login />} />

    {/* SUPERADMIN */}
    <Route
      path="/superadmin"
      element={
        <RequireAuth>
          <SuperAdminLayout>
            <SuperAdminDashboard />
          </SuperAdminLayout>
        </RequireAuth>
      }
    />

    {/* ADMIN */}
    <Route
      path="/admin"
      element={
        <RequireAuth>
          <AdminEmployeeLayout>
            <AdminDashboard />
          </AdminEmployeeLayout>
        </RequireAuth>
      }
    />

    {/* EMPLOYEE */}
    <Route
      path="/employee"
      element={
        <RequireAuth>
          <AdminEmployeeLayout>
            <EmployeeDashboard />
          </AdminEmployeeLayout>
        </RequireAuth>
      }
    />

    {/* DEFAULT */}
    <Route path="*" element={<Login />} />
  </>
);
