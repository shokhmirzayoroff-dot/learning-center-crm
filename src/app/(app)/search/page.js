import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { getT } from "@/i18n";
import { MIN_QUERY, search } from "@/lib/search";
import { STAFF_ROLES } from "@/lib/permissions";
import { PAYMENT_METHODS } from "@/lib/validation";
import { formatMoney } from "@/lib/format";
import Avatar from "@/components/avatar";
import Icon from "@/components/icons";
import SearchBox from "@/components/search-box";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("search.title") };
}

function Section({ title, count, children }) {
  return (
    <section className="space-y-2">
      <h2 className="flex items-center gap-2 px-1 text-xs font-semibold uppercase tracking-wider text-muted">
        {title}
        <span className="rounded-full bg-soft px-1.5 py-px text-[11px]">{count}</span>
      </h2>
      <ul className="divide-y divide-line overflow-hidden rounded-2xl bg-surface shadow-sm ring-1 ring-line">{children}</ul>
    </section>
  );
}

function Row({ href, left, title, subtitle, badge }) {
  return (
    <li>
      <Link href={href} className="flex items-center gap-3 px-4 py-3 transition hover:bg-soft">
        {left}
        <span className="min-w-0 flex-1">
          <span className="block truncate font-medium">{title}</span>
          {subtitle && <span className="block truncate text-sm text-muted">{subtitle}</span>}
        </span>
        {badge}
        <Icon name="chevronRight" className="h-5 w-5 shrink-0 text-muted" />
      </Link>
    </li>
  );
}

const Tile = ({ icon, tone }) => (
  <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${tone}`}>
    <Icon name={icon} className="h-5 w-5" />
  </span>
);

const Badge = ({ tone, children }) => (
  <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${tone}`}>{children}</span>
);
const PAID = { paid: "bg-success-soft text-success", partial: "bg-secondary-soft text-secondary", debt: "bg-danger-soft text-danger" };

