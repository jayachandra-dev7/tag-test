export function getCiteImpact() {
  return typeof window !== "undefined" ? window.CiteImpact : undefined;
}

export function track(name, params) {
  const ci = getCiteImpact();
  if (!ci) return null;
  return ci.track(name, params);
}

export function grantConsent() {
  getCiteImpact()?.grantConsent();
}

export function revokeConsent() {
  getCiteImpact()?.revokeConsent();
}

export function resetConsent() {
  getCiteImpact()?.resetConsent();
}

export function consentState() {
  return getCiteImpact()?.consentState() ?? "unset";
}

export function status() {
  return getCiteImpact()?.status() ?? { consent: "unset", meta: false, ga4: false, clientId: "" };
}

export function getLog() {
  return getCiteImpact()?.getLog() ?? [];
}
