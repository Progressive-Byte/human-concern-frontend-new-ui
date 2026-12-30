import { adminApiRequest } from "./api";

export function adminLogin(payload) {
  return adminApiRequest("/admin/auth/login", { method: "POST", body: JSON.stringify(payload) });
}

export function adminVerifyTwoFactor(payload) {
  return adminApiRequest("/admin/auth/two-factor/verify", { method: "POST", body: JSON.stringify(payload) });
}

export function adminStartTwoFactorSetup(payload) {
  return adminApiRequest("/admin/auth/two-factor/setup/start", { method: "POST", body: JSON.stringify(payload) });
}

export function adminConfirmTwoFactorSetup(payload) {
  return adminApiRequest("/admin/auth/two-factor/setup/confirm", { method: "POST", body: JSON.stringify(payload) });
}

export function adminResetTwoFactorGroup(payload) {
  return adminApiRequest("/admin/auth/two-factor/reset-group", { method: "POST", body: JSON.stringify(payload) });
}

export function adminGetTwoFactorStatus() {
  return adminApiRequest("/admin/auth/two-factor/status", { method: "GET", cache: "no-store" });
}

export function adminChangePassword(payload) {
  return adminApiRequest("/admin/auth/change-password", { method: "POST", body: JSON.stringify(payload) });
}

export function adminRequestPasswordReset(payload) {
  return adminApiRequest("/admin/auth/request-password-reset", { method: "POST", body: JSON.stringify(payload) });
}

export function adminResetPassword(payload) {
  return adminApiRequest("/admin/auth/reset-password", { method: "POST", body: JSON.stringify(payload) });
}
