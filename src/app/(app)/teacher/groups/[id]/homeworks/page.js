import Link from "next/link";
import { getT } from "@/i18n";
import { listHomeworks, requireTeacherGroup } from "@/lib/teacher";
import ActionForm from "@/components/action-form";
import { Card } from "@/components/ui";
import HomeworkFields from "./homework-fields";
import { createHomework } from "../actions";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("teacher.tabs.homeworks") };
}

export default async function HomeworksPage({ params }) {
  const { group } = await requireTeacherGroup((await params).id);
  const t = await getT();
  const homeworks = listHomeworks(group.id);

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card title={t("teacher.homeworks.new")} tone="primary">
        <ActionForm action={createHomework} submitLabel={t("common.add")} pendingLabel={t("common.saving")} resetOnSuccess>
          <input type="hidden" name="group_id" value={group.id} />
          <HomeworkFields t={t} />
        </ActionForm>
      </Card>

      <Card title={`${t("teacher.tabs.homeworks")} (${homeworks.length})`}>
        {homeworks.length === 0 ? (
          <p className="text-sm text-muted">{t("teacher.homeworks.empty")}</p>
        ) : (
          <ul className="space-y-2">
            {homeworks.map((h) => (
              <li key={h.id}>
                <Link
                  href={`/teacher/groups/${group.id}/homeworks/${h.id}`}
                  className="block rounded-lg border-l-4 border-secondary bg-secondary-soft/50 px-3 py-2 hover:ring-1 hover:ring-secondary/40"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-medium">{h.title}</span>
                    <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs ${h.due_date ? "bg-accent-soft text-accent" : "text-muted"}`}>
                      {h.due_date ? t("teacher.homeworks.due", { date: h.due_date }) : t("teacher.homeworks.noDue")}
                    </span>
                  </div>
                  {h.description && <p className="mt-1 line-clamp-2 whitespace-pre-line text-sm text-muted">{h.description}</p>}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
