/* Engine panduan web Regi v1.4 (visual interaktif: salin data, diagram alir, posisi babak, perakit model ARIMA/SARIMA, simulator ACF/PACF, penggeser Box-Cox dan differencing, ramalan berantai, corong saringan). v1.3 (tambah layer stem dan vline untuk ACF dan plot deret waktu, default pemisah dari K.sep). v1.2 (tambah blok sim, halaman cetak A5). Isi diambil dari window.KONTEN (konten.js).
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

  // ================= v1.4 visual interaktif (EAS MPB) =================
  const WARNA = { ar: "#0265af", sar: "#0f88a4", d: "#6b6f66", sd: "#8a6d3b", ma: "#c8800e", sma: "#952c46", k: "#2e5b44" };
  const fmt = (x, d = 4) => (Math.abs(x) < 1e-12 ? 0 : x).toFixed(d).replace(/\.?0+$/, "").replace("-", "−") || "0";
  const fmtTex = (x, d = 4) => fmt(x, d).replace("−", "-").replace(".", "{,}");
  const katex = (s) => `\\(${s}\\)`;
  const fx4 = (x, d = 4) => (Math.abs(x) < 1e-12 ? 0 : x).toFixed(d).replace(".", "{,}");
  const satuK = (c) => (Math.abs(Math.abs(c) - 1) < 1e-9 ? "" : fx4(Math.abs(c)) + "\\,");
  let antriMJ = Promise.resolve();
  const tipeset = (el) => {
    const jalan = () => {
      if (!(window.MathJax && MathJax.typesetPromise)) return new Promise((r) => setTimeout(r, 200)).then(jalan);
      if (!el.isConnected) return null;
      const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      let n;
      while ((n = w.nextNode())) if (/\\[(\[]/.test(n.nodeValue)) n.nodeValue = n.nodeValue.replace(/\\\(([\s\S]*?)\\\)|\\\[([\s\S]*?)\\\]/g, (m) => m.replace(/(\d),(\d)/g, "$1{,}$2"));
      return MathJax.typesetPromise([el]);
    };
    antriMJ = antriMJ.then(jalan).catch(() => {});
    return antriMJ;
  };

  // ---------- salin data ----------
  function blokSalin(b) {
    const id = "s" + Math.random().toString(36).slice(2, 8);
    window.__SALIN = window.__SALIN || {};
    const dua = [b.kolom.join("\t")].concat(b.rows.map((r) => r.join("\t"))).join("\n");
    const satu = [b.kolom[b.kolom.length - 1]].concat(b.rows.map((r) => r[r.length - 1])).join("\n");
    window.__SALIN[id] = { dua, satu };
    return `<div class="kartu salin"><div class="jdl">${b.judul || "Salin data"}</div>
      <p class="tengah">${b.ket || "Tekan tombol. Di Minitab klik sel nama kolom C1 (baris kosong di bawah huruf C1) lalu Ctrl+V, baris pertama otomatis jadi nama kolom. Di Excel tempel di A1."}</p>
      <div class="tengah salin-btn"><button class="tbl" data-salin="${id}" data-mode="dua">Salin ${esc(b.kolom.join(" dan "))} (${b.rows.length} baris)</button>
      <button class="tbl alt" data-salin="${id}" data-mode="satu">Salin ${esc(b.kolom[b.kolom.length - 1])} saja</button></div>
      <div class="salin-status tengah" aria-live="polite"></div>
      <pre class="salin-pratinjau">${esc(dua.split("\n").slice(0, 4).join("\n"))}\n⋮</pre></div>`;
  }
  async function salinTeks(txt) {
    try { await navigator.clipboard.writeText(txt); return true; } catch (e) { /* jatuh ke cara lama */ }
    try {
      const ta = document.createElement("textarea"); ta.value = txt; ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select(); const ok = document.execCommand("copy"); ta.remove(); return ok;
    } catch (e) { return false; }
  }

  // ---------- diagram alir ----------
  function blokAlir(b) {
    const W = b.lebarKol || 250, Hh = b.tinggiBaris || 86, bw = b.lebarKotak || 210, bh = b.tinggiKotak || 58;
    const kol = Math.max(...b.node.map((n) => n.x)) + 1, bar = Math.max(...b.node.map((n) => n.y)) + 1;
    const vw = kol * W, vh = bar * Hh + 10;
    const pos = {}; b.node.forEach((n) => { pos[n.id] = { cx: n.x * W + W / 2, cy: n.y * Hh + Hh / 2, n }; });
    const aktif = new Set(b.aktif || []);
    let s = `<defs><marker id="pnh" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="var(--mu)"/></marker></defs>`;
    const tepi = (p, arah) => {
      const n = p.n, dw = n.tipe === "d" ? bw / 2 + 6 : bw / 2, dh = n.tipe === "d" ? bh / 2 + 8 : bh / 2;
      return { b: [p.cx, p.cy + dh], t: [p.cx, p.cy - dh], l: [p.cx - dw, p.cy], r: [p.cx + dw, p.cy] }[arah];
    };
    b.edge.forEach((e) => {
      const A = pos[e.a], B = pos[e.b];
      const da = e.da || (B.cy > A.cy && Math.abs(B.cx - A.cx) < 1 ? "b" : B.cx > A.cx ? "r" : B.cx < A.cx ? "l" : B.cy < A.cy ? "t" : "b");
      const db = e.db || (da === "b" ? "t" : da === "r" ? "l" : da === "l" ? "r" : "b");
      const p1 = tepi(A, da), p2 = tepi(B, db);
      let d;
      if (e.siku) d = `M${p1[0]},${p1[1]} L${e.siku === "h" ? p2[0] : p1[0]},${e.siku === "h" ? p1[1] : p2[1]} L${p2[0]},${p2[1]}`;
      else if (da === "b" && db === "t") d = `M${p1[0]},${p1[1]} L${p1[0]},${(p1[1] + p2[1]) / 2} L${p2[0]},${(p1[1] + p2[1]) / 2} L${p2[0]},${p2[1]}`;
      else d = `M${p1[0]},${p1[1]} L${p2[0]},${p2[1]}`;
      s += `<path d="${d}" fill="none" stroke="var(--mu)" stroke-width="1.6" marker-end="url(#pnh)"/>`;
      if (e.lbl) { const lx = (p1[0] + p2[0]) / 2 + (e.dx || 0), ly = (p1[1] + p2[1]) / 2 + (e.dy || -6); s += `<text class="al-lbl" x="${lx}" y="${ly}" text-anchor="middle">${esc(e.lbl)}</text>`; }
    });
    b.node.forEach((n) => {
      const p = pos[n.id];
      const on = aktif.has(n.id);
      const kls = `al-node ${n.tipe === "d" ? "al-d" : n.tipe === "m" ? "al-m" : ""} ${on ? "al-on" : ""} ${n.ke ? "al-link" : ""}`;
      let g = "";
      if (n.tipe === "d") g += `<polygon points="${p.cx},${p.cy - bh / 2 - 8} ${p.cx + bw / 2 + 6},${p.cy} ${p.cx},${p.cy + bh / 2 + 8} ${p.cx - bw / 2 - 6},${p.cy}" />`;
      else g += `<rect x="${p.cx - bw / 2}" y="${p.cy - bh / 2}" width="${bw}" height="${bh}" rx="${n.tipe === "m" ? bh / 2 : 9}" />`;
      const L = n.teks.length;
      n.teks.forEach((t, i) => { g += `<text x="${p.cx}" y="${p.cy + (i - (L - 1) / 2) * 16 + 5}" text-anchor="middle">${esc(t)}</text>`; });
      if (n.no) g += `<text class="al-no" x="${p.cx - bw / 2 + 4}" y="${p.cy - bh / 2 - 4}">${esc(n.no)}</text>`;
      s += n.ke ? `<a href="#${n.ke}" class="${kls}" aria-label="${esc(n.teks.join(" "))}">${g}</a>` : `<g class="${kls}">${g}</g>`;
    });
    return `<div class="kartu alir"><div class="jdl">${b.judul || "Diagram alir"}</div>${b.ket ? `<p class="tengah mu">${b.ket}</p>` : ""}<div class="gulir"><svg viewBox="0 0 ${vw} ${vh}" style="min-width:${Math.min(vw, b.minLebar || 620)}px;width:100%;max-width:${vw}px">${s}</svg></div></div>`;
  }

  // ---------- posisi babak ----------
  function blokPosisi(b) {
    const chip = b.babak.map((x, i) => `<a href="#${x.ke}" class="pos-chip ${i === b.aktif ? "on" : ""}">${esc(x.nama)}</a>`).join('<span class="pos-pnh">→</span>');
    return `<div class="kartu posisi"><div class="pos-baris">${chip}</div>${b.masuk || b.keluar ? `<div class="pos-io"><div><b>Masuk</b>${b.masuk}</div><div><b>Keluar</b>${b.keluar}</div></div>` : ""}</div>`;
  }

  // ---------- polinomial ----------
  function kali(A, B) {
    const out = [];
    A.forEach((x) => B.forEach((y) => out.push({ c: x.c * y.c, lag: x.lag + y.lag, parts: x.parts.concat(y.parts) })));
    return out;
  }
  const satu = () => [{ c: 1, lag: 0, parts: [] }];
  function faktor(kind, sym, koef, step) {
    // 1 - k1 B^step - k2 B^2step ...
    const f = [{ c: 1, lag: 0, parts: [] }];
    koef.forEach((k, i) => f.push({ c: -k, lag: step * (i + 1), parts: [{ kind, sym: sym ? `${sym}_${i + 1}` : "", sgn: -1, lag: step * (i + 1) }] }));
    return f;
  }
  function kelompok(terms) {
    const g = {};
    terms.forEach((t) => { (g[t.lag] = g[t.lag] || { lag: t.lag, c: 0, prod: [] }); g[t.lag].c += t.c; g[t.lag].prod.push(t); });
    return Object.values(g).sort((a, b) => a.lag - b.lag);
  }
  function texBpow(l) { return l === 0 ? "" : l === 1 ? "B" : `B^{${l}}`; }
  function texProd(t) {
    if (!t.parts.length) return "1";
    return t.parts.map((p) => `\\color{${WARNA[p.kind]}}{(-${p.sym}${texBpow(p.lag)})}`).join("");
  }
  function texKoefSim(prods) {
    // koefisien simbolik dari jumlah hasil kali, tanda ikut
    const suku = prods.map((t) => {
      const sg = t.parts.reduce((s, p) => s * p.sgn, 1);
      const sy = t.parts.map((p) => p.sym).filter(Boolean).join("");
      return { sg, sy: sy || "1" };
    });
    let s = "";
    suku.forEach((x, i) => { s += (x.sg < 0 ? "-" : i ? "+" : "") + x.sy; });
    return s;
  }
  function ambilState(box) {
    const g = (k) => parseInt(box.querySelector(`[data-o="${k}"]`).value, 10) || 0;
    const st = { p: g("p"), d: g("d"), q: g("q"), P: g("P"), D: g("D"), Q: g("Q"), S: parseInt(box.querySelector('[data-o="S"]').value, 10) || 12 };
    st.ln = box.querySelector('[data-o="ln"]').checked;
    st.konst = box.querySelector('[data-o="konst"]').checked;
    const v = (k) => { const el = box.querySelector(`[data-k="${k}"]`); return el ? parseFloat(String(el.value).replace(",", ".").replace("−", "-")) || 0 : 0; };
    st.phi = [...Array(st.p)].map((_, i) => v("phi" + (i + 1)));
    st.theta = [...Array(st.q)].map((_, i) => v("theta" + (i + 1)));
    st.Phi = [...Array(st.P)].map((_, i) => v("Phi" + (i + 1)));
    st.Theta = [...Array(st.Q)].map((_, i) => v("Theta" + (i + 1)));
    st.delta = v("delta");
    return st;
  }
  function blokPerakit(b) {
    const id = "pr" + Math.random().toString(36).slice(2, 7);
    window.__PERAKIT = window.__PERAKIT || {};
    window.__PERAKIT[id] = b;
    const sel = (k, max, lab) => `<label class="pr-o"><span>${lab}</span><select data-o="${k}">${[...Array(max + 1)].map((_, i) => `<option>${i}</option>`).join("")}</select></label>`;
    return `<div class="kartu perakit" data-perakit="${id}"><div class="jdl">${b.judul || "Perakit model"}</div>
      <div class="pr-preset tengah">${(b.preset || []).map((p, i) => `<button class="tbl alt kecil" data-preset="${i}">${esc(p.nama)}</button>`).join("")}</div>
      <div class="pr-orde"><div class="pr-grp"><b>Reguler</b>${sel("p", 3, "p (AR)")}${sel("d", 2, "d (diff)")}${sel("q", 3, "q (MA)")}</div>
      <div class="pr-grp"><b>Musiman</b>${sel("P", 2, "P (SAR)")}${sel("D", 1, "D (diff)")}${sel("Q", 2, "Q (SMA)")}<label class="pr-o"><span>S</span><select data-o="S"><option>12</option><option>4</option><option>7</option></select></label></div>
      <div class="pr-grp"><b>Pilihan</b><label class="pr-c"><input type="checkbox" data-o="ln"> Data ln</label><label class="pr-c"><input type="checkbox" data-o="konst"> Pakai konstanta δ</label></div></div>
      <div class="pr-koef"></div>
      <div class="pr-hasil"></div>
      <div class="pr-waktu"></div>
      <div class="pr-ramal"></div></div>`;
  }
  function isiKoef(box, nilai) {
    const st = ambilState(box);
    const inp = (k, lab, warna) => `<label class="pr-k" style="--w:${warna}"><span>${katex(lab)}</span><input data-k="${k}" inputmode="decimal" value="${nilai && nilai[k] !== undefined ? nilai[k] : ""}"></label>`;
    let h = "";
    st.phi.forEach((_, i) => { h += inp("phi" + (i + 1), `\\phi_${i + 1}`, WARNA.ar); });
    st.Phi.forEach((_, i) => { h += inp("Phi" + (i + 1), `\\Phi_${i + 1}`, WARNA.sar); });
    st.theta.forEach((_, i) => { h += inp("theta" + (i + 1), `\\theta_${i + 1}`, WARNA.ma); });
    st.Theta.forEach((_, i) => { h += inp("Theta" + (i + 1), `\\Theta_${i + 1}`, WARNA.sma); });
    if (st.konst) h += inp("delta", "\\delta", WARNA.k);
    box.querySelector(".pr-koef").innerHTML = h ? `<div class="lbl tengah">Koefisien dari kolom Coef output Minitab (tanda apa adanya)</div><div class="pr-kgrid">${h}</div>` : "";
    tipeset(box.querySelector(".pr-koef"));
  }
  function hitungPerakit(box, isiData) {
    const st = ambilState(box);
    const S = st.S;
    const Ysim = st.ln ? "\\ln Y" : (st.d + st.D === 0 && !st.konst ? "\\tilde Y" : "Y");
    let AR = satu();
    const fAR = st.p ? faktor("ar", "\\phi", st.phi, 1) : null, fSAR = st.P ? faktor("sar", "\\Phi", st.Phi, S) : null;
    if (fAR) AR = kali(AR, fAR);
    if (fSAR) AR = kali(AR, fSAR);
    for (let i = 0; i < st.d; i++) AR = kali(AR, [{ c: 1, lag: 0, parts: [] }, { c: -1, lag: 1, parts: [{ kind: "d", sym: "", sgn: -1, lag: 1 }] }]);
    for (let i = 0; i < st.D; i++) AR = kali(AR, [{ c: 1, lag: 0, parts: [] }, { c: -1, lag: S, parts: [{ kind: "sd", sym: "", sgn: -1, lag: S }] }]);
    let MA = satu();
    if (st.q) MA = kali(MA, faktor("ma", "\\theta", st.theta, 1));
    if (st.Q) MA = kali(MA, faktor("sma", "\\Theta", st.Theta, S));
    const gAR = kelompok(AR).filter((g) => g.lag > 0), gMA = kelompok(MA).filter((g) => g.lag > 0);
    // bentuk operator
    const opPol = (kind, sym, k, step) => k.length ? `\\color{${WARNA[kind]}}{\\left(1${k.map((_, i) => `-${sym}_${i + 1}${texBpow(step * (i + 1))}`).join("")}\\right)}` : "";
    const opD = (n, kind, step) => n ? `\\color{${WARNA[kind]}}{(1-${texBpow(step)})${n > 1 ? `^{${n}}` : ""}}` : "";
    const kiri = opPol("ar", "\\phi", st.phi, 1) + opPol("sar", "\\Phi", st.Phi, S) + opD(st.d, "d", 1) + opD(st.D, "sd", S);
    const kanan = opPol("ma", "\\theta", st.theta, 1) + opPol("sma", "\\Theta", st.Theta, S);
    const delta = st.konst ? "\\color{" + WARNA.k + "}{\\delta}+" : "";
    let h = `<div class="pr-langkah"><span class="pr-no">1</span><div><b>Bentuk operator</b> dari orde (${st.p},${st.d},${st.q})${st.P + st.D + st.Q ? `(${st.P},${st.D},${st.Q})<sub>${S}</sub>` : ""}<div class="rumus">\\[${kiri || ""}${Ysim}_t = ${delta}${kanan || ""}a_t\\]</div>
      <div class="pr-leg">${[["ar", "AR reguler"], ["sar", "AR musiman"], ["d", "differencing"], ["sd", "differencing musiman"], ["ma", "MA reguler"], ["sma", "MA musiman"]].map(([k, t]) => `<span><i style="background:${WARNA[k]}"></i>${t}</span>`).join("")}</div></div></div>`;
    // tabel penjabaran
    const baris = (g, sisi) => {
      const asal = g.prod.map((t) => katex(texProd(t))).join(" + ");
      const sim = texKoefSim(g.prod);
      const pindah = sisi === "Y" ? -g.c : -g.c;
      return `<tr><td>${katex(texBpow(g.lag))}</td><td class="kiri">${asal}</td><td>${katex(sim)}</td><td>${fmt(g.c)}</td><td>${katex(`${pindah < 0 ? "-" : "+"}${satuK(pindah)}${sisi === "Y" ? Ysim : "a"}_{t-${g.lag}}`)}</td></tr>`;
    };
    if (gAR.length) h += `<div class="pr-langkah"><span class="pr-no">2</span><div><b>Kalikan semua operator ruas kiri</b>, lalu kumpulkan pangkat ${katex("B")} yang sama. Kolom terakhir sudah dipindah ke ruas kanan (tanda dibalik).
      <div class="gulir"><table class="t"><thead><tr><th>Pangkat</th><th>Berasal dari hasil kali</th><th>Koefisien</th><th>Angka</th><th>Masuk persamaan</th></tr></thead><tbody>${gAR.map((g) => baris(g, "Y")).join("")}</tbody></table></div></div></div>`;
    if (gMA.length) h += `<div class="pr-langkah"><span class="pr-no">${gAR.length ? 3 : 2}</span><div><b>Kalikan operator ruas kanan</b> (MA). Suku ${katex("a")} tidak dipindah, tandanya tetap.
      <div class="gulir"><table class="t"><thead><tr><th>Pangkat</th><th>Berasal dari hasil kali</th><th>Koefisien</th><th>Angka</th><th>Masuk persamaan</th></tr></thead><tbody>${gMA.map((g) => {
        const asal = g.prod.map((t) => katex(texProd(t))).join(" + ");
        return `<tr><td>${katex(texBpow(g.lag))}</td><td class="kiri">${asal}</td><td>${katex(texKoefSim(g.prod))}</td><td>${fmt(g.c)}</td><td>${katex(`${g.c < 0 ? "-" : "+"}${satuK(g.c)}a_{t-${g.lag}}`)}</td></tr>`;
      }).join("")}</tbody></table></div></div></div>`;
    // persamaan akhir
    const sukuY = gAR.filter((g) => Math.abs(g.c) > 1e-12).map((g) => ({ lag: g.lag, c: -g.c }));
    const sukuA = gMA.filter((g) => Math.abs(g.c) > 1e-12).map((g) => ({ lag: g.lag, c: g.c }));
    const term = (c, s, i) => `${c < 0 ? "-" : i ? "+" : ""}${Math.abs(Math.abs(c) - 1) < 1e-12 ? "" : fx4(Math.abs(c)) + "\\,"}${s}`;
    const kananY = sukuY.map((x, i) => term(x.c, `${Ysim}_{t-${x.lag}}`, i)).join("");
    const kananA = sukuA.map((x) => term(x.c, `a_{t-${x.lag}}`, 1)).join("");
    const symY = gAR.filter((g) => g.prod.length).map((g, i) => { const s = texKoefSim(g.prod); return `${i ? "+" : ""}\\left(${s.startsWith("-") ? s.slice(1).replace(/-/g, "§").replace(/\+/g, "-").replace(/§/g, "+") : "-" + s}\\right)${Ysim}_{t-${g.lag}}`; }).join("");
    h += `<div class="pr-langkah"><span class="pr-no">${(gAR.length ? 1 : 0) + (gMA.length ? 1 : 0) + 2}</span><div><b>Persamaan akhir</b>, semua kecuali ${katex(Ysim + "_t")} ada di kanan.
      <div class="rumus">\\[${Ysim}_t = ${st.konst ? fmtTex(st.delta) + "+" : ""}${kananY || ""}${kananY ? "+" : ""}a_t${kananA}\\]</div>
      ${st.d + st.D > 0 ? `<p class="tengah mu">Cek cepat. Jumlah koefisien ${katex(Ysim)} di kanan = ${fmt(sukuY.reduce((s, x) => s + x.c, 0), 4)}, untuk model dengan differencing harus 1.</p>` : ""}</div></div>`;
    box.querySelector(".pr-hasil").innerHTML = h;
    // garis waktu
    const lagY = sukuY.map((x) => x.lag), lagA = sukuA.map((x) => x.lag);
    const maxL = Math.max(1, ...lagY, ...lagA);
    let w = `<div class="lbl tengah">Garis waktu, nilai masa lalu yang dipakai untuk membentuk ${katex(Ysim + "_t")}</div><div class="gulir"><table class="pr-tl"><tbody>`;
    const kol = [...Array(maxL + 1)].map((_, i) => maxL - i);
    w += `<tr><th></th>${kol.map((k) => `<th>${k ? "t−" + k : "t"}</th>`).join("")}</tr>`;
    w += `<tr><th>${katex(Ysim)}</th>${kol.map((k) => { const s = sukuY.find((x) => x.lag === k); return `<td class="${k === 0 ? "pr-t0" : s ? "pr-pakai" : ""}">${k === 0 ? "?" : s ? fmt(s.c, 3) : ""}</td>`; }).join("")}</tr>`;
    w += `<tr><th>${katex("a")}</th>${kol.map((k) => { const s = sukuA.find((x) => x.lag === k); return `<td class="${k === 0 ? "pr-a0" : s ? "pr-pakai-a" : ""}">${k === 0 ? "1" : s ? fmt(s.c, 3) : ""}</td>`; }).join("")}</tr>`;
    w += `</tbody></table></div>`;
    box.querySelector(".pr-waktu").innerHTML = w;
    // kalkulator ramalan
    const butuhY = new Set(), butuhA = new Set();
    for (let hh = 1; hh <= 3; hh++) { lagY.forEach((k) => { const j = hh - k; if (j <= 0) butuhY.add(j); }); lagA.forEach((k) => { const j = hh - k; if (j <= 0) butuhA.add(j); }); }
    const lab = (j, s) => `${s}_{n${j === 0 ? "" : j < 0 ? j : "+" + j}}`;
    const lamaY = box.__dataY || {}, lamaA = box.__dataA || {};
    const pre = isiData || {};
    const inp = (s, j, v) => `<label class="pr-k" style="--w:${s === "a" ? WARNA.ma : WARNA.ar}"><span>${katex(lab(j, s === "a" ? "a" : Ysim))}</span><input data-${s === "a" ? "ra" : "ry"}="${j}" inputmode="decimal" value="${v ?? ""}"></label>`;
    const sY = [...butuhY].sort((a, b) => b - a), sA = [...butuhA].sort((a, b) => b - a);
    let r = `<div class="pr-langkah"><span class="pr-no">★</span><div><b>Kalkulator ramalan dan bukti</b>. Isi data terakhir ${katex("(n)")} dan residual terakhir dari kolom RESI Minitab. Ramalan ke depan memakai ${katex("a")} masa depan = 0.
      <div class="pr-kgrid">${sY.map((j) => inp("y", j, pre.y && pre.y[-j + 1] !== undefined ? pre.y[-j + 1] : lamaY[j])).join("")}${sA.map((j) => inp("a", j, pre.a && pre.a[-j + 1] !== undefined ? pre.a[-j + 1] : lamaA[j])).join("")}</div>
      <div class="tengah"><button class="tbl" data-ramal>Hitung ramalan 3 langkah</button></div><div class="pr-out"></div></div></div>`;
    box.querySelector(".pr-ramal").innerHTML = r;
    box.__model = { sukuY, sukuA, st, Ysim };
    tipeset(box);
  }
  function hitungRamal(box) {
    const { sukuY, sukuA, st, Ysim } = box.__model;
    const Y = {}, A = {};
    box.querySelectorAll("[data-ry]").forEach((el) => { Y[+el.dataset.ry] = parseFloat(el.value.replace(",", ".").replace("−", "-")); });
    box.querySelectorAll("[data-ra]").forEach((el) => { A[+el.dataset.ra] = parseFloat(el.value.replace(",", ".").replace("−", "-")); });
    box.__dataY = Y; box.__dataA = A;
    const out = box.querySelector(".pr-out");
    if (Object.values(Y).some(isNaN) || Object.values(A).some(isNaN)) { out.innerHTML = `<p class="tengah turun">Semua kotak harus terisi angka.</p>`; return; }
    let h = "";
    const angka = (x, d) => (x < 0 ? `(${fx4(x, d)})` : fx4(x, d));
    const kali = (c, x, d, awal) => { const tg = c < 0 ? "-" : awal ? "" : "+"; return Math.abs(Math.abs(c) - 1) < 1e-9 ? `${tg}${angka(x, d)}` : `${tg}${fx4(Math.abs(c))}(${fx4(x, d)})`; };
    for (let hh = 1; hh <= 3; hh++) {
      let v = st.konst ? st.delta : 0, sY = st.konst ? fx4(st.delta) : "", sA = "";
      sukuY.forEach((x) => { const yv = Y[hh - x.lag]; v += x.c * yv; sY += kali(x.c, yv, 4, !sY); });
      sukuA.forEach((x) => { const j = hh - x.lag; const av = j <= 0 ? A[j] : 0; v += x.c * av; sA += kali(x.c, av, j <= 0 ? 6 : 0, false); });
      Y[hh] = v;
      const nm = `\\widehat{${Ysim}}_{n+${hh}}`;
      const panjang = sukuY.length + sukuA.length > 3;
      const isiR = panjang ? `\\begin{aligned}${nm}&=${sY || "0"}\\\\&\\quad${sA}\\\\&=${fx4(v)}\\end{aligned}` : `${nm}=${sY || "0"}${sA}=${fx4(v)}`;
      h += `<div class="pr-step"><div class="rumus">\\[${isiR}\\]</div>${st.ln ? `<div class="tengah">${katex(`\\hat Y_{n+${hh}}=e^{${fx4(v)}}=${fx4(Math.exp(v), 2)}`)}</div>` : ""}</div>`;
    }
    out.innerHTML = `<div class="kertas"><div class="kt-jd">Bukti di lembar jawaban (cukup langkah pertama)</div><div class="kt-isi">${h}</div></div>`;
    tipeset(out);
  }
  function terapPreset(box, p) {
    ["p", "d", "q", "P", "D", "Q"].forEach((k) => { box.querySelector(`[data-o="${k}"]`).value = p[k] || 0; });
    box.querySelector('[data-o="S"]').value = p.S || 12;
    box.querySelector('[data-o="ln"]').checked = !!p.ln;
    box.querySelector('[data-o="konst"]').checked = p.delta !== undefined;
    const nilai = {};
    (p.phi || []).forEach((v, i) => { nilai["phi" + (i + 1)] = v; });
    (p.theta || []).forEach((v, i) => { nilai["theta" + (i + 1)] = v; });
    (p.Phi || []).forEach((v, i) => { nilai["Phi" + (i + 1)] = v; });
    (p.Theta || []).forEach((v, i) => { nilai["Theta" + (i + 1)] = v; });
    if (p.delta !== undefined) nilai.delta = p.delta;
    isiKoef(box, nilai);
    box.__dataY = {}; box.__dataA = {};
    hitungPerakit(box, { y: p.y, a: p.a });
  }

  // ---------- simulator ACF/PACF ----------
  const SIM_MODEL = {
    "AR(1)": { k: [["phi1", "\\phi_1", 0.7]], f: (v) => ({ ar: [v.phi1], ma: [] }) },
    "AR(2)": { k: [["phi1", "\\phi_1", 0.5], ["phi2", "\\phi_2", 0.3]], f: (v) => ({ ar: [v.phi1, v.phi2], ma: [] }) },
    "MA(1)": { k: [["theta1", "\\theta_1", 0.6]], f: (v) => ({ ar: [], ma: [v.theta1] }) },
    "MA(2)": { k: [["theta1", "\\theta_1", 0.5], ["theta2", "\\theta_2", 0.3]], f: (v) => ({ ar: [], ma: [v.theta1, v.theta2] }) },
    "ARMA(1,1)": { k: [["phi1", "\\phi_1", 0.6], ["theta1", "\\theta_1", -0.4]], f: (v) => ({ ar: [v.phi1], ma: [v.theta1] }) },
    "SAR(1) musiman 12": { k: [["Phi1", "\\Phi_1", 0.7]], f: (v) => ({ ar: pad(12, v.Phi1), ma: [] }) },
    "SMA(1) musiman 12": { k: [["Theta1", "\\Theta_1", 0.7]], f: (v) => ({ ar: [], ma: pad(12, v.Theta1) }) },
    "MA(1) × SMA(1) 12": { k: [["theta1", "\\theta_1", 0.4], ["Theta1", "\\Theta_1", 0.7]], f: (v) => ({ ar: [], ma: mulPoly([v.theta1], pad(12, v.Theta1)) }) },
    "AR(1) × SAR(1) 12": { k: [["phi1", "\\phi_1", 0.5], ["Phi1", "\\Phi_1", 0.6]], f: (v) => ({ ar: mulPoly([v.phi1], pad(12, v.Phi1)), ma: [] }) },
  };
  function pad(s, v) { const a = Array(s).fill(0); a[s - 1] = v; return a; }
  function mulPoly(a, b) { // (1-Σa B^i)(1-Σb B^j) -> koef dalam bentuk 1 - Σc B^k
    const A = [1, ...a.map((x) => -x)], B = [1, ...b.map((x) => -x)], C = Array(A.length + B.length - 1).fill(0);
    A.forEach((x, i) => B.forEach((y, j) => { C[i + j] += x * y; }));
    return C.slice(1).map((x) => -x);
  }
  function acfTeori(ar, ma, K) {
    const N = 400, psi = Array(N).fill(0);
    psi[0] = 1;
    for (let j = 1; j < N; j++) { let v = j <= ma.length ? -ma[j - 1] : 0; ar.forEach((a, i) => { if (j - i - 1 >= 0) v += a * psi[j - i - 1]; }); psi[j] = v; }
    const g = (k) => { let s = 0; for (let j = 0; j + k < N; j++) s += psi[j] * psi[j + k]; return s; };
    const g0 = g(0), r = [...Array(K)].map((_, k) => g(k + 1) / g0);
    // Durbin-Levinson
    const pac = []; let phi = [];
    for (let k = 1; k <= K; k++) {
      let num = r[k - 1], den = 1;
      for (let j = 1; j < k; j++) { num -= phi[j - 1] * r[k - j - 1]; den -= phi[j - 1] * r[j - 1]; }
      const pkk = num / den; const nb = phi.map((x, j) => x - pkk * phi[k - j - 2]); nb.push(pkk); phi = nb; pac.push(pkk);
    }
    return { r, pac, ok: isFinite(g0) && Math.abs(g0) < 1e6 };
  }
  function batang(svg, data, judul, batas) {
    const w = svg.clientWidth || 600, h = svg.clientHeight || 190, m = { l: 34, r: 10, t: 18, b: 22 };
    const K = data.length, bx = (i) => m.l + ((i + 0.5) / K) * (w - m.l - m.r), by = (v) => m.t + ((1 - v) / 2) * (h - m.t - m.b);
    let s = `<text x="${w / 2}" y="12" text-anchor="middle" class="lbl-t">${judul}</text>`;
    [-1, -0.5, 0, 0.5, 1].forEach((v) => { s += `<line x1="${m.l}" x2="${w - m.r}" y1="${by(v)}" y2="${by(v)}" stroke="var(--sf2)"/><text x="${m.l - 5}" y="${by(v) + 4}" text-anchor="end">${fmt(v, 1).replace(".", ",")}</text>`; });
    s += `<line x1="${m.l}" x2="${w - m.r}" y1="${by(batas)}" y2="${by(batas)}" stroke="var(--turun)" stroke-dasharray="4 4"/><line x1="${m.l}" x2="${w - m.r}" y1="${by(-batas)}" y2="${by(-batas)}" stroke="var(--turun)" stroke-dasharray="4 4"/>`;
    const bw = Math.max(2, ((w - m.l - m.r) / K) * 0.55);
    data.forEach((v, i) => { const keluar = Math.abs(v) > batas; s += `<rect x="${bx(i) - bw / 2}" y="${Math.min(by(v), by(0))}" width="${bw}" height="${Math.abs(by(v) - by(0))}" fill="${keluar ? "var(--ac)" : "var(--konteks)"}" class="tumbuh"/>`; if (K <= 40 && ((i + 1) % (K > 24 ? 6 : 2) === 0 || i === 0)) s += `<text x="${bx(i)}" y="${h - 6}" text-anchor="middle">${i + 1}</text>`; });
    svg.innerHTML = s;
  }
  function blokSimAcf(b) {
    return `<div class="kartu simacf" data-simacf><div class="jdl">${b.judul || "Simulator pola ACF dan PACF"}</div>
      <div class="tengah"><label>Model <select data-sm>${Object.keys(SIM_MODEL).map((k) => `<option ${k === (b.awal || "AR(1)") ? "selected" : ""}>${k}</option>`).join("")}</select></label></div>
      <div class="sm-slider"></div><div class="sm-rumus tengah"></div>
      <div class="sm-plot"><svg class="sm-acf"></svg><svg class="sm-pacf"></svg></div>
      <div class="sm-baca tengah"></div><p class="tengah mu">Batas merah putus-putus ${katex("\\pm 2/\\sqrt{n}")} untuk ${katex("n = 100")}. Batang hijau berarti keluar batas (signifikan).</p></div>`;
  }
  function simAcfGambar(box, init) {
    if (!box.isConnected) return;
    const nm = box.querySelector("[data-sm]").value, M = SIM_MODEL[nm];
    if (init) {
      box.querySelector(".sm-slider").innerHTML = M.k.map(([k, lab, v]) => `<label class="sm-s"><span>${katex(lab)} = <b data-sv="${k}">${fmt(v, 2).replace(".", ",")}</b></span><input type="range" min="-0.95" max="0.95" step="0.05" value="${v}" data-sk="${k}"></label>`).join("");
      tipeset(box.querySelector(".sm-slider"));
    }
    const v = {}; box.querySelectorAll("[data-sk]").forEach((el) => { v[el.dataset.sk] = parseFloat(el.value); box.querySelector(`[data-sv="${el.dataset.sk}"]`).textContent = fmt(v[el.dataset.sk], 2).replace(".", ","); });
    const { ar, ma } = M.f(v), K = nm.includes("12") ? 36 : 20;
    const { r, pac } = acfTeori(ar, ma, K);
    batang(box.querySelector(".sm-acf"), r, "ACF", 0.2);
    batang(box.querySelector(".sm-pacf"), pac, "PACF", 0.2);
    const sig = (arr) => arr.map((x, i) => (Math.abs(x) > 0.2 ? i + 1 : 0)).filter(Boolean);
    const sa = sig(r), sp = sig(pac);
    const pola = (arr) => { const s = sig(arr); if (!s.length) return "tidak ada lag yang keluar batas"; const L = s[s.length - 1]; const sisa = arr.slice(L).some((x) => Math.abs(x) > 0.02); return sisa ? `meluruh pelan (dies down), lag ${s.slice(0, 4).join(", ")}${s.length > 4 ? ", ..." : ""} keluar batas` : `keluar batas di lag ${s.join(", ")} lalu putus (cuts off)`; };
    box.querySelector(".sm-baca").innerHTML = `<b>ACF</b> ${pola(r)}. <b>PACF</b> ${pola(pac)}.`;
    const tx = { "AR(1)": "\\tilde Y_t=\\phi_1\\tilde Y_{t-1}+a_t", "AR(2)": "\\tilde Y_t=\\phi_1\\tilde Y_{t-1}+\\phi_2\\tilde Y_{t-2}+a_t", "MA(1)": "\\tilde Y_t=a_t-\\theta_1a_{t-1}", "MA(2)": "\\tilde Y_t=a_t-\\theta_1a_{t-1}-\\theta_2a_{t-2}", "ARMA(1,1)": "\\tilde Y_t=\\phi_1\\tilde Y_{t-1}+a_t-\\theta_1a_{t-1}", "SAR(1) musiman 12": "\\tilde Y_t=\\Phi_1\\tilde Y_{t-12}+a_t", "SMA(1) musiman 12": "\\tilde Y_t=a_t-\\Theta_1a_{t-12}", "MA(1) × SMA(1) 12": "\\tilde Y_t=a_t-\\theta_1a_{t-1}-\\Theta_1a_{t-12}+\\theta_1\\Theta_1a_{t-13}", "AR(1) × SAR(1) 12": "\\tilde Y_t=\\phi_1\\tilde Y_{t-1}+\\Phi_1\\tilde Y_{t-12}-\\phi_1\\Phi_1\\tilde Y_{t-13}+a_t" }[nm];
    if (init) { box.querySelector(".sm-rumus").innerHTML = `\\[${tx}\\]`; tipeset(box.querySelector(".sm-rumus")); }
  }

  // ---------- penggeser Box-Cox dan differencing ----------
  function acfData(x, K) {
    const n = x.length, m = x.reduce((a, b) => a + b, 0) / n; let g0 = 0; x.forEach((v) => { g0 += (v - m) ** 2; });
    return [...Array(K)].map((_, k) => { let s = 0; for (let t = 0; t + k + 1 < n; t++) s += (x[t] - m) * (x[t + k + 1] - m); return s / g0; });
  }
  function blokBoxDiff(b) {
    const id = "bd" + Math.random().toString(36).slice(2, 7);
    window.__BD = window.__BD || {}; window.__BD[id] = b;
    return `<div class="kartu boxdiff" data-bd="${id}"><div class="jdl">${b.judul || "Penggeser Box-Cox dan differencing"}</div>
      <div class="bd-kontrol tengah"><span>Transformasi</span>${[["1", "asli"], ["0.5", "\\(\\sqrt{Y}\\)"], ["0", "\\(\\ln Y\\)"], ["-0.5", "\\(1/\\sqrt{Y}\\)"]].map(([v, t], i) => `<label class="bd-r"><input type="radio" name="${id}" value="${v}" ${i === 0 ? "checked" : ""}> ${t}</label>`).join("")}
      <label class="bd-r"><input type="checkbox" data-bdd="12"> \\((1-B^{12})\\)</label><label class="bd-r"><input type="checkbox" data-bdd="1"> \\((1-B)\\)</label></div>
      <div class="bd-plot"><svg class="bd-seri"></svg></div><div class="bd-info tengah"></div><div class="bd-plot2"><svg class="bd-acf"></svg></div></div>`;
  }
  function bdGambar(box) {
    if (!box.isConnected) return;
    const b = window.__BD[box.dataset.bd];
    const lam = parseFloat(box.querySelector(`input[name="${box.dataset.bd}"]:checked`).value);
    let x = b.y.map((v) => (lam === 1 ? v : lam === 0 ? Math.log(v) : Math.pow(v, lam)));
    let t0 = 1;
    if (box.querySelector('[data-bdd="12"]').checked) { x = x.slice(12).map((v, i) => v - x[i]); t0 += 12; }
    if (box.querySelector('[data-bdd="1"]').checked) { x = x.slice(1).map((v, i) => v - x[i]); t0 += 1; }
    const svg = box.querySelector(".bd-seri"), w = svg.clientWidth || 640, h = svg.clientHeight || 230, m = { l: 52, r: 10, t: 10, b: 24 };
    const lo = Math.min(...x), hi = Math.max(...x), sx = (i) => m.l + (i / (x.length - 1)) * (w - m.l - m.r), sy = (v) => m.t + ((hi - v) / (hi - lo || 1)) * (h - m.t - m.b);
    let s = "";
    [lo, (lo + hi) / 2, hi].forEach((v) => { s += `<line x1="${m.l}" x2="${w - m.r}" y1="${sy(v)}" y2="${sy(v)}" stroke="var(--sf2)"/><text x="${m.l - 6}" y="${sy(v) + 4}" text-anchor="end">${fmt(v, Math.abs(hi - lo) < 2 ? 3 : 1).replace(".", ",")}</text>`; });
    s += `<polyline fill="none" stroke="var(--ac)" stroke-width="1.8" points="${x.map((v, i) => sx(i) + "," + sy(v)).join(" ")}"/>`;
    for (let k = 0; k < x.length; k += 12) s += `<text x="${sx(k)}" y="${h - 6}" text-anchor="middle">${t0 + k}</text>`;
    svg.innerHTML = s;
    const tahun = (arr) => { const a = arr.slice(0, 12), z = arr.slice(-12); const sd = (q) => { const m_ = q.reduce((p, c) => p + c, 0) / q.length; return Math.sqrt(q.reduce((p, c) => p + (c - m_) ** 2, 0) / (q.length - 1)); }; return [sd(a), sd(z)]; };
    const [s1, s2] = tahun(x);
    const r = acfData(x, 36);
    batang(box.querySelector(".bd-acf"), r, "ACF deret di atas", 2 / Math.sqrt(x.length));
    box.querySelector(".bd-info").innerHTML = `Standar deviasi 12 titik pertama ${fmt(s1, 4).replace(".", ",")}, 12 titik terakhir ${fmt(s2, 4).replace(".", ",")} (rasio ${fmt(s1 / s2, 2).replace(".", ",")}). ACF lag 1 = ${fmt(r[0], 3).replace(".", ",")}, lag 12 = ${fmt(r[11], 3).replace(".", ",")}.`;
  }

  // ---------- ramalan berantai ----------
  function blokBerantai(b) {
    const id = "rb" + Math.random().toString(36).slice(2, 7);
    window.__RB = window.__RB || {}; window.__RB[id] = b;
    return `<div class="kartu berantai" data-rb="${id}" data-langkah="0"><div class="jdl">${b.judul || "Ramalan berantai"}</div>
      <div class="rb-plot"><svg></svg></div><div class="rb-teks"></div>
      <div class="tengah"><button class="tbl" data-rbmaju>Langkah berikutnya</button> <button class="tbl alt" data-rbulang>Ulang</button></div></div>`;
  }
  function rbGambar(box) {
    if (!box.isConnected) return;
    const b = window.__RB[box.dataset.rb], k = +box.dataset.langkah;
    const svg = box.querySelector("svg"), w = svg.clientWidth || 640, h = svg.clientHeight || 220, m = { l: 56, r: 16, t: 14, b: 26 };
    const pts = b.data.map((p) => ({ t: p[0], v: p[1], f: false })).concat(b.langkah.slice(0, k).map((s) => ({ t: s.t, v: s.v, f: true })));
    const all = b.data.map((p) => p[1]).concat(b.langkah.map((s) => s.v));
    const lo = Math.min(...all), hi = Math.max(...all), pad = (hi - lo) * 0.15 || 1;
    const t0 = b.data[0][0], t1 = b.langkah[b.langkah.length - 1].t;
    const sx = (t) => m.l + ((t - t0) / (t1 - t0)) * (w - m.l - m.r), sy = (v) => m.t + ((hi + pad - v) / (hi - lo + 2 * pad)) * (h - m.t - m.b);
    const pakai = k < b.langkah.length ? new Set(b.langkah[k].pakai || []) : new Set();
    let s = "";
    for (let t = t0; t <= t1; t++) s += `<text x="${sx(t)}" y="${h - 8}" text-anchor="middle">${t}</text>`;
    s += `<polyline fill="none" stroke="var(--ac)" stroke-width="2" points="${b.data.map((p) => sx(p[0]) + "," + sy(p[1])).join(" ")}"/>`;
    if (k) s += `<polyline fill="none" stroke="var(--k2)" stroke-width="2" stroke-dasharray="5 4" points="${[b.data[b.data.length - 1]].concat(b.langkah.slice(0, k).map((x) => [x.t, x.v])).map((p) => sx(p[0]) + "," + sy(p[1])).join(" ")}"/>`;
    pts.forEach((p) => { const on = pakai.has(p.t); s += `<circle cx="${sx(p.t)}" cy="${sy(p.v)}" r="${on ? 8 : 5}" fill="${p.f ? "var(--k2)" : "var(--ac)"}" stroke="${on ? "var(--turun)" : "var(--sf)"}" stroke-width="${on ? 3 : 1.5}"/><text class="lbl-t" x="${sx(p.t)}" y="${sy(p.v) - 12}" text-anchor="middle">${fmt(p.v, b.desimal || 2).replace(".", ",")}</text>`; });
    svg.innerHTML = s;
    const tk = box.querySelector(".rb-teks");
    if (k < b.langkah.length) { const L = b.langkah[k]; tk.innerHTML = `<p class="tengah">Langkah ${k + 1}. ${L.ket}</p><div class="rumus">\\[${L.tex}\\]</div><p class="tengah mu">Titik yang dibingkai merah dipakai di langkah ini.</p>`; }
    else tk.innerHTML = `<p class="tengah">${b.selesai || "Semua langkah selesai. Hasilnya sama dengan kolom Forecast di output Minitab."}</p>`;
    tipeset(tk);
  }

  // ---------- corong saringan ----------
  function blokCorong(b) {
    let h = `<div class="kartu corong" data-corong data-tahap="0"><div class="jdl">${b.judul || "Corong saringan model"}</div><div class="gulir"><table class="t cr"><thead><tr><th>Kandidat</th>${b.tahap.map((t) => `<th>${t}</th>`).join("")}</tr></thead><tbody>`;
    b.kandidat.forEach((c) => {
      let gugur = false;
      h += `<tr><td class="kiri"><b>${c.nama}</b></td>${c.hasil.map((x, i) => { const sel = gugur ? `<td class="cr-sel" data-i="${i}">·</td>` : `<td class="cr-sel ${x.ok ? "cr-ok" : "cr-no"}" data-i="${i}"><span>${x.ok ? "✓" : "✗"}</span><small>${x.ket}</small></td>`; if (!x.ok) gugur = true; return sel; }).join("")}</tr>`;
    });
    h += `</tbody></table></div><div class="tengah"><button class="tbl" data-crmaju>Jalankan saringan berikutnya</button> <button class="tbl alt" data-crulang>Ulang</button></div><div class="cr-ket tengah">${b.akhir ? "" : ""}</div></div>`;
    return h.replace('data-corong', `data-corong data-akhir="${esc(b.akhir || "")}"`);
  }
  function crGambar(box) {
    if (!box.isConnected) return;
    const k = +box.dataset.tahap;
    box.querySelectorAll(".cr-sel").forEach((td) => { td.classList.toggle("cr-buka", +td.dataset.i < k); });
    box.querySelector(".cr-ket").innerHTML = k >= box.querySelectorAll("thead th").length - 1 ? box.dataset.akhir : k ? `Saringan ${k} selesai.` : "Tekan tombol untuk menjalankan saringan pertama.";
  }

  function initVis(root) {
    root.querySelectorAll(".alir .gulir").forEach((g) => requestAnimationFrame(() => { g.scrollLeft = (g.scrollWidth - g.clientWidth) / 2; }));
    root.querySelectorAll("[data-perakit]").forEach((box) => {
      const b = window.__PERAKIT[box.dataset.perakit];
      terapPreset(box, (b.preset || [])[b.awal || 0] || { p: 1, d: 1, q: 0, phi: [0.5] });
      box.addEventListener("change", (e) => {
        if (e.target.matches("[data-o]")) { isiKoef(box, {}); hitungPerakit(box); }
        else if (e.target.matches("[data-k]")) hitungPerakit(box);
      });
      box.addEventListener("click", (e) => {
        const p = e.target.closest("[data-preset]"); if (p) terapPreset(box, b.preset[+p.dataset.preset]);
        if (e.target.closest("[data-ramal]")) hitungRamal(box);
      });
    });
    root.querySelectorAll("[data-simacf]").forEach((box) => {
      new ResizeObserver(() => simAcfGambar(box, false)).observe(box.querySelector(".sm-acf"));
      simAcfGambar(box, true);
      box.addEventListener("input", (e) => { if (e.target.matches("[data-sk]")) simAcfGambar(box, false); });
      box.addEventListener("change", (e) => { if (e.target.matches("[data-sm]")) simAcfGambar(box, true); });
    });
    root.querySelectorAll("[data-bd]").forEach((box) => {
      new ResizeObserver(() => bdGambar(box)).observe(box.querySelector(".bd-seri"));
      box.addEventListener("change", () => bdGambar(box));
    });
    root.querySelectorAll("[data-rb]").forEach((box) => {
      new ResizeObserver(() => rbGambar(box)).observe(box.querySelector("svg"));
      box.addEventListener("click", (e) => {
        const b = window.__RB[box.dataset.rb];
        if (e.target.closest("[data-rbmaju]")) { box.dataset.langkah = Math.min(b.langkah.length, +box.dataset.langkah + 1); rbGambar(box); }
        if (e.target.closest("[data-rbulang]")) { box.dataset.langkah = 0; rbGambar(box); }
      });
    });
    root.querySelectorAll("[data-corong]").forEach((box) => {
      crGambar(box);
      box.addEventListener("click", (e) => {
        const n = box.querySelectorAll("thead th").length - 1;
        if (e.target.closest("[data-crmaju]")) { box.dataset.tahap = Math.min(n, +box.dataset.tahap + 1); crGambar(box); }
        if (e.target.closest("[data-crulang]")) { box.dataset.tahap = 0; crGambar(box); }
      });
    });
  }
  document.addEventListener("click", async (e) => {
    const t = e.target.closest("[data-salin]");
    if (!t) return;
    const d = window.__SALIN[t.dataset.salin];
    const ok = await salinTeks(d[t.dataset.mode]);
    const st = t.closest(".salin").querySelector(".salin-status");
    st.innerHTML = ok ? `<span class="naik">Tersalin.</span> Tempel dengan Ctrl+V.` : `<span class="turun">Browser menolak menyalin.</span> Blok teks di bawah lalu Ctrl+C.`;
    if (!ok) { const pre = t.closest(".salin").querySelector(".salin-pratinjau"); pre.textContent = d[t.dataset.mode]; }
  });
  const VIS = { salin: blokSalin, alir: blokAlir, posisi: blokPosisi, perakit: blokPerakit, simacf: blokSimAcf, boxdiff: blokBoxDiff, berantai: blokBerantai, corong: blokCorong };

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
  Object.assign(RENDER, VIS);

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
      if (L.type === "stem") L.pts.forEach((p) => { s += `<line x1="${sx(p[0])}" x2="${sx(p[0])}" y1="${sy(L.base ?? 0)}" y2="${sy(p[1])}" stroke="${L.color}" stroke-width="${L.width || 3}"/>`; });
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
    initVis(isi);
    requestAnimationFrame(() => setTimeout(() => isi.querySelectorAll(".mark").forEach((m) => m.classList.add("on")), 120));
    const ketik = () => tipeset(isi);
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
      tipeset(out);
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
