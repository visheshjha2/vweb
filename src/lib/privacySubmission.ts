import { PRIVACY_CONFIG } from "@/lib/privacyConfig";
import { supabase } from "@/integrations/supabase/client";

const SESSION_SUBJECT_KEY = "vweb_privacy_subject_id";

export function getPrivacySubjectId(): string {
  if (typeof window === "undefined") return crypto.randomUUID();

  try {
    const stored = window.sessionStorage.getItem(SESSION_SUBJECT_KEY);
    if (stored) return stored;
    const created = window.crypto.randomUUID();
    window.sessionStorage.setItem(SESSION_SUBJECT_KEY, created);
    return created;
  } catch {
    return window.crypto.randomUUID();
  }
}

export async function submitPublicForm<T extends Record<string, unknown>>(payload: T) {
  return supabase.functions.invoke("submit-public-form", {
    body: {
      ...payload,
      subjectId: getPrivacySubjectId(),
      consentVersion: PRIVACY_CONFIG.consentVersion,
    },
  });
}