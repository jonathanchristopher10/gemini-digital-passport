import { NextResponse, type NextRequest } from "next/server";

import { STAFF_COOKIE, verifyStaffToken } from "@/lib/staff.ts";

/** Guards /staff/*. Guest pages are protected by token entropy instead. */
export async function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  if (pathname === "/staff/login") return NextResponse.next();

  const session = await verifyStaffToken(req.cookies.get(STAFF_COOKIE)?.value);
  if (!session) {
    // Keep where they were going (e.g. a scanned guest QR) for after sign-in.
    const url = new URL("/staff/login", req.url);
    url.searchParams.set("next", pathname + search);
    return NextResponse.redirect(url);
  }
  if (pathname.startsWith("/staff/dashboard") && session.role !== "admin") {
    return NextResponse.redirect(new URL("/staff", req.url));
  }
  return NextResponse.next();
}

export const config = { matcher: ["/staff/:path*"] };
