/* templitselec — 템플릿 사이트 · 대표 구성 · 업데이트 · 보관함 */
(() => {
  "use strict";
  const TL = window.TL || { sites: [], pool: [], structures: [], thumbs: {}, categories: {}, formats: {} };
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const store = {
    get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
    set: (k, v) => localStorage.setItem(k, JSON.stringify(v)),
  };
  const ONLINE = location.protocol.startsWith("http");

  const FMT_ICON = { blog: "📝", longform: "🎬", shortform: "📱", carousel: "🗂️", threads: "🧵", facebook: "📣", homepage: "🖥️" };
  const CAT_COLOR = { blog: "#E9C46A", longform: "#E76F51", shortform: "#F4A261", thumbnail: "#2A9D8F", carousel: "#B5838D",
    thread: "#6D6875", script: "#8AB17D", trend: "#D95D24", korean: "#457B9D", design: "#9C89B8", web: "#5E8BC0", designmd: "#8D99AE" };
  const STEP_COLORS = ["#F4A261", "#E9C46A", "#8AB17D", "#7FB3D5", "#B5A1D8", "#E5989B", "#90BE6D", "#F6BD60"];

  // ── 상태 ────────────────────────────────────────────────
  let batches = store.get("tl_batches", []);      // [{label, at, items:[site]}]
  let seen = new Set(store.get("tl_seen", []));
  let box = store.get("tl_box", []);              // [{type:"site"|"structure", id, item}]
  let structures = TL.structures.slice();
  const extraThumbs = store.get("tl_thumbs", {});
  const st = { fmt: "", cat: "", free: "", q: "", sfmt: "" };

  const addedSites = () => batches.flatMap((b) => b.items);
  const newIds = () => new Set((batches[0]?.items || []).map((s) => s.id));
  function allSites() {
    // 최근 업데이트로 들어온 자료를 맨 앞에, 그 뒤에 처음부터 있던 자료
    const ids = new Set(TL.sites.map((s) => s.id));
    const added = addedSites().filter((s) => !ids.has(s.id) && ids.add(s.id));
    return [...added, ...TL.sites];
  }
  const thumbOf = (s) => extraThumbs[s.id] || TL.thumbs[s.id] || s.thumb || "";
  const domain = (u) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return u; } };

  // ── 그림: 썸네일 대체 카드(SVG) ─────────────────────────
  function coverSvg(s) {
    const cat = TL.categories[s.category] || { label: s.category, icon: "🔗" };
    const c = CAT_COLOR[s.category] || "#9C89B8";
    const title = esc((s.name || "").slice(0, 22));
    return `<svg viewBox="0 0 382 200" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${title}">
      <defs><linearGradient id="g-${esc(s.id)}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c}"/><stop offset="1" stop-color="${c}" stop-opacity=".55"/></linearGradient></defs>
      <rect width="382" height="200" fill="url(#g-${esc(s.id)})"/>
      <circle cx="330" cy="40" r="70" fill="#fff" opacity=".12"/><circle cx="40" cy="190" r="60" fill="#fff" opacity=".1"/>
      <text x="24" y="70" font-size="40">${cat.icon}</text>
      <text x="24" y="118" font-size="22" font-weight="800" fill="#1c1917" font-family="Pretendard Variable, Malgun Gothic, sans-serif">${title}</text>
      <text x="24" y="146" font-size="13" fill="#1c1917" opacity=".7" font-family="Pretendard Variable, Malgun Gothic, sans-serif">${esc(cat.label)} 템플릿</text>
    </svg>`;
  }
  function thumbHtml(s, cls = "thumb") {
    const t = thumbOf(s);
    const fallback = encodeURIComponent(coverSvg(s));
    const img = t
      ? `<img src="${esc(t)}" alt="${esc(s.name)} 대표 이미지" loading="lazy" onerror="this.onerror=null;this.src='data:image/svg+xml;charset=utf-8,${fallback}'">`
      : coverSvg(s);
    return `<a class="${cls}" href="${esc(s.url)}" target="_blank" rel="noopener" tabindex="-1">${img}<span class="domain">${esc(domain(s.url))}</span></a>`;
  }

  // ── 그림: 구성 와이어프레임(SVG) ───────────────────────
  function structSvg(x) {
    const steps = x.steps || [];
    const n = steps.length;
    const col = (i) => STEP_COLORS[i % STEP_COLORS.length];
    const T = (str, max = 10) => esc(String(str).length > max ? String(str).slice(0, max) + "…" : str);
    const font = `font-family="Pretendard Variable, Malgun Gothic, sans-serif"`;
    const pct = () => {
      const t = steps.map((s) => s.t || 100 / n), sum = t.reduce((a, b) => a + b, 0);
      return t.map((v) => v / sum);
    };
    if (x.format === "blog") { // 세로 문서
      const h = 30 + n * 30;
      let y = 22, out = `<rect x="80" y="6" width="220" height="${h}" rx="10" fill="#fff" stroke="#d6cfc2"/>`;
      steps.forEach((s, i) => {
        const bh = i === 0 ? 18 : 22;
        out += `<rect x="96" y="${y}" width="${i === 0 ? 150 : 188}" height="${bh}" rx="5" fill="${col(i)}"/>
          <text x="104" y="${y + bh / 2 + 4}" font-size="11" font-weight="700" ${font} fill="#1c1917">${i + 1}. ${T(s.label, 14)}</text>`;
        if (i > 0) out += `<rect x="96" y="${y + bh + 3}" width="${120 + (i * 23) % 60}" height="3" rx="1.5" fill="#e7e0d5"/>`;
        y += bh + 8;
      });
      return `<svg viewBox="0 0 380 ${h + 12}" xmlns="http://www.w3.org/2000/svg">${out}</svg>`;
    }
    if (x.format === "longform") { // 16:9 화면 + 타임라인
      const p = pct(); let xx = 20, out = `<rect x="90" y="8" width="200" height="112" rx="8" fill="#1c1917"/><polygon points="180,48 180,80 208,64" fill="#fff" opacity=".9"/>`;
      steps.forEach((s, i) => {
        const w = 340 * p[i];
        out += `<rect x="${xx}" y="136" width="${w - 2}" height="22" rx="4" fill="${col(i)}"/>`;
        out += `<text x="${xx + 4}" y="${i % 2 ? 186 : 172}" font-size="10.5" font-weight="700" ${font} fill="currentColor">${T(s.label, 8)}</text>`;
        if (s.t) out += `<text x="${xx + 4}" y="151" font-size="9.5" ${font} fill="#1c1917">${s.t}%</text>`;
        xx += w;
      });
      return `<svg viewBox="0 0 380 192" xmlns="http://www.w3.org/2000/svg" style="color:var(--ink)">${out}</svg>`;
    }
    if (x.format === "shortform") { // 9:16 폰 + 세로 구간
      const p = pct(); let yy = 18, out = `<rect x="40" y="6" width="110" height="196" rx="16" fill="#1c1917"/><rect x="48" y="16" width="94" height="176" rx="10" fill="#2b2924"/>`;
      steps.forEach((s, i) => {
        const hh = 172 * p[i];
        out += `<rect x="50" y="${yy}" width="90" height="${hh - 2}" rx="4" fill="${col(i)}"/>
          <line x1="142" y1="${yy + hh / 2}" x2="170" y2="${yy + hh / 2}" stroke="${col(i)}" stroke-width="2"/>
          <text x="176" y="${yy + hh / 2 + 4}" font-size="12" font-weight="700" ${font} fill="currentColor">${T(s.label, 12)}${s.t ? ` · ${s.t}%` : ""}</text>`;
        yy += hh;
      });
      return `<svg viewBox="0 0 380 210" xmlns="http://www.w3.org/2000/svg" style="color:var(--ink)">${out}</svg>`;
    }
    if (x.format === "carousel") { // 정사각 슬라이드 줄
      const w = Math.min(66, 340 / n - 6); let out = "";
      steps.forEach((s, i) => {
        const xx = 20 + i * (w + 6);
        out += `<rect x="${xx}" y="40" width="${w}" height="${w * 1.25}" rx="6" fill="${col(i)}"/>
          <text x="${xx + 6}" y="58" font-size="11" font-weight="800" ${font} fill="#1c1917">${i + 1}</text>
          <text x="${xx + 6}" y="${48 + w * 1.25 + 16}" font-size="10" font-weight="700" ${font} fill="currentColor">${T(s.label, 6)}</text>`;
      });
      out += `<text x="${20 + n * (w + 6)}" y="${40 + w * .7}" font-size="18" fill="currentColor">→</text>`;
      return `<svg viewBox="0 0 380 ${80 + w * 1.25}" xmlns="http://www.w3.org/2000/svg" style="color:var(--ink)">${out}</svg>`;
    }
    if (x.format === "threads") { // 이어지는 글
      let out = "", y = 10;
      steps.forEach((s, i) => {
        out += `<circle cx="40" cy="${y + 14}" r="12" fill="${col(i)}"/>${i < n - 1 ? `<line x1="40" y1="${y + 28}" x2="40" y2="${y + 46}" stroke="#d6cfc2" stroke-width="2"/>` : ""}
          <rect x="62" y="${y}" width="290" height="34" rx="8" fill="#fff" stroke="#d6cfc2"/>
          <text x="74" y="${y + 21}" font-size="12" font-weight="700" ${font} fill="#1c1917">${T(s.label, 12)}</text>
          <text x="180" y="${y + 21}" font-size="10.5" ${font} fill="#8a847b">${T(s.detail, 16)}</text>`;
        y += 46;
      });
      return `<svg viewBox="0 0 380 ${y}" xmlns="http://www.w3.org/2000/svg">${out}</svg>`;
    }
    if (x.format === "homepage") { // 브라우저 창 + 위에서 아래로 쌓이는 섹션
      const rowH = 22, h = 34 + n * (rowH + 5) + 8;
      let out = `<rect x="60" y="4" width="260" height="${h}" rx="10" fill="#fff" stroke="#d6cfc2"/>
        <rect x="60" y="4" width="260" height="20" rx="10" fill="#efe9df"/><rect x="60" y="16" width="260" height="8" fill="#efe9df"/>
        <circle cx="74" cy="14" r="3.5" fill="#E5989B"/><circle cx="85" cy="14" r="3.5" fill="#F6BD60"/><circle cx="96" cy="14" r="3.5" fill="#90BE6D"/>
        <rect x="110" y="9" width="150" height="10" rx="5" fill="#fff"/>`;
      steps.forEach((s, i) => {
        const y = 30 + i * (rowH + 5), hero = i === 0 || /히어로|hero/i.test(s.label);
        const hh = hero ? rowH + 2 : rowH;
        out += `<rect x="72" y="${y}" width="236" height="${hh}" rx="5" fill="${col(i)}" opacity="${hero ? 1 : .85}"/>
          <text x="80" y="${y + hh / 2 + 4}" font-size="11" font-weight="700" ${font} fill="#1c1917">${i + 1}. ${T(s.label, 18)}</text>`;
      });
      return `<svg viewBox="0 0 380 ${h + 10}" xmlns="http://www.w3.org/2000/svg">${out}</svg>`;
    }
    // facebook: 광고 카드
    let out =`<rect x="70" y="6" width="240" height="${60 + n * 26}" rx="10" fill="#fff" stroke="#d6cfc2"/>
      <circle cx="92" cy="26" r="10" fill="#1877F2"/><rect x="108" y="20" width="80" height="6" rx="3" fill="#d6cfc2"/><rect x="108" y="30" width="50" height="4" rx="2" fill="#e7e0d5"/>`;
    steps.forEach((s, i) => {
      out += `<rect x="84" y="${46 + i * 26}" width="212" height="20" rx="4" fill="${col(i)}"/>
        <text x="92" y="${60 + i * 26}" font-size="11" font-weight="700" ${font} fill="#1c1917">${T(s.label, 20)}</text>`;
    });
    return `<svg viewBox="0 0 380 ${70 + n * 26}" xmlns="http://www.w3.org/2000/svg">${out}</svg>`;
  }

  // ── 카드 ────────────────────────────────────────────────
  const inBox = (type, id) => box.some((b) => b.type === type && b.id === id);
  function freeBadge(f) {
    if (!f) return "";
    return `<span class="badge ${f === "무료" ? "free" : f === "유료" ? "paid" : ""}">${esc(f)}</span>`;
  }
  function siteCard(s, isNew) {
    const cat = TL.categories[s.category] || { label: s.category, icon: "🔗" };
    const fm = (s.formats || []).map((f) => TL.formats[f]).filter(Boolean).join(" · ");
    const ai = s.found_via && s.found_via !== "웹검색" ? `<span class="badge ai">${esc(s.found_via)}</span>` : "";
    return `<article class="card ${isNew ? "is-new" : ""}" data-id="${esc(s.id)}">
      ${thumbHtml(s)}
      <div class="card-body">
        <div class="card-top">${isNew ? `<span class="badge new">NEW</span>` : ""}<span class="badge">${cat.icon} ${esc(cat.label)}</span>${freeBadge(s.free)}${ai}</div>
        <h3><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.name)}</a></h3>
        <p>${esc(s.desc)}</p>
        <a class="link" href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.url)}</a>
        ${fm ? `<div class="hint" style="margin:0">쓰는 곳: ${esc(fm)}</div>` : ""}
        <div class="row">
          <button class="btn ${inBox("site", s.id) ? "on" : ""}" data-collect="${esc(s.id)}">${inBox("site", s.id) ? "★ 담음" : "☆ 담기"}</button>
          <button class="btn" data-detail="${esc(s.id)}">자세히</button>
          <a class="btn primary" href="${esc(s.url)}" target="_blank" rel="noopener">열기 ↗</a>
        </div>
      </div>
    </article>`;
  }
  function structCard(x) {
    const steps = x.steps.map((s, i) => `<li style="--c:${STEP_COLORS[i % STEP_COLORS.length]}"><b>${esc(s.label)}</b>${s.t ? `<em>${s.t}%</em>` : ""}${s.detail ? ` — <span>${esc(s.detail)}</span>` : ""}</li>`).join("");
    const ai = x.found_via ? ` <span class="badge ai">${esc(x.found_via)}</span>` : "";
    return `<article class="scard" data-sid="${esc(x.id)}">
      <div class="pic">${structSvg(x)}</div>
      <div class="sbody">
        <div class="card-top"><span class="badge">${FMT_ICON[x.format] || ""} ${esc(TL.formats[x.format] || x.format)}</span>${ai}</div>
        <h3>${esc(x.name)}</h3>
        <div class="for">${esc(x.for || "")}</div>
        <ol>${steps}</ol>
        ${x.tip ? `<div class="tip">💡 ${esc(x.tip)}</div>` : ""}
        <div class="row">
          <button class="btn" data-scopy="${esc(x.id)}">구성 복사</button>
          <button class="btn ${inBox("structure", x.id) ? "on" : ""}" data-scollect="${esc(x.id)}">${inBox("structure", x.id) ? "★ 담음" : "☆ 담기"}</button>
          ${x.source_url ? `<a class="btn" href="${esc(x.source_url)}" target="_blank" rel="noopener">참고 링크 ↗</a>` : ""}
        </div>
      </div>
    </article>`;
  }

  // ── 템플릿 사이트 화면 ─────────────────────────────────
  function matches(s) {
    if (st.fmt && !(s.formats || []).includes(st.fmt)) return false;
    if (st.cat && s.category !== st.cat) return false;
    if (st.free && s.free !== st.free) return false;
    if (st.q) {
      const hay = [s.name, s.desc, s.url, s.category, (TL.categories[s.category] || {}).label, ...(s.formats || []).map((f) => TL.formats[f])].join(" ").toLowerCase();
      return st.q.toLowerCase().split(/\s+/).every((w) => hay.includes(w));
    }
    return true;
  }
  function renderFilters() {
    const sites = allSites();
    $("#formats").innerHTML = `<button class="qbtn ${st.fmt ? "" : "is-on"}" data-fmt="">전체 <small>${sites.length}</small></button>` +
      Object.entries(TL.formats).map(([k, v]) => `<button class="qbtn ${st.fmt === k ? "is-on" : ""}" data-fmt="${k}">${FMT_ICON[k]} ${v} <small>${sites.filter((s) => (s.formats || []).includes(k)).length}</small></button>`).join("");
    const pool = sites.filter((s) => !st.fmt || (s.formats || []).includes(st.fmt));
    $("#cats").innerHTML = Object.entries(TL.categories).map(([k, v]) => {
      const n = pool.filter((s) => s.category === k).length;
      return n ? `<button class="area ${st.cat === k ? "is-on" : ""}" data-cat="${k}">${v.icon} ${v.label} <span class="n">${n}</span></button>` : "";
    }).join("");
    $("#frees").innerHTML = ["", "무료", "부분무료", "유료"].map((f) => `<button class="${st.free === f ? "is-on" : ""}" data-free="${f}">${f || "전체"}</button>`).join("");
  }
  function renderGrid() {
    const ids = newIds();
    const list = allSites().filter(matches);
    $("#grid").innerHTML = list.map((s) => siteCard(s, ids.has(s.id))).join("");
    $("#empty").hidden = list.length > 0;
    $("#count").textContent = `${list.length}곳`;
    $("#stat-sites").textContent = allSites().length;
    $("#stat-structs").textContent = structures.length;
  }
  function renderSites() { renderFilters(); renderGrid(); }

  // ── 구성 화면 ──────────────────────────────────────────
  function renderStructures() {
    $("#sformats").innerHTML = `<button class="qbtn ${st.sfmt ? "" : "is-on"}" data-sfmt="">전체 <small>${structures.length}</small></button>` +
      Object.entries(TL.formats).map(([k, v]) => {
        const n = structures.filter((x) => x.format === k).length;
        return n ? `<button class="qbtn ${st.sfmt === k ? "is-on" : ""}" data-sfmt="${k}">${FMT_ICON[k]} ${v} <small>${n}</small></button>` : "";
      }).join("");
    $("#sgrid").innerHTML = structures.filter((x) => !st.sfmt || x.format === st.sfmt).map(structCard).join("");
  }
  function structText(x) {
    return `[${TL.formats[x.format] || x.format}] ${x.name}${x.for ? ` — ${x.for}` : ""}\n` +
      x.steps.map((s, i) => `${i + 1}. ${s.label}${s.t ? ` (${s.t}%)` : ""}${s.detail ? `: ${s.detail}` : ""}`).join("\n") +
      (x.tip ? `\n팁: ${x.tip}` : "") + (x.source_url ? `\n참고: ${x.source_url}` : "");
  }

  // ── 새로 들어온 ────────────────────────────────────────
  let remaining = null;
  function renderBatches() {
    const ids = newIds();
    $("#batches").innerHTML = batches.length
      ? batches.map((b) => `<div class="batch"><div class="batch-head"><h3>${esc(b.label)}</h3><span>${b.items.length}곳 · ${esc(b.source || "")}</span></div>
          <div class="grid">${b.items.map((s) => siteCard(s, ids.has(s.id))).join("")}</div></div>`).join("")
      : `<p class="empty">아직 업데이트를 누르지 않았어요. 위쪽 <b>⟳ 업데이트</b>를 눌러 보세요.</p>`;
    const left = remaining ?? TL.pool.filter((s) => !seen.has(s.id)).length;
    $("#remain").textContent = left > 0 ? `남은 후보 ${left}곳` : "후보를 다 봤어요 — 제미나이·메타AI로 새로 수집해 data/inbox/ 에 넣으면 또 나와요";
    $("#new-dot").hidden = !batches.length || store.get("tl_new_viewed", "") === batches[0]?.at;
  }

  async function doUpdate() {
    const btns = [$("#update"), $("#update2")];
    btns.forEach((b) => { b.disabled = true; b.classList.add("loading"); });
    let items = [], thumbs = {}, source = "";
    try {
      if (ONLINE) {
        const r = await fetch(`api/update?n=6&seen=${encodeURIComponent([...seen, ...allSites().map((s) => s.id)].join(","))}`, { cache: "no-store" });
        if (!r.ok) throw new Error(r.status);
        const j = await r.json();
        items = j.items || []; thumbs = j.thumbs || {}; remaining = j.remaining;
        if (Array.isArray(j.structures) && j.structures.length > structures.length) {
          const before = structures.length; structures = j.structures; renderStructures();
          toast(`새 구성 ${structures.length - before}개도 들어왔어요`);
        }
        source = "서버 · 실시간 이미지";
      } else throw new Error("offline");
    } catch {
      const known = new Set(allSites().map((s) => s.id));
      const fresh = TL.pool.filter((s) => !seen.has(s.id) && !known.has(s.id));
      items = fresh.slice(0, 6); remaining = fresh.length - items.length;
      source = "data.js 후보";
    }
    btns.forEach((b) => { b.disabled = false; b.classList.remove("loading"); });
    if (!items.length) { toast("새 후보가 없어요. 수집 방법 탭을 참고해 새로 모아 주세요."); setView("new"); renderBatches(); return; }
    Object.assign(extraThumbs, thumbs); store.set("tl_thumbs", extraThumbs);
    items.forEach((s) => seen.add(s.id));
    const now = new Date();
    batches.unshift({ label: `${now.getMonth() + 1}월 ${now.getDate()}일 ${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")} · ${batches.length + 1}회차`, at: now.toISOString(), source, items });
    store.set("tl_batches", batches); store.set("tl_seen", [...seen]);
    renderSites(); setView("new"); renderBatches();
    toast(`새 템플릿 자료 ${items.length}곳이 들어왔어요`);
  }

  // ── 보관함 ─────────────────────────────────────────────
  function findSite(id) { return allSites().find((s) => s.id === id) || TL.pool.find((s) => s.id === id); }
  function toggleBox(type, id) {
    const i = box.findIndex((b) => b.type === type && b.id === id);
    if (i >= 0) { box.splice(i, 1); toast("보관함에서 뺐어요"); }
    else {
      const item = type === "site" ? findSite(id) : structures.find((x) => x.id === id);
      if (!item) return;
      box.unshift({ type, id, item, at: new Date().toISOString() }); toast("보관함에 담았어요 ★");
    }
    store.set("tl_box", box); syncBox(); renderAll();
  }
  async function syncBox() {
    if (!ONLINE) return;
    try { await fetch("api/collect", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ items: box }) }); } catch { /* 정적 서버면 무시 */ }
  }
  function renderBox() {
    $("#box-num").textContent = box.length;
    $("#box-num").classList.toggle("has", box.length > 0);
    $("#box-grid").innerHTML = box.map((b) => (b.type === "site" ? siteCard(b.item) : structCard(b.item))).join("");
    $("#box-grid").classList.toggle("sgrid", false);
    $("#box-empty").hidden = box.length > 0;
  }
  function boxMarkdown() {
    const sites = box.filter((b) => b.type === "site").map((b) => `- [${b.item.name}](${b.item.url}) — ${b.item.desc}`);
    const ss = box.filter((b) => b.type === "structure").map((b) => "```\n" + structText(b.item) + "\n```");
    return `# 템플릿 보관함 (${new Date().toLocaleDateString("ko-KR")})\n\n## 사이트\n${sites.join("\n") || "-"}\n\n## 구성\n${ss.join("\n\n") || "-"}\n`;
  }

  // ── 상세 패널 ──────────────────────────────────────────
  function openDetail(id) {
    const s = findSite(id); if (!s) return;
    const cat = TL.categories[s.category] || { label: s.category, icon: "🔗" };
    const related = structures.filter((x) => (s.formats || []).includes(x.format)).slice(0, 4);
    const t = thumbOf(s);
    $("#detail").innerHTML = `
      <div class="d-img">${t ? `<img src="${esc(t)}" alt="" onerror="this.replaceWith(document.createRange().createContextualFragment(decodeURIComponent('${encodeURIComponent(coverSvg(s))}')))">` : coverSvg(s)}</div>
      <div class="card-top"><span class="badge">${cat.icon} ${esc(cat.label)}</span>${freeBadge(s.free)}<span class="badge ai">${esc(s.found_via || "")}</span></div>
      <h2>${esc(s.name)}</h2>
      <p>${esc(s.desc)}</p>
      <div class="d-sec"><h4>링크</h4><div class="cmd"><code>${esc(s.url)}</code><button class="copy" data-copy="${esc(s.url)}">복사</button></div></div>
      <div class="d-sec"><h4>쓰는 곳</h4><p>${(s.formats || []).map((f) => `${FMT_ICON[f] || ""} ${esc(TL.formats[f] || f)}`).join(" · ")}</p></div>
      ${s.found_from ? `<div class="d-sec"><h4>어디서 찾았나</h4><p>${esc(s.found_from)}</p></div>` : ""}
      ${related.length ? `<div class="d-sec"><h4>같이 보면 좋은 구성</h4><div class="new-actions">${related.map((x) => `<button class="btn" data-goto-struct="${esc(x.format)}">${FMT_ICON[x.format]} ${esc(x.name)}</button>`).join("")}</div></div>` : ""}
      <div class="d-links">
        <a class="btn primary" href="${esc(s.url)}" target="_blank" rel="noopener">사이트 열기 ↗</a>
        <button class="btn ${inBox("site", s.id) ? "on" : ""}" data-collect="${esc(s.id)}">${inBox("site", s.id) ? "★ 담음" : "☆ 보관함에 담기"}</button>
      </div>`;
    $("#sheet").hidden = false;
  }
  const closeDetail = () => { $("#sheet").hidden = true; };

  // ── 공통 ───────────────────────────────────────────────
  function setView(v) {
    $$(".tab").forEach((t) => t.classList.toggle("is-on", t.dataset.view === v));
    $$(".view").forEach((s) => s.classList.toggle("is-on", s.id === `view-${v}`));
    if (v === "new" && batches[0]) { store.set("tl_new_viewed", batches[0].at); $("#new-dot").hidden = true; }
    history.replaceState(null, "", `#${v}`);
    window.scrollTo({ top: 0 });
  }
  let toastTimer;
  function toast(msg) {
    const t = $("#toast"); t.textContent = msg; t.classList.add("show");
    clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove("show"), 2200);
  }
  async function copy(text, msg = "복사했어요") {
    try { await navigator.clipboard.writeText(text); }
    catch { const ta = document.createElement("textarea"); ta.value = text; document.body.append(ta); ta.select(); document.execCommand("copy"); ta.remove(); }
    toast(msg);
  }
  function renderAll() { renderSites(); renderStructures(); renderBatches(); renderBox(); if (!$("#sheet").hidden) { const id = $("#detail [data-collect]")?.dataset.collect; if (id) openDetail(id); } }

  document.addEventListener("click", (e) => {
    const el = e.target.closest("button, [data-close]");
    if (!el) return;
    const d = el.dataset;
    if (d.view) setView(d.view);
    else if ("fmt" in d) { st.fmt = d.fmt; st.cat = ""; renderSites(); }
    else if ("cat" in d) { st.cat = st.cat === d.cat ? "" : d.cat; renderSites(); }
    else if ("free" in d) { st.free = d.free; renderSites(); }
    else if ("sfmt" in d) { st.sfmt = d.sfmt; renderStructures(); }
    else if (d.collect) toggleBox("site", d.collect);
    else if (d.scollect) toggleBox("structure", d.scollect);
    else if (d.scopy) copy(structText(structures.find((x) => x.id === d.scopy)), "구성을 복사했어요");
    else if (d.detail) openDetail(d.detail);
    else if (d.gotoStruct) { closeDetail(); st.sfmt = d.gotoStruct; renderStructures(); setView("structures"); }
    else if (d.copy) copy(d.copy);
    else if ("close" in d) closeDetail();
  });
  $("#update").addEventListener("click", doUpdate);
  $("#update2").addEventListener("click", doUpdate);
  $("#q").addEventListener("input", (e) => { st.q = e.target.value.trim(); renderGrid(); });
  $("#box-copy").addEventListener("click", () => copy(box.map((b) => b.type === "site" ? b.item.url : b.item.source_url).filter(Boolean).join("\n"), "링크를 복사했어요"));
  $("#box-md").addEventListener("click", () => copy(boxMarkdown(), "마크다운으로 복사했어요"));
  $("#box-json").addEventListener("click", () => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify({ exported_at: new Date().toISOString(), items: box }, null, 1)], { type: "application/json" }));
    a.download = `templitselec-보관함-${new Date().toISOString().slice(0, 10)}.json`; a.click();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeDetail();
    if (e.key === "/" && document.activeElement.tagName !== "INPUT") { e.preventDefault(); setView("sites"); $("#q").focus(); }
  });

  $("#built").textContent = TL.built_at || "";
  renderAll();
  const start = location.hash.slice(1);
  if (["sites", "structures", "new", "box", "how"].includes(start)) setView(start);
})();
