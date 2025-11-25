import {Home, Users, FileText, DollarSign } from "lucide-react";

export const adminMenu = [
  {
    title: "Address",
    icon: Home,
    items: [
      { label: "Add Address", link: "/add-address" },
      { label: "Edit Address", link: "/address/edit" },
      { label: "Address List", link: "/address/list" },
    ],
  },
  {
    title: "Account",
    icon: FileText,
    items: [
      { label: "Account Open", link: "/account/open" },
      { label: "Collection Entry", link: "/collection/entry" },
      { label: "Account Edit", link: "/ account/edit" },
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
    icon: Users,
    items: [{ label: "Approve / Reapprove", link: "/authorization" }],
  },
  {
    title: "Chit Fund",
    icon: DollarSign,
    items: [
      { label: "Chit Master", link: "/chit/master" },
      { label: "Chit Voucher", link: "/chit/voucher" },
    ],
  },
  {
    title: "Expense",
    icon: DollarSign,
    items: [
      { label: "Expense Master", link: "/expense/master" },
      { label: "Voucher", link: "/expense/voucher" },
      { label: "Cash In Hand", link: "/expense/cash" },
    ],
  },
  {
    title: "Thittam",
    icon: FileText,
    items: [{ label: "Add Thittam", link: "/thittam/add" }],
  },
  {
    title: "Report",
    icon: FileText,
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
    icon: FileText,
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
    icon: Users,
    items: [
      { label: "Group Creation", link: "/group/create" },
      { label: "Finance Creation", link: "/finance/create" },
    ],
  },
  {
    title: "Users",
    icon: Users,
    items: [
      { label: "Add Users", link: "/users/add" },
      { label: "Password Change", link: "/users/password" },
      { label: "Role Control", link: "/users/roles" },
    ],
  },
];