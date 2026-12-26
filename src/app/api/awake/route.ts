/** Called once a day (vercel.json). A free database naps after a quiet week; this keeps it up. */
export const dynamic = "force-dynamic";
export async function GET() {
  const r = await fetch("https://bpkcuevptkbpzmtxxoxx.supabase.co/rest/v1/rpc/site_state", { method: "POST", cache: "no-store", headers: { apikey: "sb_publishable_BKGxV7rvYTTsj5tFgSdxCQ_O0f-VFv8", "content-type": "application/json" }, body: "{}" }).catch(() => null);
  return Response.json({ awake: !!r?.ok });
}
