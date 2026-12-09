import { isSelfOrParent } from "@/lib/parents";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getT } from "@/i18n";
import { STAFF_ROLES } from "@/lib/permissions";
import { certificateData } from "@/lib/points";
import { getGroup } from "@/lib/groups";
import { today } from "@/lib/dates";
import { toId } from "@/lib/format";
import { BRAND } from "@/config/brand";
import PrintButton from "@/components/print-button";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("certificate.title") };
}

// Printable course certificate (landscape A4; print or "Save as PDF").
// Staff and the group's teacher can open it any time; the student (and parents) once graduated.
export default async function CertificatePage({ params }) {
  const user = await requireUser();
  const t = await getT();
  const { groupId, studentId } = await params;
  const c = certificateData(toId(groupId), toId(studentId));
  if (!c) notFound();
  const allowed =
    STAFF_ROLES.includes(user.role) ||
    (user.role === "teacher" && getGroup(c.group_id)?.teacher_id === user.id) ||
    (isSelfOrParent(user, c.student_id) && c.graduated);
  if (!allowed) notFound();

  const number = `${String(c.group_id).padStart(3, "0")}-${String(c.student_id).padStart(5, "0")}`;
  const from = c.joined ?? c.start_date;
  const to = c.graduated ?? today();
  const facts = [
    [t("certificate.period"), `${from ?? "—"} — ${to}`],
    [t("certificate.teacher"), c.teacher ?? "—"],
    [t("certificate.attendance"), c.attendance == null ? "—" : `${c.attendance}%`],
    [t("certificate.avgGrade"), c.avgGrade ?? "—"],
  ];

  return (
    <div className="theme-light min-h-full bg-bg px-4 py-8 text-fg print:bg-surface print:p-0">
      <style>{"@page { size: A4 landscape; margin: 12mm; }"}</style>
      <div className="mx-auto max-w-4xl">
        <div className="mb-4 flex justify-end print:hidden">
          <PrintButton label={t("receipt.print")} />
        </div>
        <article className="relative overflow-hidden rounded-3xl bg-surface p-3 shadow-sm ring-1 ring-line print:rounded-none print:shadow-none print:ring-0">
          <div className="rounded-2xl border-4 border-double border-primary/50 px-8 py-10 text-center sm:px-14">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary text-xl font-bold text-on-primary">{BRAND.mark}</div>
            <div className="mt-2 text-sm font-medium tracking-wide text-muted">{BRAND.fullName}</div>
            <h1 className="mt-6 text-4xl font-bold uppercase tracking-[0.2em] text-primary">{t("certificate.heading")}</h1>
            <p className="mt-6 text-muted">{t("certificate.given")}</p>
            <p className="mt-2 font-serif text-4xl font-semibold italic">{c.full_name}</p>
            <div className="mx-auto mt-2 h-px w-72 bg-line-strong" />
            <p className="mt-5 text-lg">
              {t(c.graduated ? "certificate.completed" : "certificate.studying", { course: c.group_name })}
            </p>
            <dl className="mx-auto mt-8 grid max-w-2xl grid-cols-2 gap-3 text-sm sm:grid-cols-4">
              {facts.map(([label, value]) => (
                <div key={label} className="rounded-xl bg-secondary-soft/60 px-3 py-2">
                  <dt className="text-xs text-muted">{label}</dt>
                  <dd className="font-semibold">{value}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-12 grid grid-cols-2 gap-10 text-left text-sm text-muted">
              <div className="border-t border-line-strong pt-1">{t("certificate.director")}</div>
              <div className="border-t border-line-strong pt-1 text-right">
                № {number} · {to}
              </div>
            </div>
          </div>
        </article>
      </div>
    </div>
  );
}
