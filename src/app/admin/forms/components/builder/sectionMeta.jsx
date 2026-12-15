"use client";

import {
  CircleDollarSign,
  Clock,
  CreditCard,
  Eye,
  FileText,
  HeartHandshake,
  ImageIcon,
  Megaphone,
  PackagePlus,
  Repeat,
  SlidersHorizontal,
} from "lucide-react";

// Section identity for the left builder panel.
export const BUILDER_SECTION_META = {
  amount: {
    Icon: CircleDollarSign,
    description: "Currencies, limits and preset gift amounts.",
  },
  recurring: {
    Icon: Repeat,
    description: "Preset schedules and options for recurring gifts.",
  },
  causes: {
    Icon: HeartHandshake,
    description: "Which causes donors can give to.",
  },
  addons: {
    Icon: PackagePlus,
    description: "Optional extras donors can add to a gift.",
  },
  marketing: {
    Icon: Megaphone,
    description: "How the marketing consent checkbox appears.",
  },
  details: {
    Icon: SlidersHorizontal,
    description: "Donor privacy settings.",
  },
  notes: {
    Icon: FileText,
    description: "Extra questions shown to donors on the form.",
  },
  payment: {
    Icon: CreditCard,
    description: "Which payment methods this form offers.",
  },
};

// Section identity for the "Form details" tab.
export const DETAILS_SECTION_META = {
  basics: {
    Icon: FileText,
    description: "Internal and public information for this form.",
  },
  "campaign-details": {
    Icon: SlidersHorizontal,
    description: "Campaign type, categories and partner branding.",
  },
  goals: {
    Icon: CircleDollarSign,
    description: "Fundraising goal and campaign dates.",
  },
  designations: {
    Icon: HeartHandshake,
    description: "Optional designations donors can choose.",
  },
  media: {
    Icon: ImageIcon,
    description: "Thumbnail, slider images and video.",
  },
  "public-display": {
    Icon: Eye,
    description: "What the public page shows, and the Donate button label.",
  },
  "unavailable-page": {
    Icon: Clock,
    description: "The page shown while this form is not published.",
  },
};

/** Shared section header: icon, title and a short description. */
export function SectionHeader({ icon: Icon, title, description }) {
  return (
    <span className="flex min-w-0 items-start gap-2.5">
      {Icon ? (
        <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-md bg-muted text-muted-foreground">
          <Icon className="size-4" aria-hidden="true" />
        </span>
      ) : null}
      <span className="min-w-0">
        <span className="block text-base font-semibold leading-snug text-foreground">{title}</span>
        {description ? (
          <span className="mt-0.5 block text-xs font-normal leading-snug text-muted-foreground">
            {description}
          </span>
        ) : null}
      </span>
    </span>
  );
}
