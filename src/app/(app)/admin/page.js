import { requireUser } from "@/lib/auth";
import { getT } from "@/i18n";
import { countDebts, countGroups, countUsersByRole, currentMonth } from "@/lib/dashboard";
import StatCard from "@/components/stat-card";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("roles.admin") };
}

export default async function AdminPage() {
  // super_admin can open every admin page too.
  const user = await requireUser(["admin", "super_admin"]);
  const t = await getT();
  const users = countUsersByRole();
  const month = currentMonth();

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-semibold">{t("dashboard.welcome", { name: user.full_name })}</h1>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard label={t("dashboard.students")} value={users.student ?? 0} />
        <StatCard tone="secondary" label={t("dashboard.teachers")} value={users.teacher ?? 0} />
        <StatCard tone="accent" label={t("dashboard.groups")} value={countGroups()} />
        <StatCard tone="danger" label={t("dashboard.debts", { month })} value={countDebts(month)} />
      </div>
      <p className="text-sm text-muted">{t("dashboard.soonAdmin")}</p>
    </div>
  );
}
