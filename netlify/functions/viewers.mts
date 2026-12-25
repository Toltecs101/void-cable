import { getStore } from "@netlify/blobs";
import type { Config, Context } from "@netlify/functions";

// Each viewer pings every ~25s. A ping writes its own key (no shared counter),
// keyed by a 30-second bucket: v/<bucket>/<channel>/<viewer>.
// Counting = listing the current and previous bucket.
// The reply also lists who is on the asked channel as anonymous "seats": a look (hair, color, shirt, skin: four characters)
// and a short hash, so a reaction can come from the right head. Never the viewer id itself.
const BUCKET_MS = 30_000;

export const seatOf = (id: string) => {
  let h = 2166136261;
  for (const c of "couch" + id) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return (h >>> 0).toString(36);
};

export default async (req: Request, context: Context) => {
  const store = getStore({ name: "viewers", consistency: "strong" });
  const bucket = Math.floor(Date.now() / BUCKET_MS);

  let mine = "", here = "";
  if (req.method === "POST") {
    let body: { ch?: unknown; id?: unknown; look?: unknown } = {};
    try { body = await req.json(); } catch {}
    const ch = String(body.ch ?? "").replace(/[^a-z0-9-]/gi, "").slice(0, 40);
    const id = String(body.id ?? "").replace(/[^a-z0-9]/gi, "").slice(0, 40);
    const look = /^[0-9a-c][0-9][0-7][0-3]$/.test(String(body.look ?? "")) ? String(body.look) : "";
    mine = id;
    here = ch;
    if (ch && id) await store.set(`v/${bucket}/${ch}/${id}${look ? "." + look : ""}`, "1");
    if (Math.random() < 0.1) context.waitUntil(cleanup(store, bucket));
  }

  // newest bucket wins, so someone who just switched channels counts once, on the new one
  const lastChannel = new Map<string, string>();
  const looks = new Map<string, string>();
  for (const b of [bucket - 1, bucket]) {
    const { blobs } = await store.list({ prefix: `v/${b}/` });
    for (const { key } of blobs) {
      const [, , ch, who] = key.split("/");
      const [id, look] = (who ?? "").split(".");
      if (!ch || !id) continue;
      lastChannel.set(id, ch);
      if (look) looks.set(id, look);
    }
  }
  const channels: Record<string, number> = {};
  for (const ch of lastChannel.values()) channels[ch] = (channels[ch] ?? 0) + 1;

  const seats = [...lastChannel]
    .filter(([id, ch]) => ch === here && id !== mine && looks.has(id))
    .map(([id]) => ({ w: seatOf(id), l: looks.get(id) }))
    .sort((a, b) => (a.w < b.w ? -1 : 1))
    .slice(0, 14);

  return Response.json(
    { total: lastChannel.size, channels, seats },
    { headers: { "cache-control": "no-store" } },
  );
};

// delete buckets older than a minute so the store stays small
async function cleanup(store: ReturnType<typeof getStore>, bucket: number) {
  const { directories } = await store.list({ prefix: "v/", directories: true });
  for (const dir of directories) {
    const b = Number(dir.replace(/\/$/, "").split("/").pop());
    if (!Number.isFinite(b) || b >= bucket - 2) continue;
    const { blobs } = await store.list({ prefix: `v/${b}/` });
    await Promise.all(blobs.map(({ key }) => store.delete(key)));
  }
}

export const config: Config = {
  path: "/api/viewers",
  method: ["GET", "POST"],
};
