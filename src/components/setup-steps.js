import Link from "next/link";
import Icon from "@/components/icons";

// "Set up your center" card for an empty center: three steps with links.
// Done steps get a tick; the first open step is highlighted. Hidden when all are done.
export default function SetupSteps({ steps, t }) {
  const items = [
    { key: "teacher", href: "/admin/users/new?role=teacher", icon: "userPlus", title: t("home.setupTeacher"), hint: t("home.setupTeacherHint") },
    { key: "group", href: "/admin/groups/new", icon: "groups", title: t("home.setupGroup"), hint: t("home.setupGroupHint") },
    { key: "students", href: "/admin/groups", icon: "users", title: t("home.setupStudents"), hint: t("home.setupStudentsHint") },
  ];
  const done = items.filter((i) => steps[i.key]).length;
  if (done === items.length) return null;
  const next = items.find((i) => !steps[i.key]).key;

  return (
    <section className="fade-up rounded-3xl bg-accent-soft/70 p-4 ring-1 ring-accent/25 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">{t("home.setupTitle")}</h2>
          <p className="mt-0.5 text-sm text-muted">{t("home.setupHint")}</p>
        </div>
        <span className="shrink-0 rounded-full bg-surface px-2.5 py-1 text-xs font-semibold text-accent ring-1 ring-accent/25">
          {t("home.setupDone", { done })}
        </span>
      </div>
      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-surface">
        <div className="h-full rounded-full bg-accent transition-all" style={{ width: `${(done / items.length) * 100}%` }} />
      </div>
      <ol className="mt-4 grid gap-2 sm:grid-cols-3">
        {items.map((item, index) => {
          const isDone = steps[item.key];
          const isNext = item.key === next;
          return (
            <li key={item.key}>
              <Link
                href={item.href}
                className={`flex h-full items-start gap-3 rounded-2xl bg-surface p-3 ring-1 transition active:scale-[0.99] ${
                  isNext ? "ring-2 ring-accent" : "ring-line hover:ring-primary"
                }`}
              >
                <span
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-sm font-bold ${
                    isDone ? "bg-success-soft text-success" : isNext ? "bg-accent text-on-primary" : "bg-soft text-muted"
                  }`}
                >
                  {isDone ? <Icon name="check" className="h-5 w-5" strokeWidth={2.6} /> : index + 1}
                </span>
                <span className="min-w-0">
                  <span className={`block font-medium ${isDone ? "text-muted line-through" : ""}`}>{item.title}</span>
                  <span className="mt-0.5 block text-xs text-muted">{item.hint}</span>
                  {isNext && (
                    <span className="mt-1.5 inline-flex items-center gap-0.5 text-sm font-semibold text-accent">
                      {t("home.setupStart")} <Icon name={item.icon} className="h-4 w-4" />
                    </span>
                  )}
                </span>
              </Link>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
