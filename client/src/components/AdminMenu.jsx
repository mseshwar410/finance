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
import { useLanguage } from "../contexts/LanguageContext";

export const useAdminMenu = () => {
  const { t } = useLanguage();

  return [
    {
      title: t("dashboard"),
      icon: Home,
      link: "/",
    },
    {
      title: t("address"),
      icon: MapPin,
      items: [
        { label: "Add Address", link: "/add-address" },
        // { label: "Edit Address", link: "/address/edit" },
        { label: "Address List", link: "/address/list" },
      ],
    },
    {
      title: t("account"),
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
      title: t("authorization"),
      icon: Shield,
      items: [{ label: "Approve / Reapprove", link: "/authorization" }],
    },
    {
      title: t("chit-fund"),
      icon: PiggyBank,
      items: [
        { label: "Chit Create", link: "/chit/master" },
        { label: "Chit Voucher", link: "/chit/voucher" },
        { label: "Chit Reports", link: "/chit/reports" },
      ],
    },
    {
      title: t("expense"),
      icon: Receipt,
      items: [
        { label: "Expense Master", link: "/expense/master" },
        { label: "Voucher", link: "/expense/voucher" },
        { label: "Cash In Hand", link: "/expense/cash" },
      ],
    },
    {
      title: t("thittam"),
      icon: BookOpen,
      items: [{ label: "Add Thittam", link: "/thittam/add" }],
    },
    {
      title: t("report"),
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
      title: t("line"),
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
      title: t("group"),
      icon: UserCheck,
      items: [
        { label: "Group Creation", link: "/group/create" },
        { label: "Finance Creation", link: "/group/finance" },
      ],
    },
    {
      title: t("users"),
      icon: Settings,
      items: [
        { label: "Add Users", link: "/users/add" },
        { label: "Password Change", link: "/users/password" },
        { label: "Role Control", link: "/users/roles" },
      ],
    },
  ];
};