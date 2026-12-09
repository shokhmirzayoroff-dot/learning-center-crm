import Link from "next/link";
import { getT } from "@/i18n";
import { countUsersByRole, setupSteps } from "@/lib/dashboard";
import { dueDate, incomeByMonth, monthSummary, recentPayments, topDebtors } from "@/lib/payments";
import { currentMonth, shiftMonth, today, yesterday } from "@/lib/dates";
import { formatMoney } from "@/lib/format";
import Avatar from "@/components/avatar";
import Icon from "@/components/icons";
import StatCard from "@/components/stat-card";
import SetupSteps from "@/components/setup-steps";
import IncomeChart from "@/components/income-chart";
import PushToggle from "@/components/push-toggle";
import { pendingClaimCount } from "@/lib/claims";
import { pendingRewardCount } from "@/lib/points";
import { vapidKeys } from "@/lib/push";
import { pushLabels } from "@/lib/push-labels";
import { ActivityFeed, HeroButton, HeroCard, QuickActions, SectionTitle, groupByDay } from "@/components/home";

// Home screen for admins and the super admin: month money card with month switcher,
// quick actions, key numbers, debtors and the latest payments.
export default async function StaffHome({ month, basePath, isSuper }) {
  const t = await getT();
  const s = monthSummary(month);
  const debtors = topDebtors(month, 5);
  const claims = pendingClaimCount();
  const rewardRequests = pendingRewardCount();
  const users = countUsersByRole();
  const expected = s.collected + s.debt_amount + s.pending_amount;
  const percent = expected ? Math.round((s.collected / expected) * 100) : 0;
  const money = (amount) => t("home.money", { amount: formatMoney(amount) });
  const pendingText = t("home.pendingLine", { amount: formatMoney(s.pending_amount), count: s.pending_count, date: dueDate(month) });
  const monthName = (m) => `${t(`months.${Number(m.slice(5))}`)} ${m.slice(0, 4)}`;
  const chartLabels = {
    title: t("home.income"),
    vsPrevious: t("home.vsPrevious"),
    inProgress: t("home.inProgress"),
    money,
    monthName,
    monthShort: (m) => t(`monthsShort.${Number(m.slice(5))}`),
  };

  const feed = recentPayments(6).map((p) => ({
    date: p.paid_at, icon: "wallet", tone: "success", title: p.full_name,
    subtitle: `${p.group_name} · ${p.month}`, value: `+${formatMoney(p.amount)}`, valueTone: "success",
    meta: [p.status === "partial" && t("payments.partial"), p.method && t(`payments.methods.${p.method}`)].filter(Boolean).join(" · ") || null,
  }));
  const days = groupByDay(feed, {
    today: today(), yesterday: yesterday(), todayLabel: t("home.todayLabel"), yesterdayLabel: t("home.yesterdayLabel"),
  });

  const monthLink = (delta, label, icon) => (
    <Link
      href={`${basePath}?month=${shiftMonth(month, delta)}`}
      aria-label={label}
      title={label}
      className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/12 ring-1 ring-white/25 hover:bg-white/20"
    >
      <Icon name={icon} className="h-4 w-4" strokeWidth={2.4} />
    </Link>
  );

  return (
    <div className="space-y-7">
      <SetupSteps steps={setupSteps()} t={t} />
      {claims > 0 && (
        <Link
          href="/admin/payments/claims"
          className="fade-up flex items-center gap-3 rounded-2xl bg-accent-soft px-4 py-3 text-accent ring-1 ring-accent/30 hover:opacity-90"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent text-on-primary">
            <Icon name="wallet" className="h-5 w-5" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-semibold">{t("claims.homeTitle", { count: claims })}</span>
            <span className="block text-sm opacity-80">{t("claims.homeHint")}</span>
          </span>
          <Icon name="chevronRight" className="h-5 w-5 shrink-0" />
        </Link>
      )}
      {rewardRequests > 0 && (
        <Link
          href="/admin/rewards"
          className="fade-up flex items-center gap-3 rounded-2xl bg-secondary-soft px-4 py-3 text-secondary ring-1 ring-secondary/30 hover:opacity-90"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-secondary text-on-primary">
            <Icon name="gift" className="h-5 w-5" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-semibold">{t("rewards.homeTitle", { count: rewardRequests })}</span>
            <span className="block text-sm opacity-80">{t("rewards.homeHint")}</span>
          </span>
          <Icon name="chevronRight" className="h-5 w-5 shrink-0" />
        </Link>
      )}
      <PushToggle variant="card" publicKey={vapidKeys().publicKey} labels={pushLabels(t)} />

      <HeroCard>
        <div className="flex items-center justify-between gap-3">
          <div className="text-sm text-white/75">{t("home.collected", { month })}</div>
          <div className="flex gap-1.5">
            {monthLink(-1, t("home.prevMonth"), "chevronLeft")}
            {monthLink(1, t("home.nextMonth"), "chevronRight")}
          </div>
        </div>
        <div className="mt-1 text-3xl font-bold tracking-tight sm:text-4xl">{money(s.collected)}</div>
        <div className="mt-4 max-w-md">
          <div className="h-2 overflow-hidden rounded-full bg-white/20">
            <div className="h-full rounded-full bg-gradient-to-r from-teal-300 to-amber-300" style={{ width: `${percent}%` }} />
          </div>
          <div className="mt-1.5 flex flex-wrap justify-between gap-x-3 gap-y-0.5 text-xs text-white/75">
            <span>{t("home.collectedShare", { percent })}</span>
            <span>{t("home.debtLine", { amount: formatMoney(s.debt_amount), count: s.debt_count })}</span>
            {s.pending_count > 0 && <span className="w-full">{pendingText}</span>}
          </div>
        </div>
        <div className="mt-5">
          <HeroButton href={`/admin/payments?month=${month}`}>{t("nav.payments")}</HeroButton>
        </div>
      </HeroCard>

      <QuickActions
        cols="sm:grid-cols-7"
        items={[
          { href: "/admin/users/new", label: t("users.new"), icon: "userPlus", tone: "primary" },
          { href: "/admin/leads", label: t("leads.title"), icon: "target", tone: "secondary" },
          { href: "/admin/announcements", label: t("announcements.title"), icon: "megaphone", tone: "accent" },
          { href: `/admin/payments?month=${month}`, label: t("nav.payments"), icon: "wallet", tone: "success" },
          { href: `/admin/payments?month=${month}&status=debt`, label: t("home.debtors"), icon: "alert", tone: "danger" },
          { href: "/admin/rewards", label: t("rewards.short"), icon: "gift", tone: "secondary" },
          isSuper
            ? { href: "/super-admin/reports", label: t("nav.reports"), icon: "report", tone: "accent" }
            : { href: "/admin/insights", label: t("nav.reports"), icon: "report", tone: "accent" },
        ]}
      />

      <section className="min-w-0 space-y-3">
        <SectionTitle title={t("home.stats")} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <StatCard label={t("dashboard.students")} value={s.students} />
          <StatCard tone="accent" label={t("dashboard.activeGroups")} value={s.activeGroups} />
          <StatCard tone="secondary" label={t("dashboard.teachers")} value={users.teacher ?? 0} />
          {isSuper ? (
            <StatCard tone="primary" label={t("dashboard.admins")} value={users.admin ?? 0} />
          ) : s.pending_count > 0 ? (
            <StatCard tone="accent" label={t("payments.pending")} value={s.pending_count} />
          ) : (
            <StatCard tone="danger" label={t("dashboard.debtorsMonth", { month })} value={s.debt_count} />
          )}
        </div>
      </section>

      <section className="min-w-0 space-y-3">
        <SectionTitle title={t("home.income")} href={isSuper ? `/super-admin/reports?month=${month}` : undefined} moreLabel={t("nav.reports")} />
        <IncomeChart data={incomeByMonth(month, 6)} month={month} unfinished={month >= currentMonth()} basePath={basePath} labels={chartLabels} />
      </section>

      <div className="grid grid-cols-1 gap-7 md:grid-cols-2 md:gap-4">
        <section className="min-w-0 space-y-3">
          <SectionTitle
            title={t("dashboard.topDebtors")}
            href={`/admin/payments?month=${month}&status=debt`}
            moreLabel={t("home.all")}
          />
          {debtors.length === 0 ? (
            <p className="rounded-2xl bg-success-soft px-4 py-3 text-sm text-success">
              {t("dashboard.noDebtors")}
              {s.pending_count > 0 && <span className="mt-1 block text-accent">{pendingText}</span>}
            </p>
          ) : (
            <ul className="divide-y divide-line overflow-hidden rounded-2xl bg-surface ring-1 ring-line">
              {debtors.map((d) => (
                <li key={`${d.student_id}-${d.group_id}`} className="flex items-center gap-3 px-4 py-3">
                  <Avatar user={{ id: d.student_id, full_name: d.full_name, photo_path: d.photo_path }} size="sm" />
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-medium">{d.full_name}</div>
                    <div className="truncate text-sm text-muted">{d.group_name}{d.phone && ` · ${d.phone}`}</div>
                  </div>
                  <span className="shrink-0 font-semibold text-danger">−{formatMoney(d.owed)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="min-w-0 space-y-3">
          <SectionTitle title={t("home.recentPayments")} href="/admin/payments" moreLabel={t("home.all")} />
          <ActivityFeed days={days} empty={t("home.noRecentPayments")} />
        </section>
      </div>
    </div>
  );
}
