import { Route } from "react-router-dom";
import RequireAuth from "./../authentication/RequireAuth";
import GuestRoute from "./../authentication/GuestRoute";

import SuperAdminLayout from "../layouts/SuperAdminLayout";
import AdminEmployeeLayout from "../layouts/AdminLayout";

// Auth Pages
import Login from "../pages/login";
import Register from "../pages/login/Register";

// Dashboard Pages
import SuperAdminDashboard from "../pages/SuperAdminDashboard";
import AdminDashboard from "../pages/AdminDashboard";
import EmployeeDashboard from "../pages/EmployeeDashboard";

// Address Pages
import AddAddress from "@/pages/address/AddAddress";
import EditAddress from "../pages/address/EditAddress";
import ViewAddress from "../pages/address/ViewAddress";
import AddressList from "../pages/address/AddressList";

// Profile Page
import Profile from "../pages/profile/Profile";

// Admins Page
import AdminsPage from "../pages/admins";

// Organizations Page
import OrganizationsPage from "../pages/organizations";

// Create Client Page
import CreateClient from "../pages/clients";

// Account Pages
import AccountOpen from "../pages/account/Open";
import AccountEdit from "../pages/account/Edit";
import AccountClose from "../pages/account/Close";
import AccountReopen from "../pages/account/Reopen";
import AccountDetails from "../pages/account/Details";
import AccountMonthly from "../pages/account/Monthly";
import AccountReports from "../pages/account/Reports";

// Collection Pages
import CollectionEntry from "../pages/collection/Entry";
import CollectionOrder from "../pages/collection/Order";
import CollectionEnquiry from "../pages/collection/Enquiry";

// Authorization Page
import Authorization from "../pages/authorization";

// Chit Fund Pages
import ChitMaster from "../pages/chit/Master";
import ChitVoucher from "../pages/chit/Voucher";
import ChitReport from "@/pages/chit/ChitReport";


// Expense Pages
import ExpenseMaster from "../pages/expense/Master";
import ExpenseVoucher from "../pages/expense/Voucher";
import CashInHand from "../pages/expense/Cash";

// Thittam Page
import AddThittam from "../pages/thittam/Add";

// Report Pages
import ViewThittam from "../pages/report/ViewThittam";
import ThittamReport from "../pages/report/Thittam";
import DailyThittamMonthwise from "../pages/report/DailyThittam";
import GroupThittamDaily from "../pages/report/GroupThittam";
import VoucherReports from "../pages/report/Voucher";
import UserReport from "../pages/report/Users";
import TransactionReport from "../pages/report/Transactions";

// Line Pages
import LineStatus from "../pages/line/Status";
import LineView from "../pages/line/View";
import LineHoliday from "../pages/line/Holiday";
import LineOpen from "../pages/line/Open";
import LineControl from "../pages/line/Control";
import LineSettings from "../pages/line/Settings";
import LineArea from "../pages/line/Area";

// Group Pages
import GroupCreation from "../pages/group/Create";
import FinanceCreation from "../pages/group/Finance";

// User Pages
import AddUsers from "../pages/users/Add";
import PasswordChange from "../pages/users/Password";
import RoleControl from "../pages/users/Roles";
import NotFound from "../pages/error/NotFound";

export const appRoutes = (
  <>
    {/* PUBLIC ROUTE */}
    <Route path="/login" element={<GuestRoute><Login /></GuestRoute>} />
    <Route path="/register" element={<GuestRoute><Register /></GuestRoute>} />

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
      <Route path="organizations" element={<OrganizationsPage />} />
      <Route path="organizations/create" element={<CreateClient />} />
      <Route path="admins" element={<AdminsPage />} />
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

      {/* Profile Route */}
      <Route path="profile" element={<Profile />} />

      {/* Address Routes */}
      <Route path="add-address" element={<AddAddress />} />
      <Route path="address/edit/:id" element={<EditAddress />} />
      <Route path="address/view/:id" element={<ViewAddress />} />
      <Route path="address/list" element={<AddressList />} />

      {/* Account Routes */}
      <Route path="account/open" element={<AccountOpen />} />
      <Route path="account/edit" element={<AccountEdit />} />
      <Route path="account/close" element={<AccountClose />} />
      <Route path="account/reopen" element={<AccountReopen />} />
      <Route path="account/details" element={<AccountDetails />} />
      <Route path="account/monthly" element={<AccountMonthly />} />
      <Route path="account/reports" element={<AccountReports />} />

      {/* Collection Routes */}
      <Route path="collection/entry" element={<CollectionEntry />} />
      <Route path="collection/order" element={<CollectionOrder />} />
      <Route path="collection/enquiry" element={<CollectionEnquiry />} />

      {/* Authorization Route */}
      <Route path="authorization" element={<Authorization />} />

      {/* Chit Fund Routes */}
      <Route path="chit/master" element={<ChitMaster />} />
      <Route path="chit/voucher" element={<ChitVoucher />} />
      <Route path="chit/reports" element={<ChitReport />} />

      {/* Expense Routes */}
      <Route path="expense/master" element={<ExpenseMaster />} />
      <Route path="expense/voucher" element={<ExpenseVoucher />} />
      <Route path="expense/cash" element={<CashInHand />} />

      {/* Thittam Route */}
      <Route path="thittam/add" element={<AddThittam />} />

      {/* Report Routes */}
      <Route path="report/view-thittam" element={<ViewThittam />} />
      <Route path="report/thittam" element={<ThittamReport />} />
      <Route path="report/daily-thittam" element={<DailyThittamMonthwise />} />
      <Route path="report/group-thittam" element={<GroupThittamDaily />} />
      <Route path="report/voucher" element={<VoucherReports />} />
      <Route path="report/users" element={<UserReport />} />
      <Route path="report/transactions" element={<TransactionReport />} />

      {/* Line Routes */}
      <Route path="line/status" element={<LineStatus />} />
      <Route path="line/view" element={<LineView />} />
      <Route path="line/holiday" element={<LineHoliday />} />
      <Route path="line/open" element={<LineOpen />} />
      <Route path="line/control" element={<LineControl />} />
      <Route path="line/settings" element={<LineSettings />} />
      <Route path="line/area" element={<LineArea />} />

      {/* Group Routes */}
      <Route path="group/create" element={<GroupCreation />} />
      <Route path="group/finance" element={<FinanceCreation />} />

      {/* User Routes */}
      <Route path="users/add" element={<AddUsers />} />
      <Route path="users/password" element={<PasswordChange />} />
      <Route path="users/roles" element={<RoleControl />} />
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
    <Route path="*" element={<NotFound />} />
  </>
);
