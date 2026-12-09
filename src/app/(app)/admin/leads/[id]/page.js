import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getT } from "@/i18n";
import { STAFF_ROLES } from "@/lib/permissions";
import { listGroups } from "@/lib/groups";
import { getLead } from "@/lib/leads";
import { localDateTime } from "@/lib/dates";
import { toId } from "@/lib/format";
import ActionForm from "@/components/action-form";
import Icon from "@/components/icons";
import { Card, Field, PageHeader, inputClass } from "@/components/ui";
import LeadFields from "../lead-fields";
import { LeadBadge } from "../lead-badge";
import { convertLeadAction, updateLeadAction } from "../actions";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("leads.title") };
}

// One lead: details and status, then "make a student" (account + group).
export default async function LeadPage({ params, searchParams }) {
  await requireUser(STAFF_ROLES);
  const t = await getT();
  const lead = getLead(toId((await params).id));
  if (!lead) notFound();
  const groups = listGroups();
  const created = (await searchParams).created === "1";

  return (
    <div className="max-w-2xl space-y-4">
      <PageHeader title={lead.full_name} back={{ href: "/admin/leads", label: t("leads.title") }} />
      {created && <p role="status" className="rounded-lg bg-success-soft px-3 py-2 text-sm text-success">{t("leads.created")}</p>}

      <section className="flex flex-wrap items-center gap-3 rounded-2xl bg-gradient-to-br from-accent-soft via-surface to-primary-soft p-4 ring-1 ring-line">
        <LeadBadge status={lead.status} t={t} />
        <a href={`tel:${lead.phone.replace(/[^+\d]/g, "")}`} className="inline-flex items-center gap-1.5 rounded-full bg-success-soft px-3 py-1 text-sm font-medium text-success">
          <Icon name="phone" className="h-4 w-4" /> {lead.phone}
        </a>
        <span className="text-sm text-muted">
          {t("leads.addedOn", { date: localDateTime(lead.created_at).slice(0, 10) })}
          {lead.created_by_name && ` · ${lead.created_by_name}`}
        </span>
      </section>

      {lead.student_id ? (
        <Card tone="secondary" title={t("leads.isStudent")}>
          <Link href={`/admin/users/${lead.student_id}`} className="font-medium text-primary hover:underline">
            {t("leads.openStudent")} →
          </Link>
        </Card>
      ) : (
        lead.status !== "lost" && (
          <Card tone="secondary" title={t("leads.convertTitle")}>
            <p className="mb-3 text-sm text-muted">{t("leads.convertHint")}</p>
            <ActionForm action={convertLeadAction} submitLabel={t("leads.convert")} pendingLabel={t("common.saving")} className="space-y-3">
              <input type="hidden" name="id" value={lead.id} />
              <div className="grid gap-3 sm:grid-cols-3">
                <Field label={t("users.username")} htmlFor="username">
                  <input id="username" name="username" required autoCapitalize="none" autoComplete="off" className={inputClass} />
                </Field>
                <Field label={t("users.password")} htmlFor="password">
                  <input id="password" name="password" type="password" required minLength={8} autoComplete="new-password" className={inputClass} />
                </Field>
                <Field label={t("leads.group")} htmlFor="convert_group">
                  <select id="convert_group" name="group_id" defaultValue={lead.group_id ?? ""} className={inputClass}>
                    <option value="">—</option>
                    {groups.map((g) => (
                      <option key={g.id} value={g.id}>{g.name}</option>
                    ))}
                  </select>
                </Field>
              </div>
              <Field label={t("profile.address")} htmlFor="convert_address">
                <input id="convert_address" name="address" required maxLength={200} className={inputClass} />
              </Field>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label={t("profile.fatherPhone")} htmlFor="convert_father">
                  <input id="convert_father" name="father_phone" type="tel" required placeholder="+998 90 123 45 67" className={inputClass} />
                </Field>
                <Field label={`${t("profile.motherPhone")} (${t("common.optional")})`} htmlFor="convert_mother">
                  <input id="convert_mother" name="mother_phone" type="tel" placeholder="+998 90 123 45 67" className={inputClass} />
                </Field>
              </div>
              <p className="text-xs text-muted">{t("profile.parentHint")}</p>
            </ActionForm>
          </Card>
        )
      )}

      <Card tone="accent" title={t("leads.details")}>
        <ActionForm action={updateLeadAction} submitLabel={t("common.save")} pendingLabel={t("common.saving")}>
          <input type="hidden" name="id" value={lead.id} />
          <LeadFields t={t} lead={lead} groups={groups} />
        </ActionForm>
      </Card>
    </div>
  );
}
