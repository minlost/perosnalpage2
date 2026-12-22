import { NextResponse, type NextRequest } from "next/server";
import { isInfoAuthorized } from "@/lib/infoAuth";

/** Password gate for /info. The rest of the site stays public. */
export function proxy(request: NextRequest) {
  if (isInfoAuthorized(request.headers.get("authorization"))) {
    return NextResponse.next();
  }
  return new NextResponse("Přístup jen s heslem.", {
    status: 401,
    headers: {
      "WWW-Authenticate": 'Basic realm="info", charset="UTF-8"',
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}

export const config = {
  matcher: ["/info", "/info/:path*"],
};
