import { Field, inputClass } from "@/components/ui";

// Contact and personal inputs shared by the admin user form and the profile page.
// showParents: "yes" for students, "maybe" on the create form (role not chosen yet).
// role: the user's role, or null on the create form (then the hints say who must fill what).
export default function ProfileFields({ t, user, showParents, role }) {
  const optional = ` (${t("common.optional")})`;
  const addressRequired = role === "student" || role === "teacher";
  const phoneInput = (name, value, required = false) => (
    <input id={name} name={name} type="tel" required={required} defaultValue={value ?? ""} placeholder="+998 90 123 45 67" className={inputClass} />
  );

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={role === "parent" ? t("users.phone") : t("users.phone") + optional} hint={role === "parent" ? t("parents.phoneHint") : null} htmlFor="phone">
          {phoneInput("phone", user?.phone, role === "parent")}
        </Field>
        <Field label={t("profile.birthDate") + optional} htmlFor="birth_date">
          <input id="birth_date" name="birth_date" type="date" defaultValue={user?.birth_date ?? ""} className={inputClass} />
        </Field>
      </div>
      <Field
        label={role === "admin" || role === "super_admin" ? t("profile.address") + optional : t("profile.address")}
        hint={role ? null : t("profile.addressHint")}
        htmlFor="address"
      >
        <input id="address" name="address" defaultValue={user?.address ?? ""} required={addressRequired} maxLength={200} className={inputClass} />
      </Field>
      {showParents && (
        <fieldset className="rounded-lg border border-dashed border-secondary/40 p-3">
          <legend className="px-1 text-sm font-medium text-secondary">
            {t("profile.parents")}
            {showParents === "maybe" && ` (${t("roles.student")})`}
          </legend>
          <p className="mb-2 text-xs text-muted">{t("profile.parentHint")}</p>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t("profile.fatherPhone")} htmlFor="father_phone">
              {phoneInput("father_phone", user?.father_phone, role === "student")}
            </Field>
            <Field label={t("profile.motherPhone") + optional} htmlFor="mother_phone">
              {phoneInput("mother_phone", user?.mother_phone)}
            </Field>
          </div>
        </fieldset>
      )}
    </>
  );
}
