import { getT } from "@/i18n";
import { requireStudentView } from "@/lib/student-view";
import Avatar from "@/components/avatar";
import { chooseChildAction } from "./child-actions";

// For parents: a row of their children on top of every /student page; the
// chosen one is highlighted and its data is shown below. Students see nothing extra.
export default async function StudentLayout({ children }) {
  const { isParent, student, children: kids } = await requireStudentView({ allowEmpty: true });
  if (!isParent || kids.length === 0) return children;
  const t = await getT();
  return (
    <div className="space-y-5">
      <nav aria-label={t("parents.children")} className="-mx-4 flex snap-x gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
        {kids.map((kid) => {
          const active = kid.id === student.id;
          return (
            <form key={kid.id} action={chooseChildAction} className="min-w-0 max-w-[85%] shrink-0 snap-start">
              <input type="hidden" name="child_id" value={kid.id} />
              <button
                type="submit"
                aria-current={active ? "true" : undefined}
                className={`flex max-w-full items-center gap-2 rounded-full py-1 pr-4 pl-1 text-sm font-medium ring-1 transition ${
                  active ? "bg-primary text-on-primary ring-primary" : "bg-surface text-fg ring-line hover:bg-soft"
                }`}
              >
                <Avatar user={kid} size="sm" />
                {/* A very long name is cut with "…" instead of running off the screen. */}
                <span className="truncate">{kid.full_name}</span>
              </button>
            </form>
          );
        })}
      </nav>
      {children}
    </div>
  );
}
