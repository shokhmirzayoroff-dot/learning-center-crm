import { getCurrentUser } from "@/lib/auth";
import { readPhoto } from "@/lib/photos";
import { toId } from "@/lib/format";

// GET /avatar/12 -> the user's profile photo. Only for signed-in users.
export async function GET(request, { params }) {
  if (!(await getCurrentUser())) return new Response(null, { status: 401 });

  const photo = readPhoto(toId((await params).id));
  if (!photo) return new Response(null, { status: 404 });

  return new Response(photo.data, {
    headers: {
      "Content-Type": photo.mime,
      // The URL changes with every new photo (?v=...), so it can be cached.
      "Cache-Control": "private, max-age=86400",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
