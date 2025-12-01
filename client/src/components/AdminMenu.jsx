import {
  Home,
  Users,
  FileText,
  DollarSign,
  MapPin,
  CreditCard,
  Shield,
  PiggyBank,
  Receipt,
  BookOpen,
  BarChart3,
  GitBranch,
  UserCheck,
  Settings
} from "lucide-react";

export const adminMenu = [
  {
    title: "Address",
    icon: MapPin,
    items: [
      { label: "Add Address", link: "/add-address" },
      // { label: "Edit Address", link: "/address/edit" },
      { label: "Address List", link: "/address/list" },
    ],
  },
  {
    title: "Account",
    icon: CreditCard,
    items: [
      { label: "Account Open", link: "/account/open" },
      { label: "Collection Entry", link: "/collection/entry" },
      { label: "Account Edit", link: "/account/edit" },
      { label: "Account Close", link: "/account/close" },
      { label: "Account Reopen", link: "/account/reopen" },
      { label: "Collection Order", link: "/collection/order" },
      { label: "Collection Enquiry", link: "/collection/enquiry" },
      { label: "Account Details", link: "/account/details" },
      { label: "Accountbook Monthly", link: "/account/monthly" },
      { label: "Account Reports", link: "/account/reports" },
    ],
  },
  {
    title: "Authorization",
    icon: Shield,
    items: [{ label: "Approve / Reapprove", link: "/authorization" }],
  },
  {
    title: "Chit Fund",
    icon: PiggyBank,
    items: [
      { label: "Chit Master", link: "/chit/master" },
      { label: "Chit Voucher", link: "/chit/voucher" },
    ],
  },
  {
    title: "Expense",
    icon: Receipt,
    items: [
      { label: "Expense Master", link: "/expense/master" },
      { label: "Voucher", link: "/expense/voucher" },
      { label: "Cash In Hand", link: "/expense/cash" },
    ],
  },
  {
    title: "Thittam",
    icon: BookOpen,
    items: [{ label: "Add Thittam", link: "/thittam/add" }],
  },
  {
    title: "Report",
    icon: BarChart3,
    items: [
      { label: "View Thittam", link: "/report/view-thittam" },
      { label: "Thittam Report", link: "/report/thittam" },
      { label: "Daily Thittam Monthwise", link: "/report/daily-thittam" },
      { label: "Group Thittam Daily", link: "/report/group-thittam" },
      { label: "Voucher Reports", link: "/report/voucher" },
      { label: "User Report", link: "/report/users" },
      { label: "Transaction Report", link: "/report/transactions" },
    ],
  },
  {
    title: "Line",
    icon: GitBranch,
    items: [
      { label: "Line Status", link: "/line/status" },
      { label: "Line View", link: "/line/view" },
      { label: "Line Holiday", link: "/line/holiday" },
      { label: "Line Open", link: "/line/open" },
      { label: "Line Control", link: "/line/control" },
    ],
  },
  {
    title: "Group",
    icon: UserCheck,
    items: [
      { label: "Group Creation", link: "/group/create" },
      { label: "Finance Creation", link: "/group/finance" },
    ],
  },
  {
    title: "Users",
    icon: Settings,
    items: [
      { label: "Add Users", link: "/users/add" },
      { label: "Password Change", link: "/users/password" },
      { label: "Role Control", link: "/users/roles" },
    ],
  },
];