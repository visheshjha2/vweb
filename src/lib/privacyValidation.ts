import { z } from "zod";

const requiredConsent = z.literal(true, {
  errorMap: () => ({ message: "Please provide consent before submitting." }),
});

export const contactSubmissionSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(100, "Name must be 100 characters or fewer"),
  email: z.string().trim().email("Enter a valid email address").max(255, "Email must be 255 characters or fewer"),
  message: z.string().trim().min(1, "Message is required").max(1000, "Message must be 1000 characters or fewer"),
  consent: requiredConsent,
});

export const privacyRequestTypes = [
  "access",
  "correction",
  "erasure",
  "withdraw_consent",
  "nominate_representative",
  "grievance",
] as const;

export const privacyRequestSchema = z.object({
  fullName: z.string().trim().min(1, "Name is required").max(100, "Name must be 100 characters or fewer"),
  email: z.string().trim().email("Enter a valid email address").max(255, "Email must be 255 characters or fewer"),
  requestType: z.enum(privacyRequestTypes),
  details: z.string().trim().min(1, "Please describe your request").max(2000, "Details must be 2000 characters or fewer"),
  consent: requiredConsent,
});

export type ContactSubmission = z.infer<typeof contactSubmissionSchema>;
export type PrivacyRequestSubmission = z.infer<typeof privacyRequestSchema>;
export type PrivacyRequestType = (typeof privacyRequestTypes)[number];

export const consentPurposeSchema = z.enum([
  "analytics",
  "contact_processing",
  "privacy_rights_processing",
  "admin_authentication",
]);

export const consentActionSchema = z.enum(["granted", "withdrawn"]);