export const GENERAL_GROUPS = {
  organization: {
    label: "Organization",
    description: "Profile, contact details and tipping defaults.",
    saveLabel: "Save organization settings",
    sections: {
      organization: [
        "organizationName",
        "taxId",
        "address",
        "phone",
        "contactEmail",
        "taxAcknowledgmentStatement",
        "tipMinPercent",
        "tipMaxPercent",
        "tipDefaultPercent",
        "tipLabel",
        "tipDescription",
      ],
    },
  },
  formFields: {
    label: "Donation form fields",
    description: "Shown on every complex donation form.",
    saveLabel: "Save form fields",
    sections: {
      organization: ["causeDropdown", "globalNote"],
    },
  },
  platform: {
    label: "Platform",
    description: "Language and third-party keys.",
    saveLabel: "Save platform settings",
    sections: {
      localization: ["defaultLanguage"],
      integrations: ["googleMapsApiKey"],
    },
  },
};

export function regularGlobalNotes(organization) {
  const notes = Array.isArray(organization?.globalNote) ? organization.globalNote : [];
  return notes.filter((note) => note?.key !== "global_cause_dropdown");
}

function sectionValue(settings, section, key) {
  if (section === "organization" && key === "globalNote") {
    return regularGlobalNotes(settings?.organization);
  }
  return settings?.[section]?.[key];
}

function valuesEqual(a, b) {
  return JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
}

export function getGroupChange(value, initial, groupKey) {
  const group = GENERAL_GROUPS[groupKey];
  if (!group) return { payload: {}, keysBySection: {}, dirty: false };

  const payload = {};
  const keysBySection = {};

  for (const [section, keys] of Object.entries(group.sections)) {
    const patch = {};
    const changedKeys = [];
    for (const key of keys) {
      const current = sectionValue(value, section, key);
      const original = sectionValue(initial, section, key);
      if (!valuesEqual(current, original)) {
        patch[key] = current;
        changedKeys.push(key);
      }
    }
    if (changedKeys.length) {
      payload[section] = patch;
      keysBySection[section] = changedKeys;
    }
  }

  return { payload, keysBySection, dirty: Object.keys(payload).length > 0 };
}

export function isGroupDirty(value, initial, groupKey) {
  return getGroupChange(value, initial, groupKey).dirty;
}

export function isGeneralDirty(value, initial) {
  return Object.keys(GENERAL_GROUPS).some((groupKey) => isGroupDirty(value, initial, groupKey));
}
