import { NextResponse, type NextRequest } from "next/server";

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname === "/sold-out") {
    return NextResponse.next();
  }

  const url = request.nextUrl.clone();
  url.pathname = "/sold-out";
  return NextResponse.rewrite(url);
}

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|rayan|sold-out|brand|products|.*\\..*).*)",
  ],
};