// One search page for every role; results depend on what the role may open.
export default async function SearchPage({ searchParams }) {
  const user = await requireUser();
  const t = await getT();
  const q = String((await searchParams).q ?? "").slice(0, 80);
  const needle = q.trim().toLowerCase();
  // Day and payment-method names in the current language, so "Dushanba" or "Naqd" work too.
  const weekdays = needle.length >= MIN_QUERY ? [1, 2, 3, 4, 5, 6, 7].filter((d) => t(`weekdays.${d}`).toLowerCase().includes(needle)) : [];
  const methods = needle.length >= MIN_QUERY ? PAYMENT_METHODS.filter((m) => t(`payments.methods.${m}`).toLowerCase().includes(needle)) : [];
  const r = search(user, q, { weekdays, methods });
  const kind = STAFF_ROLES.includes(user.role) ? "staff" : user.role;
  const total = r ? Object.values(r).reduce((n, list) => n + list.length, 0) : 0;
  const home = kind === "staff" ? null : `/${kind}`;

  const userRow = (u, href, extra) => (
    <Row
      key={`${u.id}-${u.group_id ?? ""}`}
      href={href}
      left={<Avatar user={u} size="sm" />}
      title={u.full_name}
      subtitle={[extra ?? t(`roles.${u.role}`), `@${u.username}`, u.phone].filter(Boolean).join(" · ")}
      badge={u.is_active === 0 && <Badge tone="bg-soft text-muted">{t("search.inactive")}</Badge>}
    />
  );
  const paymentRow = (pm, i, href) => (
    <Row
      key={i}
      href={href}
      left={<Tile icon="wallet" tone="bg-success-soft text-success" />}
      title={[pm.full_name, pm.group_name].filter(Boolean).join(" · ")}
      subtitle={[pm.month, formatMoney(pm.amount), pm.method && t(`payments.methods.${pm.method}`), pm.paid_at].filter(Boolean).join(" · ")}
      badge={<Badge tone={PAID[pm.status]}>{t(`payments.${pm.status}`)}</Badge>}
    />
  );
  const gradeRow = (g, i, href) => (
    <Row
      key={i}
      href={href}
      left={<Tile icon="star" tone="bg-primary-soft text-primary" />}
      title={g.homework ?? t("teacher.grades.noHomework")}
      subtitle={[g.full_name, g.group_name, g.graded_at.slice(0, 10), g.comment].filter(Boolean).join(" · ")}
      badge={<Badge tone="bg-primary-soft text-primary">{g.score}</Badge>}
    />
  );
  const homeworkRow = (h, href) => (
    <Row
      key={h.id}
      href={href}
      left={<Tile icon="book" tone="bg-accent-soft text-accent" />}
      title={h.title}
      subtitle={[h.group_name, h.due_date && t("teacher.homeworks.due", { date: h.due_date })].filter(Boolean).join(" · ")}
    />
  );
  const groupHref = (g) => (kind === "staff" ? `/admin/groups/${g.id}` : kind === "teacher" ? `/teacher/groups/${g.id}` : home);

  // [key, list, render] in the order that matters most for each role.
  const sections = !r
    ? []
    : kind === "staff"
      ? [
          ["students", r.students, (u) => userRow(u, `/admin/users/${u.id}`, u.group_names ?? t("roles.student"))],
          ["parents", r.parents, (u) => userRow(u, `/admin/users/${u.id}`)],
          ["staff", r.staff, (u) => userRow(u, `/admin/users/${u.id}`)],
          ["groups", r.groups, null],
          ["payments", r.payments, (pm, i) => paymentRow(pm, i, `/admin/payments?month=${pm.month}&group=${pm.group_id}`)],
        ]
      : kind === "teacher"
        ? [
            ["students", r.students, (u) => userRow(u, `/teacher/groups/${u.group_id}`, u.group_name)],
            ["groups", r.groups, null],
            ["homeworks", r.homeworks, (h) => homeworkRow(h, `/teacher/groups/${h.group_id}/homeworks/${h.id}`)],
            ["grades", r.grades, (g, i) => gradeRow(g, i, `/teacher/groups/${g.group_id}/grades`)],
          ]
        : [
            ["groups", r.groups, null],
            ["lessons", r.lessons, (l, i) => (
              <Row
                key={i}
                href={"/student/schedule"}
                left={<Tile icon="calendar" tone="bg-secondary-soft text-secondary" />}
                title={`${t(`weekdays.${l.weekday}`)} · ${l.start_time}–${l.end_time}`}
                subtitle={l.group_name}
              />
            )],
            ["homeworks", r.homeworks, (h) => homeworkRow(h, "/student/homeworks")],
            ["grades", r.grades, (g, i) => gradeRow(g, i, "/student/grades")],
            ["payments", r.payments, (pm, i) => paymentRow(pm, i, "/student/payments")],
          ];

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <h1 className="text-xl font-semibold">{t("search.title")}</h1>
      <SearchBox
        key={q}
        initial={q}
        placeholder={t(`search.placeholder.${kind}`)}
        clearLabel={t("search.clear")}
        submitLabel={t("search.open")}
      />

      {!r ? (
        <p className="px-1 text-sm text-muted">{t("search.hint")}</p>
      ) : total === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-3xl bg-surface px-6 py-10 text-center ring-1 ring-line">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-primary-soft text-primary">
            <Icon name="search" className="h-7 w-7" />
          </span>
          <p className="text-sm text-muted">{t("search.noResults", { q })}</p>
        </div>
      ) : (
        <div className="space-y-5">
          {sections
            .filter(([, list]) => list?.length > 0)
            .map(([key, list, render]) => (
              <Section key={key} title={t(`search.${key}`)} count={list.length}>
                {list.map((item, i) =>
                  render ? (
                    render(item, i)
                  ) : (
                    <Row
                      key={item.id}
                      href={groupHref(item)}
                      left={<Tile icon="groups" tone="bg-secondary-soft text-secondary" />}
                      title={item.name}
                      subtitle={[item.teacher, item.student_count != null && t("dashboard.studentsCount", { count: item.student_count })]
                        .filter(Boolean)
                        .join(" · ")}
                    />
                  ),
                )}
              </Section>
            ))}
        </div>
      )}
    </div>
  );
}
