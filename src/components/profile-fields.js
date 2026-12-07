import { Field, inputClass } from "@/components/ui";

// Contact and personal inputs shared by the admin user form and the profile page.
// showParents: "yes" for students, "maybe" on the create form (role not chosen yet).
export default function ProfileFields({ t, user, showParents }) {
  const optional = ` (${t("common.optional")})`;
  const phoneInput = (name, value) => (
    <input id={name} name={name} type="tel" defaultValue={value ?? ""} placeholder="+998 90 123 45 67" className={inputClass} />
  );

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t("users.phone") + optional} htmlFor="phone">
          {phoneInput("phone", user?.phone)}
        </Field>
        <Field label={t("profile.birthDate") + optional} htmlFor="birth_date">
          <input id="birth_date" name="birth_date" type="date" defaultValue={user?.birth_date ?? ""} className={inputClass} />
        </Field>
      </div>
      <Field label={t("profile.address") + optional} htmlFor="address">
        <input id="address" name="address" defaultValue={user?.address ?? ""} maxLength={200} className={inputClass} />
      </Field>
      {showParents && (
        <fieldset className="rounded-lg border border-dashed border-secondary/40 p-3">
          <legend className="px-1 text-sm font-medium text-secondary">
            {t("profile.parents")}
            {showParents === "maybe" && ` (${t("roles.student")})`}
          </legend>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t("profile.fatherPhone") + optional} htmlFor="father_phone">
              {phoneInput("father_phone", user?.father_phone)}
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
