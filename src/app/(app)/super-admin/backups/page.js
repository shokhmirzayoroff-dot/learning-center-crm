import { requireUser } from "@/lib/auth";
import { getT } from "@/i18n";
import { KEEP_BACKUPS, backupDir, listBackups } from "@/lib/backup";
import { cloudConfig, cloudStatus } from "@/lib/cloud-backup";
import { localDateTime } from "@/lib/dates";
import { Card, PageHeader } from "@/components/ui";
import ActionForm from "@/components/action-form";
import Icon from "@/components/icons";
import { createBackupAction } from "./actions";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("backups.title") };
}

function formatSize(bytes) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

// Database backups: made automatically once a day; super admin can download them.
export default async function BackupsPage() {
  await requireUser(["super_admin"]);
  const t = await getT();
  const backups = listBackups();
  const cloud = cloudConfig();
  const last = cloud ? cloudStatus(backupDir()) : null;

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <PageHeader title={t("backups.title")} />

      <Card tone="secondary" title={t("backups.howTitle")}>
        <ul className="list-disc space-y-1 pl-5 text-sm">
          <li>{t("backups.howDaily", { keep: KEEP_BACKUPS })}</li>
          <li>{t("backups.howWhere")}</li>
          <li>{t("backups.howRestore")}</li>
          <li>{t("backups.howPhotos")}</li>
        </ul>
        <ActionForm
          action={createBackupAction}
          submitLabel={t("backups.createNow")}
          pendingLabel={t("backups.creating")}
          className="mt-4 space-y-3"
        />
      </Card>

      <Card tone="accent" title={t("backups.cloudTitle")}>
        {!cloud ? (
          <p className="text-sm text-muted">{t("backups.cloudOff")}</p>
        ) : (
          <div className="space-y-1 text-sm">
            <p>{t("backups.cloudOn", { bucket: cloud.bucket })}</p>
            {!last ? (
              <p className="text-muted">{t("backups.cloudNone")}</p>
            ) : last.ok ? (
              <p className="text-success">{t("backups.cloudOk", { name: last.name, at: localDateTime(last.at.replace("T", " ").slice(0, 19)) })}</p>
            ) : (
              <p role="alert" className="text-danger">{t("backups.cloudFailed", { name: last.name, error: last.error })}</p>
            )}
          </div>
        )}
      </Card>

      <Card tone="primary" title={t("backups.list", { count: backups.length })}>
        {backups.length === 0 ? (
          <p className="text-sm text-muted">{t("backups.empty")}</p>
        ) : (
          <ul className="divide-y divide-line">
            {backups.map((b, i) => (
              <li key={b.name} className="flex items-center justify-between gap-3 py-2">
                <div className="min-w-0">
                  <div className="truncate font-medium">
                    {b.date}
                    {i === 0 && (
                      <span className="ml-2 rounded-full bg-success-soft px-2 py-0.5 text-xs font-semibold text-success">{t("backups.latest")}</span>
                    )}
                  </div>
                  <div className="truncate text-sm text-muted">{b.name} · {formatSize(b.size)}</div>
                </div>
                <a
                  href={`/super-admin/backups/${b.name}`}
                  download
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-primary/40 bg-primary-soft px-3 py-2 text-sm font-medium text-primary hover:opacity-90"
                >
                  <Icon name="download" className="h-4 w-4" />
                  {t("backups.download")}
                </a>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
