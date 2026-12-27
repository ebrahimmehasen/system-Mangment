export interface NavItem {
  href: string;
  label: string;
}

export const NAV: NavItem[] = [
  { href: "/dashboard", label: "لوحة التحكم" },
  { href: "/clients", label: "العملاء" },
  { href: "/projects", label: "المشاريع" },
  { href: "/employees", label: "الموظفون" },
  { href: "/target-clients", label: "العملاء المستهدفون" },
  { href: "/tasks", label: "المهام" },
  { href: "/calendar", label: "التقويم" },
  { href: "/meetings", label: "الاجتماعات" },
  { href: "/reminders", label: "التذكيرات" },
  { href: "/notifications", label: "التنبيهات" },
  { href: "/announcements", label: "الإعلانات" },
  { href: "/payments", label: "المدفوعات" },
  { href: "/expenses", label: "المصروفات" },
  { href: "/company-account", label: "حساب الشركة" },
  { href: "/reports", label: "التقارير" },
  { href: "/settings", label: "الإعدادات" },
];

export const EMPLOYEE_NAV: NavItem[] = [
  { href: "/employee", label: "الرئيسية" },
  { href: "/employee/leads", label: "العملاء المستهدفون" },
  { href: "/employee/projects", label: "مشاريعي" },
  { href: "/employee/tasks", label: "مهامي" },
  { href: "/employee/clients", label: "إضافة عميل" },
  { href: "/employee/calendar", label: "التقويم" },
  { href: "/employee/reminders", label: "تذكيراتي" },
  { href: "/employee/announcements", label: "الإعلانات" },
  { href: "/employee/telegram", label: "الإعدادات" },
];

export type TabIcon = "home" | "tasks" | "projects" | "money" | "target" | "more";

/** The four pages kept one tap away on phones. */
export const ADMIN_TABS: (NavItem & { icon: TabIcon })[] = [
  { href: "/dashboard", label: "الرئيسية", icon: "home" },
  { href: "/tasks", label: "المهام", icon: "tasks" },
  { href: "/projects", label: "المشاريع", icon: "projects" },
  { href: "/payments", label: "المدفوعات", icon: "money" },
];
export const EMPLOYEE_TABS: (NavItem & { icon: TabIcon })[] = [
  { href: "/employee", label: "الرئيسية", icon: "home" },
  { href: "/employee/tasks", label: "مهامي", icon: "tasks" },
  { href: "/employee/projects", label: "مشاريعي", icon: "projects" },
  { href: "/employee/leads", label: "المستهدفون", icon: "target" },
];

export function isActive(pathname: string, href: string): boolean {
  // "/employee" is the portal's home and the prefix of all its other pages.
  if (href === "/employee") return pathname === href;
  // These pages are opened from the settings page.
  if (href === "/settings" && /^\/(team|audit-logs)(\/|$)/.test(pathname)) return true;
  return pathname === href || pathname.startsWith(href + "/");
}
