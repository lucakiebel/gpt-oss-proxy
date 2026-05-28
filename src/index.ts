// src/index.ts
export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const incomingUrl = new URL(request.url);

    // Nur /v1/* durchreichen, Rest optional blocken oder anders behandeln
    if (!incomingUrl.pathname.startsWith("/v1/")) {
      return new Response("Not found", { status: 404 });
    }

    const targetUrl = new URL(env.GPT_OSS_ORIGIN);
    targetUrl.pathname = incomingUrl.pathname;
    targetUrl.search = incomingUrl.search;

    // Header klonen & ggf. anpassen
    const headers = new Headers(request.headers);
    // Host-Header auf Upstream setzen (falls dein Backend das erwartet)
    headers.set("Host", new URL(env.GPT_OSS_ORIGIN).hostname);

    const init: RequestInit = {
      method: request.method,
      headers,
      redirect: "manual", // Weiterleitungen nicht von CF folgen lassen
    };

    // Body nur bei Methoden mit Body durchreichen
    if (request.method !== "GET" && request.method !== "HEAD") {
      init.body = request.body;
    }

    // Upstream-Request (Streaming bleibt erhalten)
    const upstreamResponse = await fetch(targetUrl.toString(), init);
	const responseHeaders = new Headers(upstreamResponse.headers);
	responseHeaders.set("Access-Control-Allow-Origin", "*");
	responseHeaders.set("Access-Control-Allow-Headers", "*");

    // Response inkl. Streaming 1:1 zurückgeben
    return new Response(upstreamResponse.body, {
      status: upstreamResponse.status,
      statusText: upstreamResponse.statusText,
      headers: responseHeaders,
    });
  },
};

export interface Env {
  GPT_OSS_ORIGIN: string; // z.B. "https://gpt-oss.internal"
}
