import { getCurrentUser } from "@/lib/auth";
import { readNoteImage } from "@/lib/notes";
import { toId } from "@/lib/format";

// GET /note-image/12 -> a picture inside one of the signed-in user's notes (only theirs).
export async function GET(request, { params }) {
  const user = await getCurrentUser();
  if (!user) return new Response(null, { status: 401 });
  const image = readNoteImage(user.id, toId((await params).id));
  if (!image) return new Response(null, { status: 404 });
  return new Response(image.data, {
    headers: { "Content-Type": image.mime, "Cache-Control": "private, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff" },
  });
}
