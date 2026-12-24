import { backupRoutes } from "./backup";
import { orderRoutes } from "./orders";
import { adminPage, passwordRoutes } from "./admin-auth";
import adminHTML from "./admin.html?raw";
import homeHTML from "../src/legacy/index.html?raw";
import handler from "vinext/server/fetch-handler";
import { runWithConnectorBinding } from "../lib/connector-context";
import type { ConnectorBinding } from "../lib/connector-contract.mjs";

const worker = {
  async fetch(request: Request, env: Cloudflare.Env, ctx: ExecutionContext<{ CONNECTORS?: ConnectorBinding }>) {
    const url = new URL(request.url);
    const backupResponse = await backupRoutes(request, env);
    if (backupResponse) return backupResponse;
    const orderResponse = await orderRoutes(request, env);
    if (orderResponse) return orderResponse;
    const passwordResponse = await passwordRoutes(request, env);
    if (passwordResponse) return passwordResponse;
    if (url.pathname === "/admin/orders" || url.pathname === "/admin/orders/") {
      try { return await adminPage(request, env, adminHTML); }
      catch { return new Response("Order management is temporarily unavailable.", {status:503, headers:{"Cache-Control":"no-store"}}); }
    }
    if ((url.pathname === "/" || url.pathname === "/index.html") && request.method === "GET") {
      return new Response(homeHTML,{headers:{"Content-Type":"text/html; charset=utf-8","Cache-Control":"no-cache"}});
    }
    let binding = ctx.props?.CONNECTORS;
    // Local preview emulates the same request-scoped capability. This branch and
    // the auxiliary service binding are absent from production builds.
    if (import.meta.env.DEV && !binding && env.CONNECTORS) {
      const preview = env.CONNECTORS;
      const expiresAt = Date.now() + 60_000;
      binding = {
        async getContext() {
          if (Date.now() >= expiresAt) return { status: "request_context_expired" };
          return preview.getContext?.() ?? { status: "binding_unavailable" };
        },
        async invoke(connectorId, actionName, args) {
          if (Date.now() >= expiresAt) {
            return { status: "request_context_expired", message: "This request has expired. Please try again." };
          }
          return preview.invoke(connectorId, actionName, args);
        },
      };
    }
    return runWithConnectorBinding(binding, () => handler.fetch(request, env, ctx));
  },
};

export default worker;
