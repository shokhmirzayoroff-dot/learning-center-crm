import Link from "next/link";
import Icon from "@/components/icons";
import { IconBubble } from "@/components/home";

// "Today's tasks" for admins: things waiting for staff, each with a count and a
// link to the list where it is done. Rows with nothing to do are hidden.
// tasks: [{ key, count, href, icon, tone, label }].
export default function TodayTasks({ title, doneLabel, tasks }) {
  const open = tasks.filter((task) => task.count > 0);
  return (
    <section className="fade-up space-y-2" aria-label={title}>
      <h2 className="text-lg font-semibold">{title}</h2>
      {open.length === 0 ? (
        <p className="flex items-center gap-2 rounded-2xl bg-success-soft px-4 py-3 text-sm text-success">
          <Icon name="checkCircle" className="h-5 w-5" />
          {doneLabel}
        </p>
      ) : (
        <ul className="divide-y divide-line overflow-hidden rounded-2xl bg-surface shadow-sm ring-1 ring-line">
          {open.map((task) => (
            <li key={task.key}>
              <Link href={task.href} className="flex items-center gap-3 px-4 py-3 hover:bg-soft">
                <IconBubble icon={task.icon} tone={task.tone} />
                <span className="min-w-0 flex-1 text-sm font-medium">{task.label}</span>
                <span className="rounded-full bg-soft px-2.5 py-0.5 text-sm font-semibold tabular-nums">{task.count}</span>
                <Icon name="chevronRight" className="h-4 w-4 shrink-0 text-muted" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
