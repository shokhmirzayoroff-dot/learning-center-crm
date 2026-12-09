import { getCurrentUser } from "@/lib/auth";
import { getT } from "@/i18n";
import { pickMonth } from "@/lib/dates";
import { monthlyReport } from "@/lib/reports";
import { xlsxResponse } from "@/lib/xlsx";

// GET /super-admin/reports/export?month=YYYY-MM
// The monthly report as an Excel file: summary, income, debtors, joined/left.
export async function GET(request) {
  const user = await getCurrentUser();
  if (user?.role !== "super_admin") return new Response(null, { status: 403 });
  const t = await getT();
  const month = pickMonth(request.nextUrl.searchParams.get("month"));
  const r = monthlyReport(month);
  const method = (m) => t(`payments.methods.${m ?? "none"}`);

  const summary = {
    name: t("export.summary"),
    widths: [32, 18],
    rows: [
      [t("reports.titleMonth", { month }), ""],
      [t("reports.joined"), r.movement.joined.students],
      [t("reports.left"), r.movement.left.students],
      [t("reports.graduated"), r.movement.graduated.students],
      [t("reports.collected"), r.collected],
      [t("refunds.total"), r.refunded],
      [t("reports.totalDebt"), r.totalDebt],
      ...Object.entries(r.byMethod).map(([m, amount]) => [`${t("payments.method")}: ${method(m)}`, amount]),
    ],
  };
  const income = {
    name: t("export.income"),
    widths: [28, 24, 12, 12, 14, 14, 30],
    rows: [
      [t("export.student"), t("payments.group"), t("payments.paidAt"), t("payments.amount"), t("payments.method"), t("payments.status"), t("payments.note")],
      ...r.paid.map((p) => [p.full_name, p.group_name, p.paid_at, p.amount, method(p.method), t(`payments.${p.status}`), p.note]),
    ],
  };
  const debtors = {
    name: t("home.debtors"),
    widths: [28, 16, 36, 14],
    rows: [
      [t("export.student"), t("export.phone"), t("payments.group"), t("payments.amount")],
      ...r.debtors.map((d) => [d.full_name, d.phone, d.groups.join(", "), d.amount]),
    ],
  };
  const movement = {
    name: t("export.movement"),
    widths: [28, 24, 12, 14],
    rows: [
      [t("export.student"), t("payments.group"), t("export.date"), t("payments.status")],
      ...["joined", "left", "graduated"].flatMap((kind) =>
        r.movement[kind].list.map((e) => [e.full_name, e.group_name, e.event_date, t(`reports.${kind}`)]),
      ),
    ],
  };
  const refunds = {
    name: t("refunds.title"),
    widths: [28, 24, 12, 14, 36],
    rows: [
      [t("export.student"), t("payments.group"), t("export.date"), t("payments.amount"), t("refunds.reason")],
      ...r.refunds.map((f) => [f.full_name, f.group_name, f.refunded_on, f.amount, f.reason]),
    ],
  };
  return xlsxResponse([summary, income, debtors, movement, refunds], `report-${month}.xlsx`);
}
