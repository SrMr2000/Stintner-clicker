import { DurableObject } from "cloudflare:workers";

const headers = { "Cache-Control": "no-store", "Access-Control-Allow-Origin": "https://srmr2000.github.io" };

export class Room extends DurableObject {
  async fetch(request) {
    if (new URL(request.url).pathname !== "/health") {
      return Response.json({ error: "Not found" }, { status: 404 });
    }
    const row = this.ctx.storage.sql.exec("SELECT 1 AS ok").one();
    return Response.json({ storage: row.ok === 1 });
  }
}

export default {
  async fetch(request, env) {
    const path = new URL(request.url).pathname;
    if (request.method !== "GET" || (path !== "/" && path !== "/health")) {
      return Response.json({ error: "Not found" }, { status: 404, headers });
    }
    try {
      const room = env.ROOMS.get(env.ROOMS.idFromName("health"));
      const response = await room.fetch("https://internal/health");
      const data = await response.json();
      const ok = response.ok && data.storage === true;
      return Response.json({ service: "stirner-multiplayer", status: ok ? "ready" : "unavailable", storage: ok, multiplayer: false }, { status: ok ? 200 : 503, headers });
    } catch {
      return Response.json({ service: "stirner-multiplayer", status: "unavailable", storage: false, multiplayer: false }, { status: 503, headers });
    }
  }
};
