import { readFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse, type NextRequest } from "next/server";
import { auth } from "@/auth";
import { actionsForRole, isRoleCode, tabsForRole } from "@/lib/roles";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const session = await auth();
  const role = session?.user?.role;

  if (!session?.user || !isRoleCode(role)) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  const source = await readFile(path.join(process.cwd(), "index.html"), "utf8");
  const requestedTab = request.nextUrl.searchParams.get("tab");
  const initialTab =
    requestedTab && tabsForRole(role).includes(requestedTab) ? requestedTab : "kamar";
  const initialView =
    initialTab === "kamar" ? "landing" : initialTab === "cepat" ? "cashier" : "operations";
  const policy = JSON.stringify({
    tabs: tabsForRole(role),
    actions: actionsForRole(role),
  });
  const roleScript = `<script>(()=>{const policy=${policy};document.querySelectorAll("#tabs button").forEach(button=>{if(!policy.tabs.includes(button.dataset.t))button.remove()});const hideRestrictedControls=()=>document.querySelectorAll("[data-a]").forEach(button=>{if(!policy.actions.includes(button.dataset.a))button.remove()});hideRestrictedControls();new MutationObserver(hideRestrictedControls).observe(document.body,{childList:true,subtree:true});const allowed=(target)=>{if(target.dataset.t)return policy.tabs.includes(target.dataset.t);if(target.dataset.a)return policy.actions.includes(target.dataset.a);return true};document.addEventListener("click",event=>{const target=event.target instanceof Element?event.target.closest("[data-a],[data-t]"):null;if(target&&!allowed(target)){event.preventDefault();event.stopImmediatePropagation()}},true);document.addEventListener("change",event=>{if(event.target instanceof HTMLInputElement&&event.target.id==="s-q"&&!policy.actions.includes("qdel")){event.preventDefault();event.stopImmediatePropagation()}},true)})()</script>`;
  const html = source
    .replace('href="style.css"', 'href="/hotel/style.css"')
    .replace(
      "<body>",
      `<body class="hotel-dashboard-embedded" data-view="${initialView}">`,
    )
    .replace('var tab = "kamar"', `var tab = ${JSON.stringify(initialTab)}`)
    .replace("</body>", `${roleScript}</body>`);

  return new Response(html, {
    headers: {
      "Cache-Control": "private, no-store",
      "Content-Security-Policy": "frame-ancestors 'self'",
      "Content-Type": "text/html; charset=utf-8",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
