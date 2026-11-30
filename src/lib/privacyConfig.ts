export const PRIVACY_CONFIG = {
  grievanceEmail: "visheshjha2+grievance@gmail.com",
  acknowledgmentTarget: "within 48 hours",
  resolutionTarget: "within 30 days",
  statutoryOuterLimit: "not exceeding 90 days",
  consentVersion: "v1",
  preferencesEvent: "vweb:open-cookie-preferences",
  contactRetention:
    "Contact form messages are kept for up to 12 months from submission, or until resolved or deleted earlier on request, unless a longer period is needed for an active project or service, or to meet legal obligations.",
  rightsRetention:
    "Privacy-rights and grievance requests are kept for up to 12 months after closure or resolution to maintain an audit trail, unless a longer period is required by applicable Indian law.",
  consentRetention:
    "Consent records are retained in anonymized, hashed form for as long as needed to demonstrate compliance with applicable audit obligations.",
  rateLimit: {
    maxSubmissions: 5,
    windowMinutes: 15,
  },
} as const;