#!/usr/bin/env node
// 日付・時刻から種を作り、普通名詞の単語帳から1語を引く（ページ「タスクのシード」と同じ計算）
// 使い方:
//   node seed.mjs                        今日の日付（日ごと）で普通名詞を1つ
//   node seed.mjs --mode sec             今の時刻（秒ごと）で引く
//   node seed.mjs --at 2026-12-07        指定した日で引く（再現用）
//   node seed.mjs --mode sec --at 2026-12-07T15:30:42
//   node seed.mjs --json                 JSONで出力
//   node seed.mjs --tz Asia/Tokyo        時刻の基準（既定は Asia/Tokyo）
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const args = process.argv.slice(2);
const opt = (name, def) => { const i = args.indexOf("--" + name); return i >= 0 && args[i + 1] && !args[i + 1].startsWith("--") ? args[i + 1] : def; };
const flag = name => args.includes("--" + name);

const mode = opt("mode", "day");
if (!["day", "sec"].includes(mode)) { console.error("--mode は day か sec"); process.exit(1); }
const tz = opt("tz", "Asia/Tokyo");
const at = opt("at", null);

// 指定タイムゾーンでの年月日時分秒を取り出す
function partsOf(date) {
  const f = new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" });
  const p = Object.fromEntries(f.formatToParts(date).map(x => [x.type, x.value]));
  return { y: +p.year, mo: +p.month, d: +p.day, h: +p.hour, mi: +p.minute, s: +p.second };
}
let t;
if (at) {
  const m = at.match(/^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2}))?)?$/);
  if (!m) { console.error("--at は 2026-12-07 か 2026-12-07T15:30:42 の形で"); process.exit(1); }
  t = { y: +m[1], mo: +m[2], d: +m[3], h: +(m[4] ?? 12), mi: +(m[5] ?? 0), s: +(m[6] ?? 0) };
} else {
  t = partsOf(new Date());
}
const pad = n => String(n).padStart(2, "0");
const seed = pad(t.y % 100) + pad(t.mo) + pad(t.d) + (mode === "sec" ? pad(t.h) + pad(t.mi) + pad(t.s) : "");

const here = dirname(fileURLToPath(import.meta.url));
function draw(file, salt) {
  const words = JSON.parse(readFileSync(join(here, file), "utf8"));
  const cum = new Float64Array(words.length); let total = 0;
  for (let i = 0; i < words.length; i++) { total += words[i][1]; cum[i] = total; }
  const hex = createHash("sha256").update(seed + salt).digest("hex");
  const x = parseInt(hex.slice(0, 13), 16) / 2 ** 52 * total;
  let lo = 0, hi = cum.length;
  while (lo < hi) { const m = (lo + hi) >> 1; if (cum[m] <= x) lo = m + 1; else hi = m; }
  return words[Math.min(lo, words.length - 1)][0];
}

const out = { seed, mode, time: `${t.y}-${pad(t.mo)}-${pad(t.d)}` + (mode === "sec" ? `T${pad(t.h)}:${pad(t.mi)}:${pad(t.s)}` : ""), tz };
out.word = draw("words.json", "");

if (flag("json")) console.log(JSON.stringify(out, null, 2));
else {
  console.log(`種: ${out.seed}（${out.time} ${tz}、${mode === "sec" ? "秒ごと" : "日ごと"}）`);
  console.log(`普通名詞: ${out.word}`);
}
