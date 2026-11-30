import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3.25.76";

const contactBodySchema = z.object({
  type: z.literal("contact"),
  subjectId: z.string().uuid(),
  consentVersion: z.string().trim().min(1).max(50),
  consent: z.literal(true),
  name: z.string().trim().min(1).max(100),
  email: z.string().trim().email().max(255),
  message: z.string().trim().min(1).max(1000),
});

const privacyRequestBodySchema = z.object({
  type: z.literal("privacy_request"),
  subjectId: z.string().uuid(),
  consentVersion: z.string().trim().min(1).max(50),
  consent: z.literal(true),
  fullName: z.string().trim().min(1).max(100),
  email: z.string().trim().email().max(255),
  requestType: z.enum([
    "access",
    "correction",
    "erasure",
    "withdraw_consent",
    "nominate_representative",
    "grievance",
  ]),
  details: z.string().trim().min(1).max(2000),
});

const consentBodySchema = z.object({
  type: z.literal("consent"),
  subjectId: z.string().uuid(),
  consentVersion: z.string().trim().min(1).max(50),
  choices: z.array(z.object({
    purpose: z.literal("analytics"),
    action: z.enum(["granted", "withdrawn"]),
  })).min(1).max(1),
});

const adminSignInConsentSchema = z.object({
  type: z.literal("admin_sign_in_consent"),
  subjectId: z.string().uuid(),
  consentVersion: z.string().trim().min(1).max(50),
  consent: z.literal(true),
});

const bodySchema = z.discriminatedUnion("type", [
  contactBodySchema,
  privacyRequestBodySchema,
  consentBodySchema,
  adminSignInConsentSchema,
]);

const FUNCTION_URL = Deno.env.get("SUPABASE_URL");
const SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
const HMAC_SECRET = Deno.env.get("RATE_LIMIT_HMAC_SECRET");
const ALLOWED_ORIGINS = new Set([
  "https://vweb.lovable.app",
  "https://id-preview--fca859f1-e42a-4d28-b8b7-91296f1dab45.lovable.app",
  "https://vwebs.netlify.app",
  "http://localhost:8080",
]);

const supabase = FUNCTION_URL && SERVICE_ROLE_KEY
  ? createClient(FUNCTION_URL, SERVICE_ROLE_KEY, {
      auth: { autoRefreshToken: false, persistSession: false },
    })
  : null;

function responseHeaders(origin: string | null) {
  return {
    ...corsHeaders,
    "Access-Control-Allow-Origin": origin && ALLOWED_ORIGINS.has(origin) ? origin : "null",
    "Vary": "Origin",
    "Content-Type": "application/json",
  };
}

function jsonResponse(body: unknown, status: number, origin: string | null, extraHeaders: Record<string, string> = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...responseHeaders(origin), ...extraHeaders },
  });
}

