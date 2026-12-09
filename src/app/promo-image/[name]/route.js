import { readImageFile } from "@/lib/promos";

// GET /promo-image/<file> -> a banner or event picture. Public: the same
// pictures are shown on the center's public site.
export async function GET(request, { params }) {
  const image = readImageFile((await params).name);
  if (!image) return new Response(null, { status: 404 });
  return new Response(image.data, {
    headers: {
      "Content-Type": image.mime,
      // Every new picture gets a new random file name, so it can be cached for long.
      "Cache-Control": "public, max-age=2592000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
