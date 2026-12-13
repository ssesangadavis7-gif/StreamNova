import test from "node:test";
import assert from "node:assert";
import { streamInfo } from "../streams.js";

test("stream types", () => {
  assert.deepEqual(streamInfo("https://cdn.x.com/a.m3u8"), { type: "hls", url: "https://cdn.x.com/a.m3u8" });
  assert.equal(streamInfo("https://www.youtube.com/watch?v=abcDEF12345").type, "embed");
  assert.match(streamInfo("https://youtu.be/abcDEF12345").url, /youtube-nocookie\.com\/embed\/abcDEF12345/);
  assert.match(streamInfo("https://www.youtube.com/live/abcDEF12345?si=x").url, /embed\/abcDEF12345/);
  assert.equal(streamInfo("https://www.youtube.com/watch?v=\"><script>"), null);
  assert.equal(streamInfo("javascript:alert(1)"), null);
  assert.equal(streamInfo("nonsense"), null);
});
