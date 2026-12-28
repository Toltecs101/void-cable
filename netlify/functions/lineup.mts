import { getStore } from "@netlify/blobs";
import type { Config, Context } from "@netlify/functions";
// @ts-ignore: plain JS, shared with the page
import { LINEUPS, LINEUP_VER, lineupKey, buildLineup, slim } from "../../src/core.js";

// One lineup for everyone. The schedule is arithmetic on a list of tapes, so two viewers only see the same
// moment if they hold the same list. This builds each channel's list once, keeps it, and hands out the copy.
//   GET /api/lineup?c=<channel>  one channel (built on the first ask)
//   GET /api/lineup              everything built so far, in one file, for the wall, the guide and search
const FRESH_MS = 14 * 24 * 3600_000;
const RETRY_MS = 6 * 3600_000;
type Saved = { at: number; segs: unknown[]; tried?: number };

const reply = (body: unknown, cdnSeconds: number) =>
  Response.json(body, {
    headers: {
      "cache-control": "public, max-age=300",
      "netlify-cdn-cache-control": `public, durable, max-age=${cdnSeconds}, stale-while-revalidate=${cdnSeconds * 24}`,
      "netlify-vary": "query=c|k",
    },
  });

export default async (req: Request, context: Context) => {
  const store = getStore({ name: "lineups", consistency: "strong" });
  const id = new URL(req.url).searchParams.get("c");

  if (id) {
    const def = LINEUPS.get(id);
    if (!def) return Response.json({ error: "no such channel" }, { status: 404, headers: { "cache-control": "no-store" } });
    const key = `${LINEUP_VER}/${lineupKey(def)}`;
    const saved = (await store.get(key, { type: "json" })) as Saved | null;
    if (saved) {
      // an old list is still a good list: answer now, look for new tapes afterwards
      if (Date.now() - saved.at > FRESH_MS && Date.now() - (saved.tried ?? 0) > RETRY_MS) {
        context.waitUntil(store.setJSON(key, { ...saved, tried: Date.now() }).then(() => build(def, key, store)).catch(() => {}));
      }
      return reply({ id, at: saved.at, segs: saved.segs }, 1800);
    }
    try {
      const made = await build(def, key, store);
      return reply({ id, at: made.at, segs: made.segs }, 1800);
    } catch (e) {
      return Response.json({ id, error: String((e as Error)?.message ?? e) }, { status: 502, headers: { "cache-control": "no-store" } });
    }
  }

  const { blobs } = await store.list({ prefix: `${LINEUP_VER}/` });
  const want = new Map([...LINEUPS.values()].map((d) => [`${LINEUP_VER}/${lineupKey(d)}`, d.id as string]));
  const channels: Record<string, unknown[]> = {};
  await Promise.all(
    blobs.filter((b) => want.has(b.key)).map(async (b) => {
      const s = (await store.get(b.key, { type: "json" })) as Saved | null;
      // the year channels stay out of the big file; the time dial asks for them one at a time
      const cid = want.get(b.key)!;
      if (s && !/^y\d{4}$/.test(cid)) channels[cid] = s.segs;
    }),
  );
  return reply({ v: LINEUP_VER, channels }, 900);
};

async function build(def: any, key: string, store: ReturnType<typeof getStore>): Promise<Saved> {
  const made = await buildLineup(def);
  const out: Saved = { at: Date.now(), segs: made.segs.map(slim) };
  await store.setJSON(key, out);
  return out;
}

export const config: Config = { path: "/api/lineup", method: "GET" };
