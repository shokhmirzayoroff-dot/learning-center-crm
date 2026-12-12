import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { getT } from "@/i18n";
import { STAFF_ROLES } from "@/lib/permissions";
import { listRewardRequests, listRewards, pendingRewardCount } from "@/lib/points";
import { localDateTime } from "@/lib/dates";
import { paginate } from "@/lib/paging";
import ActionForm from "@/components/action-form";
import Avatar from "@/components/avatar";
import Pager, { pagerLabels } from "@/components/pager";
import { Card, Field, PageHeader, inputClass } from "@/components/ui";
import { createRewardAction, giveRewardAction, rejectRewardAction, updateRewardAction } from "./actions";

const TABS = ["pending", "given", "rejected", "catalog"];
const BADGE = { pending: "bg-accent-soft text-accent", given: "bg-success-soft text-success", rejected: "bg-danger-soft text-danger" };

export async function generateMetadata() {
  const t = await getT();
  return { title: t("rewards.title") };
}

function RewardFields({ t, reward }) {
  return (
    <div className="grid gap-3 sm:grid-cols-[1fr_7rem_7rem]">
      <Field label={t("rewards.name")} htmlFor={`name-${reward?.id ?? "new"}`}>
        <input id={`name-${reward?.id ?? "new"}`} name="name" required maxLength={100} defaultValue={reward?.name} className={inputClass} />
      </Field>
      <Field label={t("rewards.cost")} htmlFor={`cost-${reward?.id ?? "new"}`}>
        <input id={`cost-${reward?.id ?? "new"}`} name="cost" type="number" min="1" required defaultValue={reward?.cost} className={inputClass} />
      </Field>
      <Field label={t("rewards.stock")} htmlFor={`stock-${reward?.id ?? "new"}`}>
        <input id={`stock-${reward?.id ?? "new"}`} name="stock" type="number" min="0" defaultValue={reward?.stock ?? ""} placeholder="∞" className={inputClass} />
      </Field>
      <div className="sm:col-span-3">
        <Field label={`${t("rewards.description")} (${t("common.optional")})`} htmlFor={`desc-${reward?.id ?? "new"}`}>
          <input id={`desc-${reward?.id ?? "new"}`} name="description" maxLength={300} defaultValue={reward?.description ?? ""} className={inputClass} />
        </Field>
      </div>
    </div>
  );
}

// Points shop for staff: requests from students to hand over, and the list of rewards.
export default async function RewardsPage({ searchParams }) {
  await requireUser(STAFF_ROLES);
  const t = await getT();
  const params = await searchParams;
  const tab = TABS.includes(params.tab) ? params.tab : "pending";
  const pending = pendingRewardCount();

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <PageHeader title={t("rewards.title")} />
      <p className="-mt-2 text-sm text-muted">{t("rewards.staffIntro")}</p>
      {/* Result of the last hand-over / rejection (the request has left the list). */}
      {(params.done === "given" || params.done === "rejected") && (
        <p role="status" className="rounded-2xl bg-success-soft px-4 py-3 text-sm font-medium text-success ring-1 ring-success/30">
          {t(params.done === "given" ? "rewards.givenDone" : "rewards.rejectedDone")}
        </p>
      )}
      <nav className="flex gap-2 overflow-x-auto">
        {TABS.map((key) => (
          <Link
            key={key}
            href={`/admin/rewards${key === "pending" ? "" : `?tab=${key}`}`}
            className={`shrink-0 rounded-full px-3 py-1.5 text-sm font-medium ring-1 ${
              key === tab ? "bg-primary text-on-primary ring-primary" : "bg-surface text-muted ring-line hover:bg-soft"
            }`}
          >
            {t(`rewards.tabs.${key}`)}{key === "pending" && ` ${pending}`}
          </Link>
        ))}
      </nav>
      {tab === "catalog" ? <Catalog t={t} /> : <Requests t={t} status={tab} page={params.page} />}
    </div>
  );
}