async function hmacHex(value: string) {
  if (!HMAC_SECRET) throw new Error("Missing rate-limit configuration");
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(HMAC_SECRET),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(value));
  return Array.from(new Uint8Array(signature), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

async function applyPublicSubmissionLimit(request: Request) {
  if (!supabase) return { allowed: false, unavailable: true };
  const sourceIp = request.headers.get("cf-connecting-ip")
    ?? request.headers.get("x-real-ip")
    ?? request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  if (!sourceIp || sourceIp.length > 128) return { allowed: false, unavailable: true };

  const bucket = Math.floor(Date.now() / 900_000);
  const [currentHash, previousHash, lockHash] = await Promise.all([
    hmacHex(`bucket:${bucket}:ip:${sourceIp}`),
    hmacHex(`bucket:${bucket - 1}:ip:${sourceIp}`),
    hmacHex(`lock:ip:${sourceIp}`),
  ]);

  const { data, error } = await supabase.rpc("consume_public_submission_rate_limit", {
    p_current_hash: currentHash,
    p_previous_hash: previousHash,
    p_lock_hash: lockHash,
  });
  return { allowed: data === true && !error, unavailable: Boolean(error) };
}

async function writeConsentLog(input: {
  subjectId: string;
  consentVersion: string;
  purpose: string;
  action: "granted" | "withdrawn";
  source: string;
}) {
  if (!supabase) return false;
  const subjectHash = await hmacHex(`consent-subject:${input.subjectId}`);
  const { error } = await supabase.from("consent_logs").insert({
    subject_hash: subjectHash,
    purpose: input.purpose,
    action: input.action,
    source: input.source,
    consent_version: input.consentVersion,
  });
  return !error;
}

Deno.serve(async (request) => {
  const origin = request.headers.get("origin");
  if (request.method === "OPTIONS") {
    return new Response("ok", { headers: responseHeaders(origin) });
  }
  if (request.method !== "POST") return jsonResponse({ error: "Method not allowed" }, 405, origin);
  if (origin && !ALLOWED_ORIGINS.has(origin)) return jsonResponse({ error: "Origin not allowed" }, 403, origin);
  if (!supabase || !HMAC_SECRET) return jsonResponse({ error: "Service temporarily unavailable" }, 503, origin);

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return jsonResponse({ error: "Invalid request" }, 400, origin);
  }

  const parsed = bodySchema.safeParse(rawBody);
  if (!parsed.success) return jsonResponse({ error: "Please check the form fields and consent." }, 400, origin);
  const body = parsed.data;

  if (body.type === "consent") {
    const events = await Promise.all(body.choices.map((choice) => writeConsentLog({
      subjectId: body.subjectId,
      consentVersion: body.consentVersion,
      purpose: choice.purpose,
      action: choice.action,
      source: "cookie_preferences",
    })));
    if (events.some((saved) => !saved)) return jsonResponse({ error: "Could not save your preference. Please retry." }, 503, origin);
    return jsonResponse({ ok: true }, 200, origin);
  }

  if (body.type === "admin_sign_in_consent") {
    const saved = await writeConsentLog({
      subjectId: body.subjectId,
      consentVersion: body.consentVersion,
      purpose: "admin_authentication",
      action: "granted",
      source: "admin_sign_in",
    });
    if (!saved) return jsonResponse({ error: "Could not record your consent. Please retry." }, 503, origin);
    return jsonResponse({ ok: true }, 200, origin);
  }

  const rateResult = await applyPublicSubmissionLimit(request);
  if (!rateResult.allowed) {
    if (rateResult.unavailable) return jsonResponse({ error: "Submissions are temporarily unavailable. Please try again shortly." }, 503, origin);
    return jsonResponse({ error: "Please wait a few minutes before submitting another request." }, 429, origin, { "Retry-After": "900" });
  }

  const isContact = body.type === "contact";
  const consentSaved = await writeConsentLog({
    subjectId: body.subjectId,
    consentVersion: body.consentVersion,
    purpose: isContact ? "contact_processing" : "privacy_rights_processing",
    action: "granted",
    source: isContact ? "contact_form" : "privacy_request",
  });
  if (!consentSaved) return jsonResponse({ error: "Could not record your consent. Please retry." }, 503, origin);

  if (isContact) {
    const { error } = await supabase.from("contact_messages").insert({
      name: body.name,
      email: body.email,
      message: body.message,
    });
    if (error) return jsonResponse({ error: "Could not submit your message. Please try again." }, 400, origin);

    try {
      await fetch("https://formspree.io/f/xykpapqg", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ name: body.name, email: body.email, message: body.message }),
        signal: AbortSignal.timeout(10000),
      });
    } catch {
      // The message is safely stored for admin review; never log form contents.
    }
    return jsonResponse({ ok: true }, 200, origin);
  }

  const { error } = await supabase.from("privacy_requests").insert({
    full_name: body.fullName,
    email: body.email,
    request_type: body.requestType,
    details: body.details,
  });
  if (error) return jsonResponse({ error: "Could not submit your request. Please try again." }, 400, origin);
  return jsonResponse({ ok: true }, 200, origin);
});