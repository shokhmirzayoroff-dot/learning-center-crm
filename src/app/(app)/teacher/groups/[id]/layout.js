import { getT } from "@/i18n";
import { requireTeacherGroup } from "@/lib/teacher";
import NavLinks from "@/components/nav-links";
import { PageHeader } from "@/components/ui";

// Group header + tabs for all teacher pages of one group.
export default async function TeacherGroupLayout({ children, params }) {
  const { group } = await requireTeacherGroup((await params).id);
  const t = await getT();
  const base = `/teacher/groups/${group.id}`;

  return (
    <div>
      <PageHeader title={group.name} back={{ href: "/teacher", label: t("dashboard.myGroups") }} />
      <NavLinks
        className="mb-4 flex gap-1 overflow-x-auto rounded-xl bg-surface p-1 text-sm shadow-sm ring-1 ring-line"
        links={[
          { href: base, label: t("teacher.tabs.students"), exact: true },
          { href: `${base}/attendance`, label: t("teacher.tabs.attendance") },
          { href: `${base}/homeworks`, label: t("teacher.tabs.homeworks") },
          { href: `${base}/grades`, label: t("teacher.tabs.grades") },
          { href: `${base}/rating`, label: t("rating.title") },
        ]}
      />
      {children}
    </div>
  );
}
