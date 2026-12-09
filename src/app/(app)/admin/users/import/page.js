import { requireUser } from "@/lib/auth";
import { getT } from "@/i18n";
import { STAFF_ROLES } from "@/lib/permissions";
import { MAX_IMPORT_ROWS } from "@/lib/user-import";
import { Card, PageHeader } from "@/components/ui";
import Icon from "@/components/icons";
import ImportForm from "./import-form";
import { importUsersAction } from "./actions";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("import.title") };
}

// Many students or teachers at once from an Excel / CSV file.
export default async function ImportUsersPage() {
  await requireUser(STAFF_ROLES);
  const t = await getT();
  const labels = {
    file: t("import.file"),
    submit: t("import.submit"),
    pending: t("import.pending"),
    fix: t("import.fix"),
    more: t("import.more"),
    passwordsOnce: t("import.passwordsOnce"),
    name: t("users.fullName"),
    username: t("users.username"),
    password: t("users.password"),
    group: t("payments.group"),
    roles: { student: t("roles.student"), teacher: t("roles.teacher"), admin: t("roles.admin") },
  };

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <PageHeader title={t("import.title")} back={{ href: "/admin/users", label: t("users.title") }} />
      <Card tone="secondary" title={t("import.howTitle")}>
        <ol className="list-decimal space-y-1 pl-5 text-sm">
          <li>
            {t("import.step1")}{" "}
            <a href="/admin/users/import/template" download className="inline-flex items-center gap-1 font-medium text-primary hover:underline">
              <Icon name="download" className="h-4 w-4" />
              {t("import.template")}
            </a>
          </li>
          <li>{t("import.step2")}</li>
          <li>{t("import.step3", { max: MAX_IMPORT_ROWS })}</li>
        </ol>
        <dl className="mt-3 grid gap-x-4 gap-y-1 text-sm sm:grid-cols-[auto_1fr]">
          {["full_name", "username", "password", "role", "group", "address", "parents", "other"].map((key) => (
            <div key={key} className="contents">
              <dt className="font-mono text-xs text-secondary">{{ other: "phone, birth_date", parents: "father_phone, mother_phone" }[key] ?? key}</dt>
              <dd className="text-muted">{t(`import.columns.${key}`)}</dd>
            </div>
          ))}
        </dl>
      </Card>
      <Card tone="primary">
        <ImportForm action={importUsersAction} labels={labels} />
      </Card>
    </div>
  );
}
