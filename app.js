const $ = (s) => document.querySelector(s);
const READ_KEY = "ippun-library:read";
const read = new Set(JSON.parse(localStorage.getItem(READ_KEY) || "[]"));

let data = { genres: [], stories: [] };
let genre = "すべて";
let listScroll = 0;

const esc = (s) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const filtered = () => (genre === "すべて" ? data.stories : data.stories.filter((s) => s.genre === genre));

function renderList() {
  const names = ["すべて", ...data.genres.filter((g) => data.stories.some((s) => s.genre === g))];
  $("#genre-tabs").innerHTML = names.map((g) =>
    `<li><button type="button" data-genre="${esc(g)}" aria-pressed="${g === genre}">${esc(g)}</button></li>`).join("");
  $("#cards").innerHTML = filtered().map((s) => `
    <li${read.has(s.id) ? ' class="read"' : ""}><a href="#/story/${s.id}">
      ${genre === "すべて" ? `<span class="genre">${esc(s.genre)}</span>` : ""}
      <p class="first">${esc(s.firstLine)}</p>
    </a></li>`).join("");
}

function renderStory(id) {
  const list = filtered().some((s) => s.id === id) ? filtered() : data.stories;
  const i = list.findIndex((s) => s.id === id);
  const s = list[i];
  if (!s) { location.hash = "#/"; return; }
  read.add(s.id); localStorage.setItem(READ_KEY, JSON.stringify([...read]));
  const link = (t, label) => t ? `<a href="#/story/${t.id}">${label}</a>` : `<a aria-disabled="true">${label}</a>`;
  $("#story-view").innerHTML = `
    <article class="story">
      <h1>${esc(s.genre)}<span>${esc(s.title)}</span></h1>
      <div class="body">
        ${s.body.map((p, j) => `<p${j === 0 ? ' class="lead"' : /^[「『（]/.test(p) ? " data-quote" : ""}>${esc(p)}</p>`).join("")}
      </div>
    </article>
    <nav class="pager" aria-label="ほかのお話">${link(list[i - 1], "前の話")}${link(list[i + 1], "次の話")}</nav>`;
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
      renderList(); scrollTo(0, listScroll);
      document.title = "1分ライブラリー";
    }
  };
  if (document.startViewTransition && !matchMedia("(prefers-reduced-motion: reduce)").matches) document.startViewTransition(update);
  else update();
}

$("#genre-tabs").addEventListener("click", (e) => {
  const b = e.target.closest("button[data-genre]");
  if (!b) return;
  genre = b.dataset.genre; listScroll = 0; renderList();
});

try {
  const res = await fetch("stories.json", { cache: "no-cache" });
  if (!res.ok) throw new Error(res.status);
  data = await res.json();
  addEventListener("hashchange", route);
  route();
} catch {
  $("#cards").innerHTML = '<li><p class="first">読み込めませんでした。再読み込みしてください。</p></li>';
}
