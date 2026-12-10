import Link from "next/link";
import { getT } from "@/i18n";
import { listHomeworks, requireTeacherGroup } from "@/lib/teacher";
import ActionForm from "@/components/action-form";
import { Card } from "@/components/ui";
import HomeworkFields from "./homework-fields";
import DueBadge from "@/components/due-badge";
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
        <ActionForm draft={`homework-new-${group.id}`} action={createHomework} submitLabel={t("common.add")} pendingLabel={t("common.saving")} resetOnSuccess>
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
                    <span className="font-medium">
                      {h.title}
                      {h.file_name && <span className="ml-1.5 text-xs" title={h.file_name}>📎</span>}
                    </span>
                    <DueBadge t={t} due={h.due_date} />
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
