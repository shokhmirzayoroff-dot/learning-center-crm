import { isSelfOrParent } from "@/lib/parents";
import { getCurrentUser } from "@/lib/auth";
import { getClaim, readReceiptFile } from "@/lib/claims";
import { STAFF_ROLES } from "@/lib/permissions";
import { toId } from "@/lib/format";

// GET /receipt/12 -> the picture sent with online payment 12.
// Only staff and the student and their parents.
export async function GET(request, { params }) {
  const user = await getCurrentUser();
  if (!user) return new Response(null, { status: 401 });
  const claim = getClaim(toId((await params).id));
  if (!claim || (!STAFF_ROLES.includes(user.role) && !isSelfOrParent(user, claim.student_id))) return new Response(null, { status: 404 });
  const file = readReceiptFile(claim.receipt);
  if (!file) return new Response(null, { status: 404 });
  return new Response(file.data, {
    headers: { "Content-Type": file.mime, "Cache-Control": "private, max-age=86400", "X-Content-Type-Options": "nosniff" },
  });
}
