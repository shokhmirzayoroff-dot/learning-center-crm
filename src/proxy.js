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

  // Server Action calls (forms) are left to requireUser() inside the action: its
  // redirect to /login is understood by the page, a redirect from here is not
  // (the form would fail with "unexpected response" when the session has ended).
  if (isProtected && !request.cookies.has("session") && !request.headers.has("next-action")) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
