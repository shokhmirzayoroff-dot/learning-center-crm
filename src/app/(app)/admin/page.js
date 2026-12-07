import { requireUser } from "@/lib/auth";
import { getT } from "@/i18n";
import { pickMonth } from "@/lib/dates";
import PaymentSummary from "@/components/payment-summary";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("roles.admin") };
}

export default async function AdminPage({ searchParams }) {
  // super_admin can open every admin page too.
  const user = await requireUser(["admin", "super_admin"]);
  const t = await getT();
  const { month } = await searchParams;

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-semibold">{t("dashboard.welcome", { name: user.full_name })}</h1>
      <PaymentSummary month={pickMonth(month)} />
      <p className="text-sm text-muted">{t("dashboard.soonAdmin")}</p>
    </div>
  );
}
