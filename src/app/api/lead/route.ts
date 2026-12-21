import { NextResponse } from "next/server";
import { sendLeadEmails, type LeadPayload } from "../../../lib/lead-mailer";
import { appendLeadToSheet } from "../../../lib/google-sheets";

export const runtime = "nodejs";

const WINDOW_MS = 60_000;
const MAX_REQUESTS_PER_WINDOW = 5;

const ipHits = new Map<string, { count: number; resetAt: number }>();

function clean(value: FormDataEntryValue | null) {
  return typeof value === "string" ? value.trim() : "";
}

function isEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function isRateLimited(ip: string) {
  const now = Date.now();
  const entry = ipHits.get(ip);

  if (!entry || entry.resetAt <= now) {
    ipHits.set(ip, { count: 1, resetAt: now + WINDOW_MS });
    return false;
  }

  if (entry.count >= MAX_REQUESTS_PER_WINDOW) {
    return true;
  }

  entry.count += 1;
  return false;
}

function buildLead(formData: FormData): LeadPayload {
  const selectedVaccines = formData
    .getAll("vaccine")
    .map((value) => clean(value))
    .filter(Boolean);
  const otherVaccine = clean(formData.get("vaccineOther"));
  const vaccine = selectedVaccines
    .map((item) => (item === "Outras" && otherVaccine ? `Outras: ${otherVaccine}` : item))
    .join(", ");

  return {
    name: clean(formData.get("name")),
    email: clean(formData.get("email")).toLowerCase(),
    phone: clean(formData.get("phone")),
    coupon: clean(formData.get("coupon")),
    vaccine,
  };
}

function isValidLead(lead: LeadPayload) {
  if (!lead.name || lead.name.length < 3 || lead.name.length > 120) {
    return false;
  }

  if (!isEmail(lead.email) || lead.email.length > 180) {
    return false;
  }

  if (!lead.phone || lead.phone.length < 8 || lead.phone.length > 40) {
    return false;
  }

  if (lead.coupon.length > 40 || lead.vaccine.length > 500) {
    return false;
  }

  return true;
}

function redirectTo(path: string, request: Request) {
  return NextResponse.redirect(new URL(path, request.url), { status: 303 });
}

export async function POST(request: Request) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";

  const fluCampaign = new URL(request.url).searchParams.get("campaign") === "gripe-2027";
  function result(status: string) {
    if (!fluCampaign) return redirectTo(`/obrigado?status=${status}`, request);
    const code = { ok: 200, invalid: 400, "rate-limited": 429, error: 503 }[status];
    return NextResponse.json({ status }, { status: code });
  }

  if (isRateLimited(ip)) {
    return result("rate-limited");
  }

  const formData = await request.formData();

  if (clean(formData.get("website"))) {
    return result("ok");
  }

  const lead = buildLead(formData);

  if (fluCampaign) {
    const digits = lead.phone.replace(/\D/g, "");
    if (formData.get("consent") !== "yes" || !/^(55)?[1-9]\d{9,10}$/.test(digits)) {
      return result("invalid");
    }
    lead.phone = digits;
    lead.vaccine = "Gripe 2027 - Interesse familiar";
    lead.coupon = "";
  }

  if (!isValidLead(lead)) {
    return result("invalid");
  }

  try {
    await appendLeadToSheet(lead);
    if (fluCampaign) {
      // A saved registration must not be submitted twice if SMTP fails.
      await sendLeadEmails(lead, true).catch(() => console.error("Flu campaign email failed"));
    } else {
      await sendLeadEmails(lead);
    }
    return result("ok");
  } catch (error) {
    console.error("Lead submission failed", error);
    return result("error");
  }
}
