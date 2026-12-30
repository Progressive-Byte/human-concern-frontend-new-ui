// The same rules as the API: a 6-digit app code, or a 16-character backup code.
const APP_CODE = /^\d{6}$/;
const BACKUP_CODE = /^[A-Z2-7]{16}$/;

const MESSAGES = {
  app: "Enter all 6 digits from your authenticator app.",
  backup: "Enter the full backup code. It has 16 letters and numbers.",
  any: "Enter the 6 digits from your app, or a full backup code.",
};

/** Returns a message for the user, or "" when the code looks complete. `type`: app, backup or any. */
export function getTwoFactorCodeError(code, type) {
  const value = String(code || "").replace(/[\s-]/g, "").toUpperCase();
  const valid = (type !== "backup" && APP_CODE.test(value)) || (type !== "app" && BACKUP_CODE.test(value));
  return valid ? "" : MESSAGES[type];
}
