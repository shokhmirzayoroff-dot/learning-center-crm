import { notFound } from "next/navigation";
import { getT } from "@/i18n";
import { getHomework, requireTeacherGroup } from "@/lib/teacher";
import { toId } from "@/lib/format";
import ActionForm from "@/components/action-form";
import { Card } from "@/components/ui";
import HomeworkFields from "../homework-fields";
import { deleteHomework, updateHomework } from "../../actions";
import ConfirmButton from "@/components/confirm-button";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("teacher.homeworks.edit") };
}

export default async function EditHomeworkPage({ params }) {
  const { id, homeworkId } = await params;
  const { group } = await requireTeacherGroup(id);
  const t = await getT();
  const homework = getHomework(group.id, toId(homeworkId));
  if (!homework) notFound();

  const hidden = (
    <>
      <input type="hidden" name="group_id" value={group.id} />
      <input type="hidden" name="homework_id" value={homework.id} />
    </>
  );

  return (
    <div className="max-w-lg space-y-4">
      <Card title={t("teacher.homeworks.edit")} tone="primary">
        <ActionForm draft={`homework-${homework.id}`} action={updateHomework} submitLabel={t("common.save")} pendingLabel={t("common.saving")}>
          {hidden}
          <HomeworkFields t={t} homework={homework} />
        </ActionForm>
      </Card>
      <Card>
        <form action={deleteHomework} className="flex flex-wrap items-center justify-between gap-3">
          {hidden}
          <p className="text-sm text-muted">{t("teacher.homeworks.deleteHint")}</p>
          <ConfirmButton message={t("common.confirmAction")} className="rounded-lg border border-danger/40 px-4 py-2 text-sm font-medium text-danger hover:bg-danger-soft">
            {t("teacher.homeworks.delete")}
          </ConfirmButton>
        </form>
      </Card>
    </div>
  );
}
