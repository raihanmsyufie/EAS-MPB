/* Engine panduan web Regi v1.3 (tambah layer stem dan vline untuk ACF dan plot deret waktu, default pemisah dari K.sep). v1.2 (tambah blok sim, halaman cetak A5). Isi diambil dari window.KONTEN (konten.js).
   Tambahan v1.1: blok jalur (Kertas/Kalkulator/Excel/SPSS), output SPSS, tombol kalkulator, lembar jawaban, grafik umum. */
{
  const K = window.KONTEN;
  const $ = (s, el = document) => el.querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const simpan = {
    get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* tanpa storage */ } },
  };
  const KUNCI = "panduan-" + (K.kode || "x");
  let selesai = new Set(simpan.get(KUNCI + "-selesai", []));
  let sep = simpan.get(KUNCI + "-sep", K.sep || ",");
  let jalurPilih = simpan.get(KUNCI + "-jalur", "");
  let modeRumus = false;

  const LANGKAH = [];
  K.babak.forEach((b) => b.langkah.forEach((l, li) => LANGKAH.push(Object.assign(l, { babak: b, no: b.nomor ? b.nomor + "." + (li + 1) : "" }))));
  const cari = (id) => LANGKAH.find((l) => l.id === id) || LANGKAH[0];

  const angka = (x, d = 3) => (x < 0 ? "−" : "") + Math.abs(x).toFixed(d).replace(".", ",");
  const persen = (x, d = 3) => angka(x * 100, d) + "%";
  window.FMT = { angka, persen };

  function fmtRumus(f) { return sep === ";" ? f.replace(/,/g, ";") : f; }

  function blokSheet(b) {
    const kol = b.kol;
    let h = `<div class="buku">`;
    if (b.judul) h += `<div class="lbl" style="margin:10px 0 0">${b.judul}</div>`;
    h += `<div class="bar-f"><div class="nm">&nbsp;</div><div class="fx">fx</div><div class="rm"></div></div><div class="ket-sel"></div>`;
    h += `<div class="grid"><table><thead><tr><th class="rn"></th>${kol.map((c) => `<th>${c}</th>`).join("")}</tr></thead><tbody>`;
    b.baris.forEach((r) => {
      if (r === "gap" || r[0] === "gap") {
        h += `<tr class="celah"><th class="rn">⋮</th>${kol.map(() => `<td>⋮</td>`).join("")}</tr>`;
        return;
      }
      h += `<tr><th class="rn">${r[0]}</th>`;
      kol.forEach((c, i) => {
        let s = r[i + 1];
        if (s === undefined || s === null || s === "") { h += "<td></td>"; return; }
        if (typeof s !== "object") s = { v: s };
        const teks = typeof s.v === "string" && !/^[−\-]?[\d.,]+%?$/.test(s.v);
        const kls = [s.f ? "f" : "", s.b ? "b" : "", s.hl ? "hl" : "", s.d ? "tarik" : "", teks || s.tx ? "tx" : ""].join(" ");
        const isi = s.v === undefined ? "" : s.v;
        h += `<td class="${kls}" data-a="${c}${r[0]}" ${s.f ? `data-f="${esc(s.f)}"` : ""} ${s.k ? `data-k="${esc(s.k)}"` : ""} data-v="${esc(isi)}">${esc(modeRumus && s.f ? fmtRumus(s.f) : isi)}</td>`;
      });
      h += "</tr>";
    });
    h += "</tbody></table></div>";
    if (b.tabs) h += `<div class="tab-sheet">${b.tabs.map((t) => `<span class="${t === b.aktif ? "aktif" : ""}">${esc(t)}</span>`).join("")}</div>`;
    if (b.cat) h += `<div class="cat">${b.cat}</div>`;
    return h + "</div>";
  }

  function blokDialog(b) {
    let n = 0;
    const alasan = [];
    let h = `<div class="dialog"><div class="jd"><span>${esc(b.judul)}</span><span>✕</span></div>`;
    if (b.path) h += `<div class="path">Dibuka lewat <code>${esc(b.path)}</code></div>`;
    h += `<div class="bd">`;
    b.baris.forEach((r) => {
      if (r.seksi) { h += `<div class="seksi">${esc(r.seksi)}</div>`; return; }
      let nm = "";
      if (r.a) { n++; nm = `<span class="nmr">${n}</span>`; alasan.push(r.a); }
      let isi;
      if (r.cek !== undefined) isi = `<span class="cek"><i class="${r.cek ? "on" : ""}">${r.cek ? "✓" : ""}</i>${esc(r.l)}</span>`;
      else if (r.radio) isi = `<span class="cek">${r.radio.map((o) => `<i class="radio ${o === r.v ? "on" : ""}">${o === r.v ? "•" : ""}</i>${esc(o)}`).join("&nbsp;&nbsp;")}</span>`;
      else if (r.daftar) isi = `<div class="daftar">${r.daftar.map((x) => `<div>${esc(fmtRumus(x))}</div>`).join("")}</div>`;
      else isi = `<div class="kotak">${esc(r.v)}</div>`;
      const label = r.cek !== undefined ? "" : esc(r.l);
      h += `<div class="br">${nm || "<span></span>"}<span>${label}</span>${isi}</div>`;
    });
    h += `</div><div class="tombol">${(b.tombol || ["OK", "Cancel"]).map((t, i) => `<span class="${i === 0 ? "utama" : ""}">${esc(t)}</span>`).join("")}</div></div>`;
    if (alasan.length) h += `<ol class="alasan">${alasan.map((a, i) => `<li><span class="nmr-b">${i + 1}</span><span>${a}</span></li>`).join("")}</ol>`;
    return h;
  }

  function blokTabel(b) {
    const kiri = new Set(b.kiri || []);
    let h = b.judul ? `<div class="lbl">${b.judul}</div>` : "";
    h += `<div class="gulir"><table class="t"><thead><tr>${b.head.map((x) => `<th>${x}</th>`).join("")}</tr></thead><tbody>`;
    b.rows.forEach((r, i) => {
      h += `<tr class="${(b.sorot || []).includes(i) ? "sorot" : ""}">${r.map((c, j) => `<td class="${kiri.has(j) ? "kiri" : ""}">${c}</td>`).join("")}</tr>`;
    });
    return h + "</tbody></table></div>";
  }

  function blokUji(b) {
    let h = `<div class="kartu">${b.judul ? `<div class="jdl">${b.judul}</div>` : ""}<div class="uji-grid">`;
    b.baris.forEach(([k, v]) => { h += `<div class="k">${k}</div><div class="v">${v}</div>`; });
    return h + "</div></div>";
  }

  function blokLatihan(b) {
    let h = `<div class="kartu"><div class="jdl">${b.judul || "Coba dulu"}</div>`;
    b.soal.forEach((s, i) => {
      h += `<div class="soal" data-k="${s.k}" data-tol="${s.tol || 0.001}" data-jw="${esc(s.jw || "")}"><div class="j">${i + 1}. ${s.q}</div>
        <div class="baris"><input inputmode="decimal" aria-label="Jawaban soal ${i + 1}" placeholder="jawaban${s.unit ? " (" + s.unit + ")" : ""}"><button class="tbl alt" data-cek>Cek</button></div><div class="hasil-cek" aria-live="polite"></div></div>`;
    });
    return h + "</div>";
  }

  function blokSim(b) {
    let h = `<div class="kartu sim" data-sim><div class="jdl">${b.judul || "Simulasi"}</div><div class="skor">Benar <b>0</b> dari ${b.soal.length} soal · sudah dicek <span>0</span></div>`;
    b.soal.forEach((s, i) => {
      const tk = s.tipe === "teks";
      h += `<div class="soal" data-tipe="${tk ? "teks" : "angka"}" data-k="${tk ? "" : s.k}" data-tol="${s.tol || 0.001}" data-terima="${esc(JSON.stringify(s.terima || []))}" data-kunci="${esc(s.kunci || "")}" data-jw="${esc(s.jw || "")}"><div class="j">${(b.mulai || 1) + i}. ${s.q}</div>
        <div class="baris"><input ${tk ? 'class="lebar"' : 'inputmode="decimal"'} aria-label="Jawaban soal ${(b.mulai || 1) + i}" placeholder="${tk ? "ketik jawaban singkat" : "angka"}${s.unit ? " (" + s.unit + ")" : ""}"><button class="tbl alt" data-cek>Cek</button></div><div class="hasil-cek" aria-live="polite"></div></div>`;
    });
    return h + "</div>";
  }

  function blokRumus(b) {
    let h = `<div class="kartu">${b.judul ? `<div class="jdl">${b.judul}</div>` : ""}<div class="rumus">\\[${b.tex}\\]</div>`;
    if (b.ket) h += `<div class="lbl" style="margin-top:6px">Keterangan</div><ul class="ket">${b.ket.map(([s, a]) => `<li>\\(${s}\\) = ${a}</li>`).join("")}</ul>`;
    return h + "</div>";
  }

  // output SPSS tiruan. sel: string atau {v, c: colspan, r: rowspan, l: rata kiri}
  function sel(x, tag, lab) {
    if (x === null) return "";
    if (typeof x !== "object") x = { v: x };
    const at = (x.c ? ` colspan="${x.c}"` : "") + (x.r ? ` rowspan="${x.r}"` : "");
    const kls = [x.l || lab ? "kiri" : "", x.hl ? "hl" : ""].join(" ");
    return `<${tag}${at} class="${kls}">${x.v}</${tag}>`;
  }
  function blokSpss(b) {
    const lab = b.lab || 1;
    let h = `<div class="spss"><div class="sp-jd">${b.judul}</div><div class="gulir"><table><thead>`;
    (b.head || []).forEach((r) => { h += `<tr>${r.map((x) => sel(x, "th")).join("")}</tr>`; });
    h += "</thead><tbody>";
    const penuh = Math.max(...b.rows.map((r) => r.length));
    b.rows.forEach((r) => { const lb = Math.max(0, lab - (penuh - r.length)); h += `<tr>${r.map((x, j) => sel(x, j < lb ? "th" : "td", j < lb)).join("")}</tr>`; });
    h += "</tbody></table></div>";
    if (b.cat) h += `<div class="sp-cat">${b.cat}</div>`;
    h += "</div>";
    if (b.baca) h += `<ol class="alasan">${b.baca.map((a, i) => `<li><span class="nmr-b">${i + 1}</span><span>${a}</span></li>`).join("")}</ol>`;
    return h;
  }

  // urutan tombol kalkulator
  function tombol(k) {
    const kls = /^SHIFT$/.test(k) ? "shift" : /^ALPHA$/.test(k) ? "alpha" : /^[0-9.]$/.test(k) ? "angka" : "";
    return `<kbd class="${kls}">${esc(k)}</kbd>`;
  }
  function blokKalk(b) {
    let h = `<div class="kalk"><div class="kalk-jd">${esc(b.model || "fx-350ES PLUS")}${b.judul ? " · " + b.judul : ""}</div><ol>`;
    b.langkah.forEach((l) => {
      h += `<li><div class="keys">${(l.k || []).map((x) => (Array.isArray(x) ? `<span class="ketik">${esc(x[0])}</span>` : tombol(x))).join("")}</div><div class="kk">${l.ket || ""}${l.layar ? `<span class="layar">${esc(l.layar)}</span>` : ""}</div></li>`;
    });
    h += "</ol>";
    if (b.cat) h += `<div class="kalk-cat">${b.cat}</div>`;
    return h + "</div>";
  }

  // lembar jawaban bergaris
  const blokKertas = (b) => `<div class="kertas"><div class="kt-jd">${b.judul || "Di lembar jawaban"}</div><div class="kt-isi">${b.html}</div></div>`;

  // jalur media
  function blokJalur(b) {
    const nama = b.tab.map((t) => t.nama);
    const aktif = nama.includes(jalurPilih) ? jalurPilih : nama[0];
    let h = `<div class="jalur"><div class="jl-tab" role="tablist">${nama.map((n) => `<button role="tab" data-jl="${esc(n)}" aria-selected="${n === aktif}" class="${n === aktif ? "aktif" : ""}">${esc(n)}</button>`).join("")}</div>`;
    b.tab.forEach((t) => { h += `<div class="jl-isi" data-jlp="${esc(t.nama)}" ${t.nama === aktif ? "" : "hidden"}>${t.blok.map((x) => RENDER[x.t](x)).join("")}</div>`; });
    return h + "</div>";
  }

  const RENDER = {
    teks: (b) => b.html,
    kartu: (b) => `<div class="kartu ${b.kelas || ""}">${b.judul ? `<div class="jdl">${b.judul}</div>` : ""}${b.html}</div>`,
    sheet: blokSheet,
    dialog: blokDialog,
    tabel: blokTabel,
    uji: blokUji,
    latihan: blokLatihan,
    sim: blokSim,
    rumus: blokRumus,
    spss: blokSpss,
    kalk: blokKalk,
    kertas: blokKertas,
    jalur: blokJalur,
    alur: (b) => `<div class="alur">${b.item.map((x) => `<div><b>${x.b}</b>${x.isi}${x.small ? `<small>${x.small}</small>` : ""}</div>`).join("")}</div>`,
    grafik: (b) => `<div class="kartu"><div class="jdl">${b.judul}</div><div class="legenda">${(b.cfg.leg || []).map(([c, t]) => `<span><i style="background:${c}"></i>${t}</span>`).join("")}</div><div class="fig" style="height:${b.tinggi || 380}px" data-cfg="${esc(JSON.stringify(b.cfg))}"><svg></svg></div>${b.cat ? `<div class="j" style="margin-top:10px">${b.cat}</div>` : ""}</div>`,
  };

  // ---------- grafik umum ----------
  function plot(svg, cfg) {
    const w = svg.clientWidth || svg.parentNode.clientWidth, hh = svg.clientHeight || svg.parentNode.clientHeight;
    if (!w) return;
    const m = { l: 58, r: 24, t: 14, b: 48 };
    const sx = (x) => m.l + ((x - cfg.x[0]) / (cfg.x[1] - cfg.x[0])) * (w - m.l - m.r);
    const sy = (y) => hh - m.b - ((y - cfg.y[0]) / (cfg.y[1] - cfg.y[0])) * (hh - m.t - m.b);
    const fx = (v) => angka(v, cfg.dx ?? 1), fy = (v) => angka(v, cfg.dy ?? 1);
    let s = "";
    const nt = w < 520 ? 4 : 6;
    for (let i = 0; i <= nt; i++) {
      const yv = cfg.y[0] + (i * (cfg.y[1] - cfg.y[0])) / nt;
      s += `<line x1="${m.l}" x2="${w - m.r}" y1="${sy(yv)}" y2="${sy(yv)}" stroke="var(--sf2)"/><text x="${m.l - 8}" y="${sy(yv) + 4}" text-anchor="end">${fy(yv)}</text>`;
      const xv = cfg.x[0] + (i * (cfg.x[1] - cfg.x[0])) / nt;
      s += `<text x="${sx(xv)}" y="${hh - m.b + 18}" text-anchor="middle">${fx(xv)}</text>`;
    }
    if (cfg.nol) {
      if (cfg.x[0] < 0 && cfg.x[1] > 0) s += `<line x1="${sx(0)}" x2="${sx(0)}" y1="${m.t}" y2="${hh - m.b}" stroke="var(--mu)" stroke-width="1"/>`;
      if (cfg.y[0] < 0 && cfg.y[1] > 0) s += `<line x1="${m.l}" x2="${w - m.r}" y1="${sy(0)}" y2="${sy(0)}" stroke="var(--mu)" stroke-width="1"/>`;
    }
    s += `<text x="${(m.l + w - m.r) / 2}" y="${hh - 8}" text-anchor="middle">${cfg.xl}</text>`;
    s += `<text transform="translate(14 ${(m.t + hh - m.b) / 2}) rotate(-90)" text-anchor="middle">${cfg.yl}</text>`;
    cfg.layer.forEach((L) => {
      if (L.type === "line") s += `<polyline fill="none" stroke="${L.color}" stroke-width="${L.width || 2}" ${L.dash ? `stroke-dasharray="${L.dash}"` : ""} points="${L.pts.map((p) => sx(p[0]) + "," + sy(p[1])).join(" ")}"/>`;
      if (L.type === "stem") L.pts.forEach((p) => { s += `<line x1="${sx(p[0])}" x2="${sx(p[0])}" y1="${sy(0)}" y2="${sy(p[1])}" stroke="${L.color}" stroke-width="${L.width || 3}"/>`; });
      if (L.type === "vline") s += `<line x1="${sx(L.x)}" x2="${sx(L.x)}" y1="${m.t}" y2="${hh - m.b}" stroke="${L.color}" stroke-dasharray="5 4" stroke-width="1.5"/>${L.label ? `<text class="lbl-t" x="${sx(L.x) + 6}" y="${m.t + 12}">${L.label}</text>` : ""}`;
      if (L.type === "pts") {
        L.pts.forEach((p) => {
          s += L.shape === "seg" ? `<path d="M${sx(p[0])},${sy(p[1]) - 6} L${sx(p[0]) + 6},${sy(p[1]) + 5} L${sx(p[0]) - 6},${sy(p[1]) + 5}Z" fill="${L.color}" stroke="var(--sf)" stroke-width="1.5"/>`
            : `<circle cx="${sx(p[0])}" cy="${sy(p[1])}" r="${L.r || 4.5}" fill="${L.color}" stroke="var(--sf)" stroke-width="1.5"/>`;
          if (p[2]) s += `<text class="lbl-t" x="${sx(p[0]) + (p[3] ?? 8)}" y="${sy(p[1]) + (p[4] ?? -7)}" text-anchor="${(p[3] ?? 8) < 0 ? "end" : "start"}">${p[2]}</text>`;
        });
      }
    });
    svg.innerHTML = s;
  }
  function gambarSemua(root) {
    root.querySelectorAll("[data-cfg]").forEach((fig) => {
      const cfg = JSON.parse(fig.dataset.cfg);
      const svg = fig.querySelector("svg");
      new ResizeObserver(() => plot(svg, cfg)).observe(fig);
    });
  }

  // ---------- halaman ----------
  function renderNav(aktif) {
    const total = LANGKAH.filter((l) => l.no).length;
    const sdh = LANGKAH.filter((l) => l.no && selesai.has(l.id)).length;
    let h = `<div class="kemajuan">${sdh} dari ${total} langkah selesai<div class="batang"><i style="width:${(100 * sdh) / total}%"></i></div></div>`;
    K.babak.forEach((b) => {
      h += `<div class="nav-babak"><a href="#${b.langkah[0].id}">${b.judul}</a><ol>`;
      b.langkah.forEach((l) => {
        h += `<li><a href="#${l.id}" class="${l.id === aktif ? "aktif" : ""} ${selesai.has(l.id) ? "selesai" : ""}"><span class="no">${l.no}</span><span>${l.judul}</span></a></li>`;
      });
      h += "</ol></div>";
    });
    $("#samping").innerHTML = h;
  }

  function render() {
    const id = (location.hash || "#" + LANGKAH[0].id).slice(1);
    const L = cari(id);
    const i = LANGKAH.indexOf(L);
    const prev = LANGKAH[i - 1], next = LANGKAH[i + 1];
    let h = `<div class="kepala"><h1>${L.judul}</h1>${L.meta ? `<div class="meta">${L.meta}</div>` : ""}</div>`;
    if (L.cetak) h += `<div class="tengah-cetak"><button class="tbl" data-cetak>Cetak atau simpan PDF (A5)</button><div class="mu" style="font-size:14px;margin-top:6px">Kalau tombol tidak bereaksi (di dalam Claude), buka versi GitHub Pages atau file lokal lalu tekan Ctrl+P.</div></div>`;
    if (L.kenapa) h += `<div class="kenapa j">${L.kenapa}</div>`;
    (L.blok || []).forEach((b) => { h += RENDER[b.t](b); });
    h += `<div class="bawah">${prev ? `<a class="tbl alt" href="#${prev.id}">Sebelumnya</a>` : "<span></span>"}
      <div class="tengah">${L.no ? `<button class="tbl ${selesai.has(L.id) ? "alt" : ""}" data-selesai>${selesai.has(L.id) ? "Sudah ditandai selesai" : "Tandai selesai lalu lanjut"}</button>` : ""}</div>
      ${next ? `<a class="tbl" href="#${next.id}">Lanjut: ${next.no || ""} ${next.judul}</a>` : "<span></span>"}</div>`;
    const isi = $("#isi");
    if (sep === ";") h = h.replace(/<code>(=[^<]*)<\/code>/g, (m, f) => "<code>" + f.replace(/,/g, ";") + "</code>");
    h = h.replace(/\\\(([\s\S]*?)\\\)|\\\[([\s\S]*?)\\\]/g, (m) => m.replace(/(\d),(\d)/g, "$1{,}$2"));
    isi.innerHTML = h;
    document.body.classList.toggle("hal-cetak", !!L.cetak);
    renderNav(L.id);
    document.body.classList.remove("menu-buka");
    gambarSemua(isi);
    requestAnimationFrame(() => setTimeout(() => isi.querySelectorAll(".mark").forEach((m) => m.classList.add("on")), 120));
    const ketik = () => (window.MathJax && MathJax.typesetPromise ? MathJax.typesetPromise([isi]).catch(() => {}) : setTimeout(ketik, 200));
    ketik();
    window.scrollTo(0, 0);
    document.title = (L.no ? L.no + " " : "") + L.judul + " · " + K.merek;
  }

  // ---------- event ----------
  document.addEventListener("click", (e) => {
    const jl = e.target.closest("[data-jl]");
    if (jl) {
      jalurPilih = jl.dataset.jl; simpan.set(KUNCI + "-jalur", jalurPilih);
      document.querySelectorAll(".jalur").forEach((box) => {
        const ada = [...box.querySelectorAll("[data-jl]")].some((x) => x.dataset.jl === jalurPilih);
        if (box !== jl.closest(".jalur") && !ada) return;
        box.querySelectorAll(":scope > .jl-tab [data-jl]").forEach((x) => { const on = x.dataset.jl === jalurPilih; x.classList.toggle("aktif", on); x.setAttribute("aria-selected", on); });
        box.querySelectorAll(":scope > .jl-isi").forEach((p) => { p.hidden = p.dataset.jlp !== jalurPilih; });
      });
      return;
    }
    const td = e.target.closest("td.f, td[data-k]");
    if (td && td.closest(".buku")) {
      const buku = td.closest(".buku");
      buku.querySelectorAll("td.pilih").forEach((x) => x.classList.remove("pilih"));
      td.classList.add("pilih");
      $(".nm", buku).textContent = td.dataset.a;
      $(".rm", buku).textContent = td.dataset.f ? fmtRumus(td.dataset.f) : td.dataset.v;
      $(".ket-sel", buku).innerHTML = td.dataset.k || (td.dataset.f ? "Hasilnya " + td.dataset.v : "");
      return;
    }
    if (e.target.closest("[data-cek]")) {
      const box = e.target.closest(".soal");
      const out = box.querySelector(".hasil-cek");
      const inp = box.querySelector("input").value.trim();
      let ok;
      if (box.dataset.tipe === "teks") {
        const nm = (s) => s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9<>≥≤²λΛχ.,%-]/g, "");
        const terima = JSON.parse(box.dataset.terima || "[]");
        if (!inp) { out.innerHTML = `<span class="mu">Kunci:</span> ${box.dataset.kunci}. ${box.dataset.jw}`; }
        else { ok = terima.some((t) => nm(inp).includes(nm(t))); out.innerHTML = (ok ? `<span class="naik">Benar.</span> ` : `<span class="turun">Cocokkan dengan kunci.</span> `) + `<b>Kunci:</b> ${box.dataset.kunci}. ${box.dataset.jw}`; }
      } else {
        const x = parseFloat(inp.replace("%", "").replace(/\s/g, "").replace("−", "-").replace(",", "."));
        const k = parseFloat(box.dataset.k), tol = parseFloat(box.dataset.tol);
        if (isNaN(x)) { out.textContent = "Isi angkanya dulu."; return; }
        ok = Math.abs(x - k) <= tol;
        out.innerHTML = (ok ? `<span class="naik">Benar.</span> ` : `<span class="turun">Belum pas.</span> `) + box.dataset.jw;
      }
      if (ok !== undefined) box.dataset.hasil = ok ? "1" : "0";
      const sim = box.closest("[data-sim]");
      if (sim) {
        const semua = sim.querySelectorAll(".soal[data-hasil]");
        sim.querySelector(".skor b").textContent = [...semua].filter((x) => x.dataset.hasil === "1").length;
        sim.querySelector(".skor span").textContent = semua.length;
      }
      if (window.MathJax && MathJax.typesetPromise) MathJax.typesetPromise([out]).catch(() => {});
      return;
    }
    if (e.target.closest("[data-cetak]")) { try { window.print(); } catch (er) { /* diblokir */ } return; }
    if (e.target.closest("[data-selesai]")) {
      const L = cari((location.hash || "#" + LANGKAH[0].id).slice(1));
      if (selesai.has(L.id)) selesai.delete(L.id); else selesai.add(L.id);
      simpan.set(KUNCI + "-selesai", [...selesai]);
      const i = LANGKAH.indexOf(L);
      if (selesai.has(L.id) && LANGKAH[i + 1]) location.hash = LANGKAH[i + 1].id; else render();
      return;
    }
    if (e.target.closest("#tbl-menu")) document.body.classList.toggle("menu-buka");
  });
  $(".merek").textContent = K.merek;
  $(".merek").setAttribute("href", "#" + LANGKAH[0].id);
  if ($("#sk-rumus")) $("#sk-rumus").addEventListener("change", (e) => { modeRumus = e.target.checked; render(); });
  document.querySelectorAll(".sk-pisah button").forEach((b) => {
    b.classList.toggle("aktif", b.dataset.sep === sep);
    b.addEventListener("click", () => {
      sep = b.dataset.sep; simpan.set(KUNCI + "-sep", sep);
      document.querySelectorAll(".sk-pisah button").forEach((x) => x.classList.toggle("aktif", x === b));
      render();
    });
  });
  window.addEventListener("hashchange", render);
  render();
}
