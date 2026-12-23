import { NextResponse } from "next/server";
import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";

// Everything is private unless it is listed here. Entries without a wildcard match that one
// path only, so a new public page or metadata file has to be added by name.
const isPublicRoute = createRouteMatcher([
  // Marketing pages
  "/",
  "/reconciliation",
  "/invoice-matching",
  "/variance-analysis",
  // Files crawlers and link previews request without a session
  "/robots.txt",
  "/sitemap.xml",
  "/manifest.webmanifest",
  "/opengraph-image",
  // Clerk sign-in and sign-up, including their nested steps
  "/login(.*)",
  "/sign-up(.*)",
]);

// API routes also have their own JSON auth guards, and signed-in pages check the session again.
export default clerkMiddleware(async (auth, request) => {
  if (isPublicRoute(request)) return;
  const { userId } = await auth();
  if (userId) return;
  if (request.nextUrl.pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "Session expired. Sign in again." }, { status: 401 });
  }
  return NextResponse.redirect(new URL("/login", request.url));
});

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - image asset extensions
     */
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
