import { getCurrentUser } from "@/lib/auth";
import { getT } from "@/i18n";
import { STAFF_ROLES } from "@/lib/permissions";
import { listGroups } from "@/lib/groups";
import { filteredSheet } from "@/lib/payments";
import { xlsxResponse } from "@/lib/xlsx";

// GET /admin/payments/export?month=…&group=…&status=…&method=…&q=…
// The payments list with the same filters as the page, as an Excel file.
export async function GET(request) {
  const user = await getCurrentUser();
  if (!user || !STAFF_ROLES.includes(user.role)) return new Response(null, { status: 403 });
  const t = await getT();
  const params = Object.fromEntries(request.nextUrl.searchParams);
  const { month, rows } = filteredSheet(params, listGroups());

  const sheet = {
    name: t("payments.title"),
    widths: [28, 16, 24, 10, 14, 12, 12, 12, 12, 12, 12, 30],
    rows: [
      [t("export.student"), t("export.phone"), t("payments.group"), t("payments.month"), t("payments.status"),
        t("payments.fee"), t("payments.paidPart"), t("refunds.title"), t("payments.remaining"), t("payments.paidAt"), t("payments.method"), t("payments.note")],
      ...rows.map((r) => [
        r.full_name, r.phone, r.group_name, month, t(`payments.${r.status}`),
        r.monthly_fee, r.paid_amount, r.refunded, r.owed, r.paid_at ?? "", r.method ? t(`payments.methods.${r.method}`) : "", r.note,
      ]),
    ],
  };
  return xlsxResponse([sheet], `payments-${month}.xlsx`);
}
