"use server";

import { headers } from "next/headers";
import { getT } from "@/i18n";
import { createLead } from "@/lib/leads";
import { readContactForm } from "@/lib/validation";
import { isBlocked, recordFailure } from "@/lib/auth/rate-limit";

// "Request a demo" on the public /site page: saved as a new lead (source
// "website"), which shows up in the admin's leads and "Today's tasks".
export async function contactAction(formData) {
  const t = await getT();
  // Bots fill every field; people never see this one.
  if (String(formData.get("website") ?? "")) return { message: t("site.contact.thanks") };
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0].trim() || "local";
  const key = `site:${ip}`;
  if (isBlocked(key)) return { error: t("site.errors.tooMany") };
  const { values, errorKey } = readContactForm(formData);
  if (errorKey) return { error: t(errorKey) };
  recordFailure(key); // counts requests: at most 5 per 15 minutes from one address
  createLead(
    {
      full_name: values.full_name, phone: values.phone, course: t("site.contact.course"),
      source: "website", status: "new", trial_date: null, group_id: null, note: values.note,
    },
    null,
  );
  return { message: t("site.contact.thanks") };
}
