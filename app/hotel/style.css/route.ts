import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse, type NextRequest } from "next/server";
import { auth } from "@/auth";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const session = await auth();
  if (!session?.user) return NextResponse.redirect(new URL("/login", request.url));

  const css = await readFile(path.join(process.cwd(), "style.css"), "utf8");
  const etag = `"${createHash("sha256").update(css).digest("base64url")}"`;
  const headers = {
    "Cache-Control": "private, no-cache",
    ETag: etag,
    "Content-Type": "text/css; charset=utf-8",
    "X-Content-Type-Options": "nosniff",
  };
  const ifNoneMatch = request.headers.get("if-none-match");
  if (
    ifNoneMatch?.split(",").some((value) => {
      const candidate = value.trim().replace(/^W\//, "");
      return candidate === "*" || candidate === etag;
    })
  ) {
    return new Response(null, { status: 304, headers });
  }

  return new Response(css, {
    headers,
  });
}
