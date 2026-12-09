"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { toId } from "@/lib/format";
import { addInterest, getEvent, getPromo, toggleSignup } from "@/lib/promos";

// Taps on the home screen (students; parents too once they have a cabinet).
const HOME_ROLES = ["student", "parent"];

// "I'm interested" on a new-group banner -> a lead for staff (once per user).
export async function promoInterestAction(formData) {
  const user = await requireUser(HOME_ROLES);
  const promo = getPromo(toId(formData.get("promo_id")));
  if (!promo || !promo.is_active || promo.kind !== "new_group") return;
  addInterest(promo, user);
  revalidatePath("/", "layout");
}

// "I'm going" / cancel on an event or free lesson.
export async function eventSignupAction(formData) {
  const user = await requireUser(HOME_ROLES);
  const event = getEvent(toId(formData.get("event_id")));
  if (!event) return;
  toggleSignup(event, user);
  revalidatePath("/", "layout");
}
