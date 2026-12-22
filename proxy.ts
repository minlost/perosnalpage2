import { NextResponse, type NextRequest } from "next/server";
import { isPasswordValid } from "@/lib/basicAuth";

/** Password gate for /info and /brain. The rest of the site stays public. */
export function proxy(request: NextRequest) {
  const isBrain = /^\/brain(\/|$)/i.test(request.nextUrl.pathname);
  const realm = isBrain ? "brain" : "info";
  const password = isBrain ? process.env.BRAIN_PASSWORD : process.env.INFO_PASSWORD;

  if (isPasswordValid(request.headers.get("authorization"), password)) {
    return NextResponse.next();
  }
  return new NextResponse("Přístup jen s heslem.", {
    status: 401,
    headers: {
      "WWW-Authenticate": `Basic realm="${realm}", charset="UTF-8"`,
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}

export const config = {
  matcher: ["/info", "/info/:path*", "/brain", "/brain/:path*"],
};
