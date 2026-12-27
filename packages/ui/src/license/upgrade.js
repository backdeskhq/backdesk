import React from "react";

// What the Pro license unlocks, by feature code (the codes of `license.features` and of the 402 answers)
export const PRO_FEATURES = {
  roles: {
    title: "Custom roles",
    description:
      "Decide what each member can see and do: sections, models, operations, and the fields, actions and segments they can use.",
  },
  sso: {
    title: "Single sign-on",
    description: "Let your team sign in with Google, Microsoft, Okta, GitHub or any OpenID Connect provider.",
  },
  ip_restriction: {
    title: "IP restriction",
    description: "Restrict the admin panel to the IP addresses you list, such as your office or your VPN.",
  },
  agents: {
    title: "AI agents",
    description:
      "An MCP server for your AI agents: scoped agent keys, human approval before an action runs, and a log of everything they did.",
  },
};

export const isFeatureEnabled = (license, feature) => !!(license && license.features && license.features[feature]);

// Explanation of a rejected license key (400 { code: 'invalid_license', reason }) or of an invalid stored one
const reasons = {
  invalid_signature: "This key is not valid. Check that you pasted it entirely.",
  invalid_format: "This does not look like a license key. Check that you pasted it entirely.",
  malformed: "This does not look like a license key. Check that you pasted it entirely.",
};
export const licenseReasonMessage = (reason, fallback = "This license key is not valid.") => reasons[reason] || fallback;

// Upgrade dialog: opened by the API client on a 402 { code: 'license_required', feature }, from anywhere
let openedFeature = null;
const listeners = new Set();
const emit = () => listeners.forEach((listener) => listener());

export const openUpgradeDialog = (feature) => {
  openedFeature = PRO_FEATURES[feature] ? feature : "pro";
  emit();
};

export const closeUpgradeDialog = () => {
  openedFeature = null;
  emit();
};

const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

// Feature whose upgrade dialog is open ("roles", "agents", or "pro" for an unknown one), else null
export const useUpgradeDialogFeature = () => React.useSyncExternalStore(subscribe, () => openedFeature);
