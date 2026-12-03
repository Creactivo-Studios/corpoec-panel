import { NextResponse } from "next/server";
import { queryB2b } from "@/lib/db/b2b";
import { queryChatwoot } from "@/lib/db/chatwoot";

export const dynamic = "force-dynamic";

export async function GET() {
  const startedAt = Date.now();
  try {
    await queryB2b("SELECT 1 AS ok");
    const b2bLatencyMs = Date.now() - startedAt;

    const chatStartedAt = Date.now();
    const chatRes = await queryChatwoot("SELECT 1 AS ok");
    const chatwootStatus = chatRes ? "ok" : process.env.CHATWOOT_DATABASE_URL ? "degraded" : "unconfigured";

    return NextResponse.json(
      {
        status: "ok",
        databases: {
          corpoec_b2b: { status: "ok", latencyMs: b2bLatencyMs },
          chatwoot: {
            status: chatwootStatus,
            latencyMs: chatRes ? Date.now() - chatStartedAt : null,
          },
        },
        timestamp: new Date().toISOString(),
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("[health] corpoec_b2b no responde:", error);
    return NextResponse.json(
      {
        status: "error",
        databases: { corpoec_b2b: { status: "error" } },
        timestamp: new Date().toISOString(),
      },
      { status: 503 }
    );
  }
}
