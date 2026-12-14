import { CalendarDays, History, LayoutDashboard, PieChart, User } from "lucide-react";

export const navItems = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/dashboard/donation-history", label: "Donation History", icon: History },
  { href: "/dashboard/schedules", label: "Schedules", icon: CalendarDays },
  { href: "/dashboard/fund-breakdown", label: "Fund Breakdown", icon: PieChart },
  { href: "/dashboard/profile", label: "Profile", icon: User },
];
