import { Field, inputClass } from "@/components/ui";
import { PROMO_ARTS, PROMO_KINDS, PROMO_THEMES } from "@/lib/promos";

const SWATCH = { indigo: "promo-indigo", teal: "promo-teal", amber: "promo-amber", rose: "promo-rose", violet: "promo-violet" };

// Form fields of a home banner (new and edit).
export default function PromoFields({ t, promo, groups }) {
  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label={t("promos.kind")} hint={t("promos.kindHint")} htmlFor="kind">
          <select id="kind" name="kind" defaultValue={promo?.kind ?? "ad"} className={inputClass}>
            {PROMO_KINDS.map((k) => <option key={k} value={k}>{t(`promos.kinds.${k}`)}</option>)}
          </select>
        </Field>
        <Field label={t("promos.group")} hint={t("promos.groupHint")} htmlFor="group_id">
          <select id="group_id" name="group_id" defaultValue={promo?.group_id ?? ""} className={inputClass}>
            <option value="">—</option>
            {groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
          </select>
        </Field>
      </div>
      <Field label={t("promos.titleField")} htmlFor="title">
        <input id="title" name="title" required maxLength={80} defaultValue={promo?.title ?? ""} placeholder={t("promos.titlePlaceholder")} className={inputClass} />
      </Field>
      <Field label={`${t("promos.subtitle")} (${t("common.optional")})`} htmlFor="subtitle">
        <input id="subtitle" name="subtitle" maxLength={160} defaultValue={promo?.subtitle ?? ""} placeholder={t("promos.subtitlePlaceholder")} className={inputClass} />
      </Field>
      <fieldset>
        <legend className="mb-1 text-sm font-medium">{t("promos.theme")}</legend>
        <div className="flex flex-wrap gap-2">
          {PROMO_THEMES.map((theme) => (
            <label key={theme} className="cursor-pointer">
              <input type="radio" name="theme" value={theme} defaultChecked={(promo?.theme ?? "indigo") === theme} className="peer sr-only" />
              <span className={`${SWATCH[theme]} block h-9 w-14 rounded-xl ring-2 ring-transparent ring-offset-2 ring-offset-surface peer-checked:ring-primary peer-focus-visible:ring-primary`} title={t(`promos.themes.${theme}`)} />
              <span className="sr-only">{t(`promos.themes.${theme}`)}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label={t("promos.art")} hint={t("promos.artHint")} htmlFor="art">
          <select id="art" name="art" defaultValue={promo?.art ?? "spark"} className={inputClass}>
            {PROMO_ARTS.map((a) => <option key={a} value={a}>{t(`promos.arts.${a}`)}</option>)}
          </select>
        </Field>
        <Field label={`${t("promos.image")} (${t("common.optional")})`} hint={t("promos.imageHint")} htmlFor="image">
          <input id="image" name="image" type="file" accept="image/jpeg,image/png,image/webp" className="block w-full text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-primary-soft file:px-3 file:py-2 file:font-medium file:text-primary" />
        </Field>
      </div>
      {promo?.image_path && (
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="remove_image" value="1" className="h-4 w-4" /> {t("promos.removeImage")}
        </label>
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label={`${t("promos.link")} (${t("common.optional")})`} hint={t("promos.linkHint")} htmlFor="link_url">
          <input id="link_url" name="link_url" maxLength={300} defaultValue={promo?.link_url ?? ""} placeholder="/student/rewards" className={inputClass} />
        </Field>
        <Field label={`${t("promos.linkLabel")} (${t("common.optional")})`} htmlFor="link_label">
          <input id="link_label" name="link_label" maxLength={30} defaultValue={promo?.link_label ?? ""} placeholder={t("promos.more")} className={inputClass} />
        </Field>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <Field label={t("promos.startsOn")} htmlFor="starts_on">
          <input id="starts_on" name="starts_on" type="date" defaultValue={promo?.starts_on ?? ""} className={inputClass} />
        </Field>
        <Field label={t("promos.endsOn")} htmlFor="ends_on">
          <input id="ends_on" name="ends_on" type="date" defaultValue={promo?.ends_on ?? ""} className={inputClass} />
        </Field>
        <Field label={t("promos.sort")} hint={t("promos.sortHint")} htmlFor="sort">
          <input id="sort" name="sort" type="number" min="0" max="999" defaultValue={promo?.sort ?? 0} className={inputClass} />
        </Field>
      </div>
      <label className="flex items-center gap-2 text-sm font-medium">
        <input type="checkbox" name="is_active" value="1" defaultChecked={promo ? !!promo.is_active : true} className="h-4 w-4" /> {t("promos.active")}
      </label>
    </div>
  );
}
