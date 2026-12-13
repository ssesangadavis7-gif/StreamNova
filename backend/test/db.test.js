import test from "node:test";
import assert from "node:assert";
import { newDb } from "pg-mem";
import { createStore } from "../db.js";

test("postgres store: matches and users persist and whitelist fields", async () => {
  const { Pool } = newDb().adapters.createPg();
  const s = await createStore(new Pool());
  const a = await s.add({ sport: "Football", home: "A", away: "B", streamUrl: "https://x/y.m3u8", id: 999, evil: "x" });
  assert.notEqual(a.id, 999);
  assert.equal(a.streamUrl, "https://x/y.m3u8");
  assert.equal((await s.update(a.id, { hidden: true, home: "A2" })).home, "A2");
  assert.equal((await s.get(a.id)).hidden, true);
  assert.equal(await s.addMany([{ sport: "S", home: "C1", streamUrl: "https://z" }, { sport: "S", home: "C2" }]), 2);
  assert.equal((await s.list()).length, 3);
  await s.remove(a.id);
  assert.equal((await s.list()).length, 2);
  await s.addUser("a@b.com", "hash");
  assert.equal((await s.findUser("a@b.com")).hash, "hash");
  assert.equal(await s.findUser("none@b.com"), null);
});
