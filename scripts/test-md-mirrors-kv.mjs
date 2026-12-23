import assert from "node:assert/strict";
import test from "node:test";
import { checkBundle, findStale, verifyLive } from "./md-mirrors-kv.mjs";

const HOST = "taptoglass.com";
const good = [{ key: "taptoglass.com/index.md", value: "# Home\n" }, { key: "taptoglass.com/llms.txt", value: "# TapToGlass\n" }];
const live = (pages) => async (url) => {
  const body = pages[url.replace("https://", "")];
  return new Response(body ?? "", { status: body === undefined ? 404 : 200 });
};
const current = { "taptoglass.com/index.md": "# Home\n", "taptoglass.com/llms.txt": "# TapToGlass\n" };

test("a bundle for this hostname passes", () => checkBundle(good, HOST));

test("any key outside the hostname is refused", () => {
  for (const key of ["refund-radar.com/index.md", "www.taptoglass.com/index.md", "taptoglass.com.example.com/index.md", "taptoglass.comx/index.md", "taptoglass.com", undefined]) {
    assert.throws(() => checkBundle([...good, { key, value: "x" }], HOST), /outside taptoglass\.com\//, String(key));
  }
});

test("empty bundles and empty pages are refused", () => {
  assert.throws(() => checkBundle([], HOST), /no entries/);
  assert.throws(() => checkBundle([{ key: "taptoglass.com/index.md", value: " " }], HOST), /no content/);
});

test("old text, errors and missing pages all count as stale", async () => {
  assert.deepEqual(await findStale(good, live(current)), []);
  assert.deepEqual(await findStale(good, live({ ...current, "taptoglass.com/index.md": "# Old\n" })), ["taptoglass.com/index.md (old text)"]);
  assert.deepEqual(await findStale(good, live({ "taptoglass.com/index.md": "# Home\n" })), ["taptoglass.com/llms.txt (HTTP 404)"]);
  assert.deepEqual(await findStale(good.slice(0, 1), async () => { throw new Error("offline"); }), ["taptoglass.com/index.md (offline)"]);
});

test("verification waits for KV to catch up, then gives up", async () => {
  let calls = 0;
  const late = async (url) => live(++calls > 2 ? current : {})(url);
  const quiet = { delayMs: 0, log: () => {} };
  assert.deepEqual(await verifyLive(good, { ...quiet, attempts: 3, fetchImpl: late }), []);
  assert.equal((await verifyLive(good, { ...quiet, attempts: 2, fetchImpl: live({}) })).length, 2);
});
