import { readFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse, type NextRequest } from "next/server";
import { auth } from "@/auth";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const session = await auth();
  if (!session?.user) return NextResponse.redirect(new URL("/login", request.url));

  const css = await readFile(path.join(process.cwd(), "style.css"), "utf8");
  return new Response(css, {
    headers: {
      "Cache-Control": "private, no-store",
      "Content-Type": "text/css; charset=utf-8",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
