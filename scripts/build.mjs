// stories/*.md を読み、検証して stories.json を書き出す。
// 使い方: node scripts/build.mjs        （検証して書き出す）
//         node scripts/build.mjs --check（検証のみ。stories.json が最新かも確かめる）
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const GENRES = ["ドラマ", "怪談", "コメディ", "SF", "スカッと", "ミステリー", "ファンタジー", "恋愛", "ほっこり", "ブラック", "歴史", "不条理"];
const MIN = 400, MAX = 650, FIRST_MAX = 40;

const errors = [];
const stories = [];
for (const file of readdirSync(join(root, "stories")).filter(f => f.endsWith(".md")).sort()) {
  const raw = readFileSync(join(root, "stories", file), "utf8").replace(/\r\n/g, "\n");
  const m = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!m) { errors.push(`${file}: 先頭に --- で囲んだ項目がありません`); continue; }
  const meta = Object.fromEntries(m[1].split("\n").filter(Boolean).map(l => {
    const i = l.indexOf(":"); return [l.slice(0, i).trim(), l.slice(i + 1).trim()];
  }));
  const paragraphs = m[2].split("\n").map(s => s.trim()).filter(Boolean);
  const s = {
    id: meta.seed, genre: meta.genre, title: meta.title,
    firstLine: paragraphs[0], body: paragraphs,
    seed: meta.seed, seedWord: meta.seedWord, createdAt: meta.createdAt,
    length: paragraphs.join("").length,
  };
  for (const k of ["genre", "title", "seed", "seedWord", "createdAt"]) if (!meta[k]) errors.push(`${file}: ${k} がありません`);
  if (!GENRES.includes(s.genre)) errors.push(`${file}: 未知のジャンル「${s.genre}」（使えるのは ${GENRES.join("、")}）`);
  if (file !== `${s.seed}.md`) errors.push(`${file}: ファイル名は ${s.seed}.md にしてください`);
  if (!/^\d{12}$/.test(s.seed || "")) errors.push(`${file}: seed は12桁の数字にしてください`);
  if (s.length < MIN || s.length > MAX) errors.push(`${file}: 本文 ${s.length} 字（${MIN}〜${MAX} 字にしてください）`);
  if (!s.firstLine || s.firstLine.length > FIRST_MAX) errors.push(`${file}: 一行目は ${FIRST_MAX} 字以内にしてください（今 ${s.firstLine?.length ?? 0} 字）`);
  stories.push(s);
}
stories.sort((a, b) => b.seed.localeCompare(a.seed));
const out = JSON.stringify({ genres: GENRES, stories }, null, 1) + "\n";

if (errors.length) { console.error(errors.join("\n")); process.exit(1); }
if (process.argv.includes("--check")) {
  let current = ""; try { current = readFileSync(join(root, "stories.json"), "utf8"); } catch {}
  if (current !== out) { console.error("stories.json が古いです。node scripts/build.mjs を実行してください"); process.exit(1); }
  console.log(`OK: ${stories.length} 話`);
} else {
  writeFileSync(join(root, "stories.json"), out);
  const byGenre = GENRES.map(g => `${g} ${stories.filter(s => s.genre === g).length}`).join(" / ");
  console.log(`stories.json に ${stories.length} 話を書き出しました\n${byGenre}`);
}
