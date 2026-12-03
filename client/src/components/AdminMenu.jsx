import { Home, Users, FileText, DollarSign, MapPin, CreditCard, Shield, PiggyBank, Receipt, BookOpen, BarChart3, GitBranch, UserCheck, Settings } from "lucide-react";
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
        { label: t("add-address"), link: "/add-address" },
        { label: t("address-list"), link: "/address/list" },
      ],
    },
    {
      title: t("account"),
      icon: CreditCard,
      items: [
        { label: t("account-open"), link: "/account/open" },
        { label: t("collection-entry"), link: "/collection/entry" },
        { label: t("account-edit"), link: "/account/edit" },
        { label: t("account-close"), link: "/account/close" },
        { label: t("account-reopen"), link: "/account/reopen" },
        { label: t("collection-order"), link: "/collection/order" },
        { label: t("collection-enquiry"), link: "/collection/enquiry" },
        { label: t("account-details"), link: "/account/details" },
        { label: t("accountbook-monthly"), link: "/account/monthly" },
        { label: t("account-reports"), link: "/account/reports" },
      ],
    },
    {
      title: t("chit-fund"),
      icon: PiggyBank,
      items: [
        { label: t("chit-create"), link: "/chit/master" },
        { label: t("chit-voucher"), link: "/chit/voucher" },
        { label: t("chit-reports"), link: "/chit/reports" },
      ],
    },
    {
      title: t("expense"),
      icon: Receipt,
      items: [
        { label: t("expense-master"), link: "/expense/master" },
        { label: t("voucher"), link: "/expense/voucher" },
        { label: t("cash-in-hand"), link: "/expense/cash" },
      ],
    },
    {
      title: t("thittam"),
      icon: BookOpen,
      items: [{ label: t("add-thittam"), link: "/thittam/add" }],
    },
    {
      title: t("report"),
      icon: BarChart3,
      items: [
        { label: t("view-thittam"), link: "/report/view-thittam" },
        { label: t("thittam-report"), link: "/report/thittam" },
        { label: t("daily-thittam-monthwise"), link: "/report/daily-thittam" },
        { label: t("group-thittam-daily"), link: "/report/group-thittam" },
        { label: t("voucher-reports"), link: "/report/voucher" },
        { label: t("user-report"), link: "/report/users" },
        { label: t("transaction-report"), link: "/report/transactions" },
      ],
    },
    {
      title: t("line"),
      icon: GitBranch,
      items: [
        { label: t("line-status"), link: "/line/status" },
        { label: t("line-view"), link: "/line/view" },
        { label: t("line-holiday"), link: "/line/holiday" },
        { label: t("line-open"), link: "/line/open" },
        { label: t("line-control"), link: "/line/control" },
        { label: t("line-settings"), link: "/line/settings" },
        { label: t("line-area") !== "line-area" ? t("line-area") : "Line Area", link: "/line/area" },
      ],
    },
    {
      title: t("group"),
      icon: UserCheck,
      items: [
        { label: t("group-creation"), link: "/group/create" },
        { label: t("finance-creation"), link: "/group/finance" },
      ],
    },
    {
      title: t("users"),
      icon: Settings,
      items: [
        { label: t("add-users"), link: "/users/add" },
        { label: t("password-change"), link: "/users/password" },
        { label: t("role-control"), link: "/users/roles" },
      ],
    },
  ];
};