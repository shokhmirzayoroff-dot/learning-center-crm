import { Field, inputClass } from "@/components/ui";

// Shared inputs for the create and edit user forms.
export default function UserFields({ t, user, roles }) {
  const isNew = !user;
  return (
    <>
      <Field label={t("users.fullName")} htmlFor="full_name">
        <input id="full_name" name="full_name" defaultValue={user?.full_name} required maxLength={100} className={inputClass} />
      </Field>
      <Field label={`${t("users.phone")} (${t("common.optional")})`} htmlFor="phone">
        <input id="phone" name="phone" type="tel" defaultValue={user?.phone ?? ""} placeholder="+998 90 123 45 67" className={inputClass} />
      </Field>
      <Field label={t("users.username")} htmlFor="username">
        <input id="username" name="username" defaultValue={user?.username} required autoCapitalize="none" autoComplete="off" className={inputClass} />
      </Field>
      <Field
        label={isNew ? t("users.password") : t("users.newPassword")}
        hint={isNew ? t("users.passwordHint") : t("users.passwordKeepHint")}
        htmlFor="password"
      >
        <input id="password" name="password" type="password" required={isNew} minLength={8} autoComplete="new-password" className={inputClass} />
      </Field>
      {isNew ? (
        <Field label={t("users.role")} htmlFor="role">
          <select id="role" name="role" defaultValue={roles.includes("student") ? "student" : roles[0]} className={inputClass}>
            {roles.map((r) => (
              <option key={r} value={r}>{t(`roles.${r}`)}</option>
            ))}
          </select>
        </Field>
      ) : (
        <Field label={t("users.role")} hint={t("users.roleFixed")}>
          <div className="py-2">{t(`roles.${user.role}`)}</div>
        </Field>
      )}
    </>
  );
}
