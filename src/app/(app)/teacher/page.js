import { requireUser } from "@/lib/auth";
import { getT } from "@/i18n";
import { teacherGroups } from "@/lib/dashboard";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("roles.teacher") };
}

export default async function TeacherPage() {
  const user = await requireUser(["teacher"]);
  const t = await getT();
  const groups = teacherGroups(user.id);

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-semibold">{t("dashboard.welcome", { name: user.full_name })}</h1>
      <section>
        <h2 className="mb-2 font-medium">{t("dashboard.myGroups")}</h2>
        {groups.length === 0 ? (
          <p className="text-sm text-muted">{t("dashboard.noTeacherGroups")}</p>
        ) : (
          <ul className="divide-y divide-line overflow-hidden rounded-xl bg-surface shadow-sm ring-1 ring-line">
            {groups.map((g) => (
              <li key={g.id} className="flex justify-between border-l-4 border-secondary px-4 py-3">
                <span>{g.name}</span>
                <span className="rounded-full bg-accent-soft px-2 py-0.5 text-sm text-accent">
                  {t("dashboard.studentsCount", { count: g.students })}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
