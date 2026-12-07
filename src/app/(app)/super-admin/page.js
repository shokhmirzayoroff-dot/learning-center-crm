import { requireUser } from "@/lib/auth";
import { getT } from "@/i18n";
import { pickMonth } from "@/lib/dates";
import { countUsersByRole } from "@/lib/dashboard";
import PaymentSummary from "@/components/payment-summary";
import StatCard from "@/components/stat-card";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("roles.super_admin") };
}

export default async function SuperAdminPage({ searchParams }) {
  const user = await requireUser(["super_admin"]);
  const t = await getT();
  const { month } = await searchParams;
  const users = countUsersByRole();

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-semibold">{t("dashboard.welcome", { name: user.full_name })}</h1>
      <PaymentSummary
        month={pickMonth(month)}
        extraStats={
          <>
            <StatCard tone="secondary" label={t("dashboard.admins")} value={users.admin ?? 0} />
            <StatCard tone="accent" label={t("dashboard.teachers")} value={users.teacher ?? 0} />
          </>
        }
      />
      <p className="text-sm text-muted">{t("dashboard.soonSuperAdmin")}</p>
    </div>
  );
}
