import { requireUser } from "@/lib/auth";
import { getT } from "@/i18n";
import { getUser } from "@/lib/users";
import PhotoForm from "@/components/photo-form";
import { SubPageHeader } from "@/components/menu";
import { Card } from "@/components/ui";
import { removeMyPhoto, uploadMyPhoto } from "../actions";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("profile.photo") };
}

export default async function PhotoPage() {
  const session = await requireUser();
  const t = await getT();
  const user = getUser(session.id);

  return (
    <div className="mx-auto max-w-xl">
      <SubPageHeader title={t("profile.photo")} backHref="/profile" backLabel={t("settings.back")} />
      <Card tone="secondary">
        <PhotoForm t={t} user={user} upload={uploadMyPhoto} remove={removeMyPhoto} />
      </Card>
    </div>
  );
}
