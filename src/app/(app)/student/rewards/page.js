import { requireStudentView } from "@/lib/student-view";
import { getT } from "@/i18n";
import { graduatedGroups, listRewards, POINT_RULES, studentPoints, studentRewardRequests } from "@/lib/points";
import ActionForm from "@/components/action-form";
import { HeroButton, HeroCard } from "@/components/home";
import { Badge, Empty, ListCard, StudentSubPage } from "@/components/student-ui";
import { requestRewardAction } from "./actions";

const REQUEST_BADGE = { pending: "pending", given: "paid", rejected: "debt" };

export async function generateMetadata() {
  const t = await getT();
  return { title: t("rewards.studentTitle") };
}

// Points balance, how they are earned, the reward shop, my requests and certificates.
export default async function StudentRewardsPage({ searchParams }) {
  const { student, isParent } = await requireStudentView();
  const t = await getT();
  const pts = studentPoints(student.id);
  const rewards = listRewards({ activeOnly: true });
  const requests = studentRewardRequests(student.id);
  const certificates = graduatedGroups(student.id);
  const R = POINT_RULES;
  const sent = (await searchParams).sent === "1";

  return (
    <StudentSubPage title={t("rewards.studentTitle")} backLabel={t("nav.dashboard")}>
      <HeroCard>
        <div className="text-sm text-white/80">{t("rewards.balance")}</div>
        <div className="mt-1 text-4xl font-bold tracking-tight">{t("rewards.pointsValue", { count: pts.balance })}</div>
        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-white/85">
          <span>{t("rewards.earned", { count: pts.earned })}</span>
          <span>{t("rewards.spent", { count: pts.spent })}</span>
        </div>
        <div className="mt-4">
          <HeroButton href="/student/rating">{t("rating.title")}</HeroButton>
        </div>
      </HeroCard>

      <section className="space-y-2">
        <h2 className="font-semibold">{t("rewards.whereFrom")}</h2>
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {Object.entries(pts.parts).map(([key, value]) => (
            <li key={key} className="rounded-2xl bg-surface p-3 ring-1 ring-line">
              <div className="text-xs text-muted">{t(`rewards.parts.${key}`)}</div>
              <div className="text-lg font-semibold">{value}</div>
            </li>
          ))}
        </ul>
        <details className="rounded-2xl bg-secondary-soft/60 p-3 text-sm ring-1 ring-line">
          <summary className="cursor-pointer font-medium text-secondary">{t("rewards.howToEarn")}</summary>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-muted">
            <li>{t("rewards.rules.attendance", { present: R.present, late: R.late })}</li>
            <li>{t("rewards.rules.grades", { a: R.grade90, b: R.grade75, c: R.grade60 })}</li>
            <li>{t("rewards.rules.payment", { points: R.payment })}</li>
            <li>{t("rewards.rules.bonus")}</li>
          </ul>
        </details>
      </section>

      <section className="space-y-2">
        <h2 className="font-semibold">{t("rewards.shop")}</h2>
        {rewards.length === 0 ? (
          <Empty>{t("rewards.noRewards")}</Empty>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2">
            {rewards.map((r) => {
              const out = r.stock === 0;
              const short = pts.balance < r.cost;
              return (
                <li key={r.id} className="flex flex-col rounded-2xl border-l-4 border-accent bg-accent-soft/60 p-4 ring-1 ring-line">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-semibold">{r.name}</h3>
                    <span className="shrink-0 rounded-full bg-surface px-2 py-0.5 text-sm font-semibold text-accent ring-1 ring-line">
                      {t("rewards.pointsValue", { count: r.cost })}
                    </span>
                  </div>
                  {r.description && <p className="mt-1 text-sm text-muted">{r.description}</p>}
                  {r.stock != null && <p className="mt-1 text-xs text-muted">{t("rewards.left", { count: r.stock })}</p>}
                  <div className="mt-3">
                    {isParent ? (
                      <p className="text-sm text-muted">{t("parents.rewardHint")}</p>
                    ) : out || short ? (
                      <p className="text-sm text-muted">
                        {out ? t("rewards.errors.outOfStock") : t("rewards.need", { count: r.cost - pts.balance })}
                      </p>
                    ) : (
                      <ActionForm action={requestRewardAction} submitLabel={t("rewards.get")} pendingLabel={t("common.saving")}>
                        <input type="hidden" name="reward_id" value={r.id} />
                      </ActionForm>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {requests.length > 0 && (
        <section id="requests" className="scroll-mt-20 space-y-2">
          {sent && (
            <p role="status" className="rounded-2xl bg-success-soft px-4 py-3 text-sm font-medium text-success ring-1 ring-success/30">
              {t("rewards.requested")}
            </p>
          )}
          <h2 className="font-semibold">{t("rewards.myRequests")}</h2>
          <ListCard tone="primary">
            {requests.map((q) => (
              <li key={q.id} className="flex items-center justify-between gap-3 px-3 py-2.5 text-sm">
                <span className="min-w-0">
                  <span className="block truncate font-medium">{q.reward_name}</span>
                  <span className="block text-xs text-muted">
                    {t("rewards.pointsValue", { count: q.cost })} · {q.created_at.slice(0, 10)}
                    {q.reason && ` · ${q.reason}`}
                  </span>
                </span>
                <Badge kind={REQUEST_BADGE[q.status]}>{t(`rewards.status.${q.status}`)}</Badge>
              </li>
            ))}
          </ListCard>
        </section>
      )}

      <section className="space-y-2">
        <h2 className="font-semibold">{t("certificate.mine")}</h2>
        {certificates.length === 0 ? (
          <Empty>{t("certificate.none")}</Empty>
        ) : (
          <ListCard tone="secondary">
            {certificates.map((c) => (
              <li key={c.id} className="flex items-center justify-between gap-3 px-3 py-2.5 text-sm">
                <span className="min-w-0 truncate font-medium">🎓 {c.name} <span className="font-normal text-muted">· {c.date}</span></span>
                <a href={`/print/certificate/${c.id}/${student.id}`} target="_blank" className="shrink-0 font-medium text-primary hover:underline">
                  {t("certificate.open")}
                </a>
              </li>
            ))}
          </ListCard>
        )}
      </section>
    </StudentSubPage>
  );
}