function Catalog({ t }) {
  const rewards = listRewards();
  return (
    <>
      <Card tone="accent" title={t("rewards.new")}>
        <ActionForm action={createRewardAction} submitLabel={t("common.add")} pendingLabel={t("common.saving")} resetOnSuccess>
          <RewardFields t={t} />
        </ActionForm>
      </Card>
      {rewards.length === 0 ? (
        <p className="rounded-2xl bg-surface px-4 py-3 text-sm text-muted ring-1 ring-line">{t("rewards.noRewards")}</p>
      ) : (
        <ul className="space-y-3">
          {rewards.map((r) => (
            <li key={r.id} className={`rounded-2xl bg-surface p-4 shadow-sm ring-1 ring-line ${r.is_active ? "" : "opacity-70"}`}>
              <details>
                <summary className="flex cursor-pointer items-center justify-between gap-3">
                  <span className="min-w-0">
                    <span className="block truncate font-medium">{r.name}</span>
                    <span className="block text-xs text-muted">
                      {t("rewards.pointsValue", { count: r.cost })} · {r.stock == null ? t("rewards.unlimited") : t("rewards.left", { count: r.stock })} · {t("rewards.givenCount", { count: r.given })}
                    </span>
                  </span>
                  {!r.is_active && <span className="shrink-0 rounded-full bg-soft px-2 py-0.5 text-xs text-muted">{t("rewards.hidden")}</span>}
                </summary>
                <ActionForm action={updateRewardAction} className="mt-3 space-y-3" submitLabel={t("common.save")} pendingLabel={t("common.saving")}>
                  <input type="hidden" name="id" value={r.id} />
                  <RewardFields t={t} reward={r} />
                  <label className="flex items-center gap-2 text-sm">
                    <input type="checkbox" name="is_active" value="1" defaultChecked={!!r.is_active} /> {t("rewards.active")}
                  </label>
                </ActionForm>
              </details>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function Requests({ t, status, page }) {
  const paging = paginate(listRewardRequests(status), page, 20);
  if (paging.total === 0) {
    return <p className="rounded-2xl bg-surface px-4 py-3 text-sm text-muted ring-1 ring-line">{t(`rewards.empty.${status}`)}</p>;
  }
  return (
    <>
      <ul className="space-y-3">
        {paging.items.map((q) => (
          <li key={q.id} className={`rounded-2xl border-l-4 bg-surface p-4 shadow-sm ring-1 ring-line ${q.status === "pending" ? "border-accent" : q.status === "given" ? "border-success" : "border-danger"}`}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <Avatar user={{ id: q.student_id, full_name: q.full_name, photo_path: q.photo_path }} size="sm" />
                <div className="min-w-0">
                  <Link href={`/admin/users/${q.student_id}`} className="block truncate font-medium hover:underline">{q.full_name}</Link>
                  <div className="truncate text-sm text-muted">🎁 {q.reward_name} · {localDateTime(q.created_at)}</div>
                </div>
              </div>
              <div className="text-right">
                <div className="font-bold">{t("rewards.pointsValue", { count: q.cost })}</div>
                <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${BADGE[q.status]}`}>{t(`rewards.status.${q.status}`)}</span>
              </div>
            </div>
            {q.decided_at && (
              <p className="mt-2 text-sm text-muted">
                {localDateTime(q.decided_at)}{q.decided_by_name && ` · ${q.decided_by_name}`}
                {q.reason && <span className="text-danger"> · {q.reason}</span>}
              </p>
            )}
            {q.status === "pending" && (
              <div className="mt-3 grid gap-2 sm:grid-cols-[auto_1fr]">
                <ActionForm action={giveRewardAction} submitLabel={t("rewards.give")} buttonClassName="w-full rounded-lg bg-success px-4 py-2 text-sm font-medium text-on-primary hover:opacity-90 disabled:opacity-60">
                  <input type="hidden" name="id" value={q.id} />
                </ActionForm>
                <ActionForm action={rejectRewardAction} className="flex flex-wrap items-start gap-2" submitLabel={t("claims.reject")} buttonClassName="rounded-lg border border-danger px-4 py-2 text-sm font-medium text-danger hover:bg-danger-soft disabled:opacity-60">
                  <input type="hidden" name="id" value={q.id} />
                  <input name="reason" maxLength={200} placeholder={t("claims.reasonPlaceholder")} aria-label={t("claims.reason")} className={`${inputClass} min-w-0 flex-1 basis-48`} />
                </ActionForm>
              </div>
            )}
          </li>
        ))}
      </ul>
      <Pager paging={paging} params={{ tab: status === "pending" ? "" : status }} basePath="/admin/rewards" labels={pagerLabels(t)} />
    </>
  );
}
