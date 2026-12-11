"use client";

import Link from "next/link";
import {
  Bell,
  CreditCard,
  Download,
  Home,
  Info,
  Languages,
  Mail,
  Palette,
  RefreshCw,
  ScrollText,
  ShieldCheck,
} from "lucide-react";
import { useAdminAuth } from "@/context/AdminAuthContext";
import { adminHasPermission } from "@/utils/adminPermissions";
import { Alert, AlertDescription } from "@/components/ui/alert";

const SETTINGS_GROUPS = [
  {
    title: "Personal settings",
    items: [
      {
        title: "Notifications",
        description: "Choose which admin alerts, summaries, and reports you receive.",
        href: "/admin/adminSettings?tab=notifications",
        permission: "settings.read",
        icon: Bell,
      },
      {
        title: "Security",
        description: "Password, sessions, and account security.",
        href: "/admin/adminSettings?tab=security",
        permission: "settings.read",
        icon: ShieldCheck,
      },
    ],
  },
  {
    title: "Organization settings",
    items: [
      {
        title: "General",
        description: "Organization details, contact information, and legal entity.",
        href: "/admin/adminSettings?tab=general",
        permission: "settings.read",
        icon: Info,
      },
      {
        title: "Branding",
        description: "Logos, colors, fonts, and social links.",
        href: "/admin/adminSettings?tab=branding",
        permission: "settings.read",
        icon: Palette,
      },
      {
        title: "Payments",
        description: "Connected payment processors and donation settings.",
        href: "/admin/adminSettings?tab=payment",
        permission: "settings.read",
        icon: CreditCard,
      },
      {
        title: "Exchange Rates",
        description: "Currency rates used across donations and reports.",
        href: "/admin/adminSettings?tab=exchange-rates",
        permission: "settings.read",
        icon: RefreshCw,
      },
      {
        title: "Email",
        description: "Sending address, SMTP, and email delivery.",
        href: "/admin/adminSettings?tab=email",
        permission: "settings.read",
        icon: Mail,
      },
      {
        title: "Homepage",
        description: "Homepage sections, content, and media.",
        href: "/admin/adminSettings?tab=homepage",
        permission: "settings.read",
        icon: Home,
      },
      {
        title: "Logs",
        description: "A record of admin activity and changes.",
        href: "/admin/logs",
        permission: "audit.read",
        icon: ScrollText,
      },
    ],
  },
  {
    title: "Content and data",
    items: [
      {
        title: "Translation",
        description: "Languages and translated content for the public site.",
        href: "/admin/translation",
        permission: "settings.read",
        icon: Languages,
      },
      {
        title: "Data Export",
        description: "Export tables and records for reporting.",
        href: "/admin/data-export",
        permission: "data.export",
        icon: Download,
      },
    ],
  },
];

const AdminSettingsPage = () => {
  const { admin } = useAdminAuth();

  const groups = SETTINGS_GROUPS
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => adminHasPermission(admin, item.permission)),
    }))
    .filter((group) => group.items.length > 0);

  return (
    <main className="min-w-0 space-y-10 p-4 md:p-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">Settings</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Manage your organization, fundraising, finance, and site content.
        </p>
      </div>

      {groups.length === 0 ? (
        <Alert variant="destructive">
          <AlertDescription>You do not have permission to view settings.</AlertDescription>
        </Alert>
      ) : (
        groups.map((group) => (
          <section key={group.title} className="space-y-5">
            <h2 className="text-lg font-semibold tracking-tight text-foreground">{group.title}</h2>

            <div className="grid grid-cols-1 gap-x-10 gap-y-7 md:grid-cols-2 xl:grid-cols-3">
              {group.items.map((item) => {
                const Icon = item.icon;

                return (
                  <Link
                    key={item.title}
                    href={item.href}
                    className="group -m-2 flex items-start gap-3 rounded-xl p-2 transition-colors hover:bg-muted/60"
                  >
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground transition-colors group-hover:bg-background group-hover:text-foreground">
                      <Icon className="size-4" />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold text-foreground">{item.title}</span>
                      <span className="mt-1 block text-sm leading-relaxed text-muted-foreground">
                        {item.description}
                      </span>
                    </span>
                  </Link>
                );
              })}
            </div>
          </section>
        ))
      )}
    </main>
  );
};

export default AdminSettingsPage;
