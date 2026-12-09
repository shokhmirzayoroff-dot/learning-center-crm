"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getT } from "@/i18n";
import { STAFF_ROLES } from "@/lib/permissions";
import { getGroup } from "@/lib/groups";
import {
  deleteEvent, deletePromo, getEvent, getPromo, readImage, saveEvent, savePromo,
  setEventImage, setPromoImage, storeImage,
} from "@/lib/promos";
import { readEventForm, readPromoForm } from "@/lib/validation";
import { toId } from "@/lib/format";
import { audit } from "@/lib/audit";

// New picture from the form, the "remove picture" box, or nothing.
async function pictureChange(formData, prefix) {
  const image = await readImage(formData.get("image"));
  if (image.errorKey) return { errorKey: image.errorKey };
  if (image.buf) return { name: storeImage(prefix, image) };
  if (formData.get("remove_image")) return { name: null };
  return {};
}

export async function savePromoAction(formData) {
  const user = await requireUser(STAFF_ROLES);
  const t = await getT();
  const id = toId(formData.get("id"));
  if (id && !getPromo(id)) return { error: t("common.notFound") };
  const { values, errorKey } = readPromoForm(formData);
  if (errorKey) return { error: t(errorKey) };
  if (values.group_id && !getGroup(values.group_id)) return { error: t("promos.errors.group") };
  const picture = await pictureChange(formData, "promo");
  if (picture.errorKey) return { error: t(picture.errorKey) };

  const savedId = savePromo(id, values, user.id);
  if ("name" in picture) setPromoImage(savedId, picture.name);
  await audit(id ? "promo_update" : "promo_create", { type: "promo", id: savedId, name: values.title }, { kind: values.kind, active: values.is_active });
  revalidatePath("/", "layout");
  if (!id) redirect(`/admin/promos?created=1`);
  return { message: t("common.saved") };
}

export async function deletePromoAction(formData) {
  await requireUser(STAFF_ROLES);
  const promo = getPromo(toId(formData.get("id")));
  if (promo) {
    deletePromo(promo.id);
    await audit("promo_delete", { type: "promo", id: promo.id, name: promo.title });
  }
  revalidatePath("/", "layout");
  redirect("/admin/promos");
}

export async function saveEventAction(formData) {
  const user = await requireUser(STAFF_ROLES);
  const t = await getT();
  const id = toId(formData.get("id"));
  if (id && !getEvent(id)) return { error: t("common.notFound") };
  const { values, errorKey } = readEventForm(formData);
  if (errorKey) return { error: t(errorKey) };
  const picture = await pictureChange(formData, "event");
  if (picture.errorKey) return { error: t(picture.errorKey) };

  const savedId = saveEvent(id, values, user.id);
  if ("name" in picture) setEventImage(savedId, picture.name);
  await audit(id ? "event_update" : "event_create", { type: "event", id: savedId, name: values.title }, { kind: values.kind, starts: values.starts_at });
  revalidatePath("/", "layout");
  if (!id) redirect(`/admin/events/${savedId}?created=1`);
  return { message: t("common.saved") };
}

export async function deleteEventAction(formData) {
  await requireUser(STAFF_ROLES);
  const event = getEvent(toId(formData.get("id")));
  if (event) {
    deleteEvent(event.id);
    await audit("event_delete", { type: "event", id: event.id, name: event.title });
  }
  revalidatePath("/", "layout");
  redirect("/admin/events");
}

