import ActionForm from "@/components/action-form";
import Avatar from "@/components/avatar";
import { inputClass, removeButton, smallButton } from "@/components/ui";

// Photo with upload and remove. `hidden` adds fields such as the user id for admin pages.
export default function PhotoForm({ t, user, upload, remove, hidden = null }) {
  return (
    <div className="flex flex-col items-center gap-3 sm:flex-row sm:items-start">
      <Avatar user={user} size="lg" />
      <div className="w-full flex-1 space-y-2">
        <ActionForm action={upload} submitLabel={t("profile.uploadPhoto")} pendingLabel={t("common.saving")} className="space-y-2" buttonClassName={smallButton} resetOnSuccess>
          {hidden}
          <input
            type="file"
            name="photo"
            accept="image/jpeg,image/png,image/webp"
            required
            aria-label={t("profile.photo")}
            className={`${inputClass} text-sm file:mr-3 file:rounded-md file:border-0 file:bg-primary-soft file:px-3 file:py-1 file:text-primary`}
          />
          <p className="text-xs text-muted">{t("profile.photoHint")}</p>
        </ActionForm>
        {user.photo_path && (
          <form action={remove}>
            {hidden}
            <button type="submit" className={removeButton}>{t("profile.removePhoto")}</button>
          </form>
        )}
      </div>
    </div>
  );
}
