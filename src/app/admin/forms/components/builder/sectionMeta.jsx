"use client";

import { humanizeFormError } from "@/utils/formValidationMessages";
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
  Target,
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
  objectives: {
    Icon: Target,
    description: "Which objectives appear for donors on this form.",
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

function collectErrorMessages(value, out) {
  if (!value) return;
  if (typeof value === "string") {
    const text = humanizeFormError(value);
    if (text) out.push(text);
    return;
  }
  if (Array.isArray(value)) {
    for (const item of value) collectErrorMessages(item, out);
    return;
  }
  if (typeof value === "object") {
    for (const item of Object.values(value)) collectErrorMessages(item, out);
  }
}

export function sectionErrorMessages(errors) {
  const out = [];
  collectErrorMessages(errors, out);
  return Array.from(new Set(out));
}

const CAMPAIGN_TYPES = ["normal", "ramadan", "qurbani", "seasonal", "ongoing"];
const COMBINED_CAMPAIGN_DETAILS_ERROR = "Choose a campaign type and at least one category";

/** Split the old combined campaign-details message into what is actually missing. */
export function refineCampaignDetailsErrors(errors, { campaignType, categoryIds } = {}) {
  const list = sectionErrorMessages(errors);
  if (!list.includes(COMBINED_CAMPAIGN_DETAILS_ERROR)) return list;

  const typeOk = CAMPAIGN_TYPES.includes(String(campaignType || "").trim().toLowerCase());
  const hasCategory = Array.isArray(categoryIds) && categoryIds.length > 0;
  const out = [];
  for (const message of list) {
    if (message !== COMBINED_CAMPAIGN_DETAILS_ERROR) {
      out.push(message);
      continue;
    }
    if (!typeOk) out.push("Choose a campaign type.");
    if (!hasCategory) out.push("Choose at least one category.");
    if (typeOk && hasCategory) out.push(message);
  }
  return Array.from(new Set(out));
}

const AMOUNT_FIELD_ERRORS = new Set([
  "Enter a minimum donation greater than 0.",
  "Add at least one suggested amount.",
]);
// Currency always defaults to USD now, so the old required-currency message is obsolete.
const IGNORED_GOAL_ERRORS = new Set(["Choose at least one currency."]);

/** Move goal messages that are edited in the Visual builder to the amount section. */
export function routeGoalAmountErrors(errorsBySection = {}) {
  const toList = (value) => (Array.isArray(value) ? value : value ? [value] : []);
  const rawGoals = toList(errorsBySection.goalsDates);
  const rawAmount = toList(errorsBySection.amount);
  const isIgnored = (message) => IGNORED_GOAL_ERRORS.has(typeof message === "string" ? message : "");

  const goals = rawGoals.filter((message) => !isIgnored(message));
  const amount = rawAmount.filter((message) => !isIgnored(message));
  const goalsChanged = goals.length !== rawGoals.length;
  const amountChanged = amount.length !== rawAmount.length;

  const moved = [];
  const kept = [];
  for (const message of goals) {
    const text = typeof message === "string" ? message : "";
    if (AMOUNT_FIELD_ERRORS.has(text)) moved.push(message);
    else kept.push(message);
  }

  if (!moved.length && !goalsChanged && !amountChanged) return errorsBySection;

  return {
    ...errorsBySection,
    goalsDates: kept,
    amount: Array.from(new Set([...amount, ...moved])),
  };
}

/** Shared status badge info for details and builder sections. */
export function sectionStatusMeta({ required, complete, errors }) {
  const list = sectionErrorMessages(errors);
  if (list.length) {
    const statusHint = list.length > 1 ? `${list[0]} +${list.length - 1} more` : list[0];
    return {
      required,
      statusLabel: "Needs attention",
      statusVariant: "destructive",
      statusClassName: "",
      statusHint,
      statusErrors: list,
    };
  }
  if (complete) {
    return {
      required,
      statusLabel: "Complete",
      statusVariant: "secondary",
      statusClassName: "border-emerald-200 bg-emerald-50 text-emerald-700",
    };
  }
  if (required) {
    return {
      required,
      statusLabel: "Required",
      statusVariant: "outline",
      statusClassName: "border-amber-300 bg-amber-50 text-amber-700",
    };
  }
  return { required, statusLabel: "Optional", statusVariant: "outline", statusClassName: "" };
}

/** Shared section header: icon, title and a short description. */
export function SectionHeader({ icon: Icon, title, description, statusHint }) {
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
        {statusHint ? (
          <span className="mt-1 block text-xs font-medium leading-snug text-destructive">
            {statusHint}
          </span>
        ) : null}
      </span>
    </span>
  );
}
