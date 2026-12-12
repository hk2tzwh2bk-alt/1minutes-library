const $ = (s) => document.querySelector(s);
const READ_KEY = "ippun-library:read";
const read = new Set(JSON.parse(localStorage.getItem(READ_KEY) || "[]"));
const saveRead = () => localStorage.setItem(READ_KEY, JSON.stringify([...read]));

let data = { genres: [], stories: [] };
let genre = "すべて";
let listScroll = 0;

const esc = (s) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const tabColor = (g) => `var(--g-${g}, #fbfbf6)`;
const tabX = (id) => `${1 + (parseInt(id.slice(-3), 10) * 37) % 55}%`; // 見出しタブを少しずつずらす
const filtered = () => (genre === "すべて" ? data.stories : data.stories.filter((s) => s.genre === genre));

function renderTabs() {
  const names = ["すべて", ...data.genres.filter((g) => data.stories.some((s) => s.genre === g))];
  $("#genre-tabs").innerHTML = names.map((g) =>
    `<li><button type="button" data-genre="${esc(g)}" aria-pressed="${g === genre}" style="--tab:${g === "すべて" ? "#fbfbf6" : tabColor(g)}">${esc(g)}</button></li>`
  ).join("");
}

function renderList() {
  const list = filtered();
  $("#count").textContent = genre === "すべて" ? `${list.length}話` : `${genre}　${list.length}話`;
  $("#cards").innerHTML = list.map((s) => `
    <li class="card${read.has(s.id) ? " read" : ""}" style="--tab:${tabColor(s.genre)};--tab-x:${tabX(s.id)}">
      <span class="card-tab">${esc(s.genre)}</span>
      <a href="#/story/${s.id}">
        <div class="card-meta"><span></span><span>約1分</span></div>
        <p class="card-first">${esc(s.firstLine)}</p>
        ${read.has(s.id) ? '<span class="read-stamp">読了</span>' : ""}
        <span class="card-hole" aria-hidden="true"></span>
      </a>
    </li>`).join("");
}

function renderStory(id) {
  const list = filtered().some((s) => s.id === id) ? filtered() : data.stories;
  const i = list.findIndex((s) => s.id === id);
  const s = list[i];
  if (!s) { location.hash = "#/"; return; }
  read.add(s.id); saveRead();
  const prev = list[i - 1], next = list[i + 1];
  const link = (t, label) => t ? `<a href="#/story/${t.id}">${label}</a>` : `<a aria-disabled="true">${label}</a>`;
  $("#story-view").innerHTML = `
    <a class="back" href="#/">一覧に戻る</a>
    <article class="sheet" style="--tab:${tabColor(s.genre)};--tab-x:${tabX(s.id)}">
      <span class="card-tab">${esc(s.genre)}</span>
      <header class="sheet-head">
        <p class="sheet-meta">約1分（${s.length}字）</p>
        <h1>${esc(s.title)}</h1>
      </header>
      <div class="body">
        ${s.body.map((p, j) => `<p${j === 0 ? ' class="first"' : ""}${/^[「『（]/.test(p) ? " data-quote" : ""}>${esc(p)}</p>`).join("")}
      </div>
      <p class="seed-stamp" title="このお話の発想の種">種 ${s.seed}：${esc(s.seedWord)}</p>
    </article>
    <nav class="pager" aria-label="ほかのお話">
      ${link(prev, "前の話")}
      <button type="button" id="random">おまかせ</button>
      ${link(next, "次の話")}
    </nav>`;
  $("#random").addEventListener("click", () => {
    const pool = data.stories.filter((t) => t.id !== s.id && !read.has(t.id));
    const from = pool.length ? pool : data.stories.filter((t) => t.id !== s.id);
    location.hash = `#/story/${from[Math.floor(Math.random() * from.length)].id}`;
  });
}

function route() {
  const m = location.hash.match(/^#\/story\/(\d+)/);
  const update = () => {
    if (m) {
      if (!$("#list-view").hidden) listScroll = scrollY;
      $("#list-view").hidden = true; $("#story-view").hidden = false;
      renderStory(m[1]); scrollTo(0, 0); $("#app").focus({ preventScroll: true });
      document.title = `${data.stories.find((s) => s.id === m[1])?.title ?? ""}｜1分ライブラリー`;
    } else {
      $("#story-view").hidden = true; $("#list-view").hidden = false;
      renderTabs(); renderList(); scrollTo(0, listScroll);
      document.title = "1分ライブラリー";
    }
  };
  if (document.startViewTransition && !matchMedia("(prefers-reduced-motion: reduce)").matches) document.startViewTransition(update);
  else update();
}

$("#genre-tabs").addEventListener("click", (e) => {
  const b = e.target.closest("button[data-genre]");
  if (!b) return;
  genre = b.dataset.genre; listScroll = 0;
  renderTabs(); renderList();
});

try {
  const res = await fetch("stories.json", { cache: "no-cache" });
  if (!res.ok) throw new Error(res.status);
  data = await res.json();
  addEventListener("hashchange", route);
  route();
} catch {
  $("#cards").innerHTML = '<li class="count">お話を読み込めませんでした。通信を確かめて、ページを再読み込みしてください。</li>';
}
