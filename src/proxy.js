import { NextResponse } from "next/server";

// Fast first check: no session cookie -> go to /login.
// The real check (valid session, active user, role) happens in each page
// with requireUser(), because a cookie can be expired or fake.
const PROTECTED = ["/super-admin", "/admin", "/teacher", "/student", "/dashboard", "/profile", "/avatar", "/notifications", "/search", "/notes", "/note-image"];

export function proxy(request) {
  const { pathname } = request.nextUrl;
  const isProtected = PROTECTED.some(
    (p) => pathname === p || pathname.startsWith(`${p}/`),
  );

  if (isProtected && !request.cookies.has("session")) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
