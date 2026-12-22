/* ==========================================================================
   FOMO & Sınav Kaygısı — İnteraktif SVG Veri Görselleştirme ve Arayüz Mantığı
   Zero external chart dependencies (offline TÜBİTAK sunumlarına %100 uyumlu)
   ========================================================================== */

(function () {
  'use strict';

  const DATA = window.STUDY_DATA;
  const tooltip = document.getElementById('chartTooltip');

  const COLORS = {
    navy: '#12263f',
    blue: '#2e75b6',
    teal: '#177e78',
    coral: '#d8643f',
    amber: '#e5a93c',
    grid: '#e2e8f0',
    muted: '#526071',
    grades: { 9: '#1f436d', 10: '#2e75b6', 11: '#177e78', 12: '#d8643f' }
  };

  function showTip(evt, html) {
    tooltip.innerHTML = html;
    tooltip.style.opacity = '1';
    const x = Math.min(window.innerWidth - 270, evt.clientX + 14);
    const y = Math.max(12, evt.clientY - 48);
    tooltip.style.left = x + 'px';
    tooltip.style.top = y + 'px';
  }

  function hideTip() {
    tooltip.style.opacity = '0';
  }

  function svgEl(tag, attrs = {}, textContent = null) {
    const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [k, v] of Object.entries(attrs)) {
      el.setAttribute(k, String(v));
    }
    if (textContent !== null) el.textContent = textContent;
    return el;
  }

  /* ------------------------------------------------------------------------
     1. INTERACTIVE SCATTER PLOT + REGRESSION LINE (N = 308)
     ------------------------------------------------------------------------ */
  let activeGrade = 'all';

  function renderScatter() {
    const stage = document.getElementById('scatterStage');
    stage.innerHTML = '';

    const W = 860, H = 430;
    const pad = { top: 24, right: 28, bottom: 54, left: 64 };
    const iw = W - pad.left - pad.right;
    const ih = H - pad.top - pad.bottom;

    const xMin = 20, xMax = 100;
    const yMin = 10, yMax = 58;
    const sx = (v) => pad.left + ((v - xMin) / (xMax - xMin)) * iw;
    const sy = (v) => pad.top + ih - ((v - yMin) / (yMax - yMin)) * ih;

    const svg = svgEl('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'FOMO ve Sınav Kaygısı saçılım grafiği' });

    // Gridlines Y
    for (let yv = 10; yv <= 55; yv += 5) {
      const yy = sy(yv);
      svg.appendChild(svgEl('line', { x1: pad.left, y1: yy, x2: W - pad.right, y2: yy, stroke: COLORS.grid, 'stroke-dasharray': '4 4' }));
      svg.appendChild(svgEl('text', { x: pad.left - 10, y: yy + 4, 'text-anchor': 'end', fill: COLORS.muted, 'font-size': 11.5 }, String(yv)));
    }
    // Gridlines X
    for (let xv = 20; xv <= 100; xv += 10) {
      const xx = sx(xv);
      svg.appendChild(svgEl('line', { x1: xx, y1: pad.top, x2: xx, y2: H - pad.bottom, stroke: COLORS.grid, 'stroke-dasharray': '4 4' }));
      svg.appendChild(svgEl('text', { x: xx, y: H - pad.bottom + 20, 'text-anchor': 'middle', fill: COLORS.muted, 'font-size': 11.5 }, String(xv)));
    }

    // Axes
    svg.appendChild(svgEl('line', { x1: pad.left, y1: H - pad.bottom, x2: W - pad.right, y2: H - pad.bottom, stroke: '#94a3b8', 'stroke-width': 1.2 }));
    svg.appendChild(svgEl('line', { x1: pad.left, y1: pad.top, x2: pad.left, y2: H - pad.bottom, stroke: '#94a3b8', 'stroke-width': 1.2 }));

    // Axis titles
    svg.appendChild(svgEl('text', { x: pad.left + iw / 2, y: H - 12, 'text-anchor': 'middle', fill: COLORS.navy, 'font-size': 12.5, 'font-weight': '700' }, 'FOMO Toplam Puanı (21 Madde, S26 Ters Kodlu)'));
    const yTitle = svgEl('text', { x: 18, y: pad.top + ih / 2, 'text-anchor': 'middle', fill: COLORS.navy, 'font-size': 12.5, 'font-weight': '700', transform: `rotate(-90 18 ${pad.top + ih / 2})` }, 'Westside Sınav Kaygısı Toplam Puanı (11–55)');
    svg.appendChild(yTitle);

    // Points
    DATA.scatter.forEach((pt) => {
      const match = activeGrade === 'all' || String(pt.g) === activeGrade;
      const col = activeGrade === 'all' ? COLORS.blue : COLORS.grades[pt.g];
      const c = svgEl('circle', {
        cx: sx(pt.x),
        cy: sy(pt.y),
        r: match ? 4.8 : 3.2,
        fill: match ? col : '#cbd5e1',
        'fill-opacity': match ? 0.65 : 0.28,
        stroke: match ? '#ffffff' : 'none',
        'stroke-width': 0.9,
        style: 'cursor:pointer; transition: r 0.12s;'
      });
      if (match) {
        c.addEventListener('mousemove', (e) => showTip(e, `<strong>${pt.g}. Sınıf Öğrencisi</strong><br/>FOMO Toplam: <strong>${pt.x}</strong><br/>Westside Sınav Kaygısı: <strong>${pt.y}</strong>`));
        c.addEventListener('mouseleave', hideTip);
      }
      svg.appendChild(c);
    });

    // Regression line y = 12.000 + 0.319x (from x=25 to x=95)
    const rx1 = 25, rx2 = 95;
    const ry1 = 12.0 + 0.319 * rx1;
    const ry2 = 12.0 + 0.319 * rx2;
    svg.appendChild(svgEl('line', {
      x1: sx(rx1), y1: sy(ry1), x2: sx(rx2), y2: sy(ry2),
      stroke: COLORS.coral, 'stroke-width': 3.2, 'stroke-linecap': 'round'
    }));

    // Callout badge inside chart
    const box = svgEl('rect', { x: pad.left + 14, y: pad.top + 10, width: 238, height: 64, rx: 10, fill: '#f8fafc', stroke: COLORS.navy, 'stroke-width': 1 });
    svg.appendChild(box);
    svg.appendChild(svgEl('text', { x: pad.left + 26, y: pad.top + 31, fill: COLORS.navy, 'font-size': 12, 'font-weight': '700' }, 'Pearson r = 0,476 (p < 0,001)'));
    svg.appendChild(svgEl('text', { x: pad.left + 26, y: pad.top + 48, fill: COLORS.teal, 'font-size': 11.5, 'font-weight': '700' }, 'R² = %22,7 • y = 12,00 + 0,319x'));
    svg.appendChild(svgEl('text', { x: pad.left + 26, y: pad.top + 64, fill: COLORS.muted, 'font-size': 10.8 }, 'Spearman rₛ = 0,450 (N = 308)'));

    stage.appendChild(svg);
  }

  /* ------------------------------------------------------------------------
     3. GRADE COMPARISONS (9–12) SIDE-BY-SIDE PANELS
     ------------------------------------------------------------------------ */
  function renderGrades() {
    const stage = document.getElementById('gradesStage');
    stage.innerHTML = '';

    const W = 860, H = 330;
    const svg = svgEl('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'Sınıf düzeylerine göre sınav kaygısı ve FOMO ortalamaları' });

    function drawPanel(offsetX, title, sub, keyMean, keySd, keyN, yMax, color) {
      const pw = 395, ph = 240;
      const px = offsetX + 46, py = 46;
      svg.appendChild(svgEl('text', { x: offsetX + 215, y: 20, 'text-anchor': 'middle', fill: COLORS.navy, 'font-size': 13, 'font-weight': '700' }, title));
      svg.appendChild(svgEl('text', { x: offsetX + 215, y: 36, 'text-anchor': 'middle', fill: COLORS.muted, 'font-size': 10.8 }, sub));

      const sy = (v) => py + ph - (v / yMax) * ph;
      const step = yMax <= 50 ? 10 : 20;
      for (let v = 0; v <= yMax; v += step) {
        const yy = sy(v);
        svg.appendChild(svgEl('line', { x1: px, y1: yy, x2: px + pw - 50, y2: yy, stroke: COLORS.grid, 'stroke-dasharray': '3 3' }));
        svg.appendChild(svgEl('text', { x: px - 8, y: yy + 4, 'text-anchor': 'end', fill: COLORS.muted, 'font-size': 11 }, String(v)));
      }

      const slotW = (pw - 50) / 4;
      DATA.grades.forEach((g, i) => {
        const val = g[keyMean];
        const bw = 46;
        const bx = px + i * slotW + (slotW - bw) / 2;
        const by = sy(val);
        const bh = py + ph - by;
        const rect = svgEl('rect', { x: bx, y: by, width: bw, height: bh, rx: 6, fill: color, 'fill-opacity': 0.88, style: 'cursor:pointer;' });
        rect.addEventListener('mousemove', (e) => showTip(e, `<strong>${g.grade}</strong><br/>Ortalama: <strong>${val.toFixed(2).replace('.', ',')}</strong> ± ${g[keySd].toFixed(2).replace('.', ',')}<br/>Geçerli <em>n</em> = ${g[keyN]}`));
        rect.addEventListener('mouseleave', hideTip);
        svg.appendChild(rect);

        svg.appendChild(svgEl('text', { x: bx + bw / 2, y: by - 7, 'text-anchor': 'middle', fill: COLORS.navy, 'font-size': 11.5, 'font-weight': '700' }, val.toFixed(2).replace('.', ',')));
        svg.appendChild(svgEl('text', { x: bx + bw / 2, y: py + ph + 18, 'text-anchor': 'middle', fill: COLORS.navy, 'font-size': 11.5, 'font-weight': '600' }, g.grade));
      });
    }

    drawPanel(0, 'Sınav Kaygısı (Westside Toplam)', 'ANOVA F(3, 310) = 0,769, p = 0,512 (Fark yok)', 'wsMean', 'wsSd', 'wsN', 45, COLORS.blue);
    drawPanel(430, 'FOMO Toplam (S26 Ters)', 'ANOVA F(3, 309) = 1,538, p = 0,205 (Fark yok)', 'fomoMean', 'fomoSd', 'fomoN', 80, COLORS.teal);

    stage.appendChild(svg);
  }

  /* ------------------------------------------------------------------------
     4. DIGITAL USAGE GROUPS (S2–S5) WITH BONFERRONI α = 0,0125
     ------------------------------------------------------------------------ */
  let activeUsage = 'S4';

  function renderUsage() {
    const stage = document.getElementById('usageStage');
    const titleEl = document.getElementById('usageChartTitle');
    stage.innerHTML = '';

    const spec = DATA.usage[activeUsage];
    titleEl.textContent = `${spec.title} — ${spec.p}`;

    const W = 860, H = 330;
    const pad = { top: 34, right: 32, bottom: 54, left: 64 };
    const iw = W - pad.left - pad.right;
    const ih = H - pad.top - pad.bottom;
    const yMax = 85;
    const sy = (v) => pad.top + ih - (v / yMax) * ih;

    const svg = svgEl('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': spec.title });

    for (let v = 0; v <= 80; v += 20) {
      const yy = sy(v);
      svg.appendChild(svgEl('line', { x1: pad.left, y1: yy, x2: W - pad.right, y2: yy, stroke: COLORS.grid, 'stroke-dasharray': '4 4' }));
      svg.appendChild(svgEl('text', { x: pad.left - 10, y: yy + 4, 'text-anchor': 'end', fill: COLORS.muted, 'font-size': 11.5 }, String(v)));
    }

    const groups = spec.groups;
    const slotW = iw / groups.length;
    const barColor = spec.sig ? COLORS.teal : COLORS.amber;

    groups.forEach((g, i) => {
      const bw = Math.min(78, slotW * 0.56);
      const bx = pad.left + i * slotW + (slotW - bw) / 2;
      const by = sy(g.mean);
      const bh = pad.top + ih - by;

      const rect = svgEl('rect', { x: bx, y: by, width: bw, height: bh, rx: 7, fill: barColor, 'fill-opacity': 0.88, style: 'cursor:pointer;' });
      rect.addEventListener('mousemove', (e) => showTip(e, `<strong>${activeUsage}: ${g.label}</strong><br/>FOMO Ort.: <strong>${g.mean.toFixed(2).replace('.', ',')}</strong> ± ${g.sd.toFixed(2).replace('.', ',')}<br/>Öğrenci Sayısı: <em>n</em> = ${g.n}`));
      rect.addEventListener('mouseleave', hideTip);
      svg.appendChild(rect);

      svg.appendChild(svgEl('text', { x: bx + bw / 2, y: by - 8, 'text-anchor': 'middle', fill: COLORS.navy, 'font-size': 12.5, 'font-weight': '800' }, g.mean.toFixed(2).replace('.', ',')));
      svg.appendChild(svgEl('text', { x: bx + bw / 2, y: pad.top + ih + 20, 'text-anchor': 'middle', fill: COLORS.navy, 'font-size': 12, 'font-weight': '700' }, g.label));
      svg.appendChild(svgEl('text', { x: bx + bw / 2, y: pad.top + ih + 38, 'text-anchor': 'middle', fill: COLORS.muted, 'font-size': 10.8 }, `n = ${g.n}`));
    });

    svg.appendChild(svgEl('text', {
      x: 18, y: pad.top + ih / 2, 'text-anchor': 'middle', fill: COLORS.navy, 'font-size': 12, 'font-weight': '700',
      transform: `rotate(-90 18 ${pad.top + ih / 2})`
    }, 'FOMO Ortalama Puanı'));

    stage.appendChild(svg);
  }

  /* ------------------------------------------------------------------------
     5. NON-DIAGNOSTIC DIGITAL SELF-REGULATION TOOL
     ------------------------------------------------------------------------ */
  const sliders = [
    { id: 'sl-notif', out: 'val-notif', short: 'Bildirim Kontrolü', title: 'Bildirim Yönetimi & Çalışma Bloğu', tip: 'Ders çalışırken telefonu farklı bir odada veya "Rahatsız Etme" modunda tutarak 25–30 dakikalık kesintisiz odaklanma blokları uygula.', keep: 'Ders çalışırken bildirimleri kontrol altında tutabiliyorsun; mevcut odaklanma rutinini korumaya devam et.' },
    { id: 'sl-night', out: 'val-night', short: 'Akşam Ekranı', title: 'Akşam JOMO Rutini (19.00–07.00)', tip: 'JOMO farkındalık önerisindeki gibi akşam belirli bir saatten sonra sosyal medya ve mesajlaşma uygulamalarına ara vererek uyku ve zihin dinlenmesini destekle.', keep: 'Akşam ve uyku öncesi ekran sınırın dengeli görünüyor; bu rutin uyku kaliteni ve ertesi günkü dikkatini destekler.' },
    { id: 'sl-postexam', out: 'val-postexam', short: 'Sınav Sonrası (WS11)', title: 'Sınav Sonrası Ruminasyonu Azaltma (WS11)', tip: 'Araştırmada en yüksek ortalama WS11 maddesinde görüldü. Sınav bittikten sonra soruları tekrar tekrar tartışmak yerine kısa bir dinlenme molasıyla bir sonraki hedefe geç.', keep: 'Sınav sonrasında süreci geride bırakabiliyorsun; bu yaklaşım zihinsel yorgunluğu azaltmada oldukça etkilidir.' },
    { id: 'sl-recall', out: 'val-recall', short: 'Hatırlama (WS2/WS3)', title: 'Aktif Geri Çağırma & Bilişsel Yeniden Yapılandırma (WS2/WS3)', tip: 'Konuyu yalnızca okuyarak değil kendi cümlelerinle özetleyerek ve deneme pratiğiyle çalışmak, sınav anında "unutacağım/yanlış yapıyorum" düşüncelerini zayıflatır.', keep: 'Sınav anında hatırlama ve kendine güven konusunda dengeli bir akışın var; düzenli tekrar pratiğini sürdürebilirsin.' },
    { id: 'sl-social', out: 'val-social', short: 'Gündem / FOMO', title: 'Sosyal Karşılaştırmayı Fark Etme (FOMO → JOMO)', tip: 'Başkalarının seçilmiş anlarını takip etme baskısı yerine kendi çalışma tempona odaklan; planlı kısa dijital molalarla denge kur.', keep: 'Sosyal medyadaki akışı kaçırma baskısından büyük ölçüde bağımsız kalabiliyorsun; JOMO dengeni sürdür.' }
  ];

  let showAllTips = false;

  function updateSelfReg() {
    const scored = sliders.map((s) => {
      const val = Number(document.getElementById(s.id).value);
      document.getElementById(s.out).textContent = `${val} / 5`;
      return { ...s, val };
    });

    // Continuous 5-area visual profile (no categorical low/medium/high labels!)
    const mini = document.getElementById('miniProfile');
    if (mini) {
      mini.innerHTML = scored.map((s) => `
        <div class="mini-row">
          <span>${s.short}</span>
          <div class="mini-bar-track"><div class="mini-bar-fill" style="width:${(s.val / 5) * 100}%"></div></div>
          <strong style="text-align:right; color:var(--navy);">${s.val}/5</strong>
        </div>
      `).join('');
    }

    const sorted = scored.slice().sort((a, b) => b.val - a.val);
    const displayed = showAllTips ? sorted : sorted.slice(0, 3);
    const list = document.getElementById('tipsOutput');
    list.innerHTML = '';
    displayed.forEach((item) => {
      const li = document.createElement('li');
      const body = item.val <= 2 ? item.keep : item.tip;
      li.innerHTML = `<strong>${item.title} (${item.val}/5)</strong>${body}`;
      list.appendChild(li);
    });
  }

  /* ------------------------------------------------------------------------
     4. CROSS-CORRELATION MATRIX HEATMAP (S6–S26 × WS1–WS11)
     ------------------------------------------------------------------------ */
  let activeCorrMethod = 'pearson';

  function corrCellStyle(v) {
    if (v < 0) {
      const t = Math.min(1, Math.abs(v) / 0.12);
      const r = Math.round(244 - 60 * t);
      const g = Math.round(247 - 39 * t);
      const b = Math.round(250 - 18 * t);
      return { bg: `rgb(${r},${g},${b})`, fg: '#12263f' };
    }
    if (v < 0.28) {
      const t = v / 0.28;
      const r = Math.round(244 - (244 - 78) * t);
      const g = Math.round(247 - (247 - 165) * t);
      const b = Math.round(250 - (250 - 158) * t);
      return { bg: `rgb(${r},${g},${b})`, fg: t > 0.72 ? '#ffffff' : '#12263f' };
    }
    const t = Math.min(1, (v - 0.28) / 0.20);
    const r = Math.round(224 - (224 - 201) * t);
    const g = Math.round(145 - (145 - 76) * t);
    const b = Math.round(108 - (108 - 44) * t);
    return { bg: `rgb(${r},${g},${b})`, fg: '#ffffff' };
  }

  function renderCrossCorr() {
    const stage = document.getElementById('crossCorrStage');
    const titleEl = document.getElementById('crossCorrTitle');
    if (!stage || !DATA.crossCorr) return;

    const cc = DATA.crossCorr;
    const mat = activeCorrMethod === 'pearson' ? cc.pearson : cc.spearman;
    const methodLabel = activeCorrMethod === 'pearson' ? 'Pearson r' : 'Spearman rₛ';
    titleEl.textContent = `Çapraz Korelasyon Matrisi: FOMO (S6–S26) × Westside (WS1–WS11) — ${methodLabel}`;

    const wsMap = {};
    (DATA.wsItems || []).forEach((w) => { wsMap[w.code] = w.label; });

    const table = document.createElement('table');
    table.className = 'heatmap-table';
    table.setAttribute('aria-label', titleEl.textContent);

    const thead = document.createElement('thead');
    const hr = document.createElement('tr');
    const corner = document.createElement('th');
    corner.className = 'corner-head';
    corner.textContent = 'FOMO \\ WS';
    hr.appendChild(corner);

    cc.cols.forEach((col) => {
      const th = document.createElement('th');
      th.textContent = col;
      th.title = wsMap[col] || col;
      hr.appendChild(th);
    });
    thead.appendChild(hr);
    table.appendChild(thead);

    const tbody = document.createElement('tbody');
    cc.rows.forEach((rowLabel, ri) => {
      const tr = document.createElement('tr');
      const rth = document.createElement('th');
      rth.className = 'row-head';
      rth.textContent = rowLabel;
      tr.appendChild(rth);

      cc.cols.forEach((colLabel, ci) => {
        const val = mat[ri][ci];
        const pVal = cc.pearson[ri][ci];
        const sVal = cc.spearman[ri][ci];
        const nVal = cc.n[ri][ci];
        const st = corrCellStyle(val);
        const td = document.createElement('td');
        td.className = 'hm-cell';
        td.style.backgroundColor = st.bg;
        td.style.color = st.fg;
        td.textContent = val.toFixed(2).replace('.', ',');

        const wsDesc = wsMap[colLabel] ? `<br/><span style="opacity:0.85; font-size:0.74rem;">${wsMap[colLabel]}</span>` : '';
        td.addEventListener('mousemove', (e) => showTip(
          e,
          `<strong>${rowLabel} × ${colLabel}</strong>${wsDesc}<br/>Pearson <em>r</em> = <strong>${pVal.toFixed(3).replace('.', ',')}</strong> • Spearman <em>r<sub>s</sub></em> = <strong>${sVal.toFixed(3).replace('.', ',')}</strong><br/>Geçerli <em>n</em> = ${nVal}`
        ));
        td.addEventListener('mouseleave', hideTip);
        tr.appendChild(td);
      });
      tbody.appendChild(tr);
    });
    table.appendChild(tbody);

    stage.innerHTML = '';
    stage.appendChild(table);
  }

  /* ------------------------------------------------------------------------
     4B. SENSITIVITY ANALYSIS COMPARISON CHART (21 vs 19 ITEMS, N = 308)
     ------------------------------------------------------------------------ */
  function renderSensitivity() {
    const stage = document.getElementById('sensitivityStage');
    if (!stage) return;
    stage.innerHTML = '';

    const metrics = [
      { label: 'Pearson r', full: 0.476, reduced: 0.421, max: 0.6, fmt: (v) => v.toFixed(3).replace('.', ','), note: 'Δr = −0,055 (−%11,6 göreli)' },
      { label: 'Spearman rₛ', full: 0.450, reduced: 0.407, max: 0.6, fmt: (v) => v.toFixed(3).replace('.', ','), note: 'Δrₛ = −0,044 (−%9,7 göreli)' },
      { label: 'Açıklanan Varyans (R²)', full: 22.7, reduced: 17.8, max: 30, fmt: (v) => `%${v.toFixed(1).replace('.', ',')}`, note: 'Varyansın %78,2’si korunuyor' },
      { label: 'Cronbach α', full: 0.854, reduced: 0.847, max: 1.0, fmt: (v) => v.toFixed(3).replace('.', ','), note: 'Δα = −0,007 (yüksek güvenirlik)' }
    ];

    const W = 860, H = 290;
    const pad = { top: 44, right: 32, bottom: 32, left: 32 };
    const svg = svgEl('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'Duyarlılık analizi karşılaştırma grafiği' });

    // Legend
    const legX = pad.left;
    svg.appendChild(svgEl('rect', { x: legX, y: 12, width: 14, height: 14, rx: 3, fill: COLORS.navy }));
    svg.appendChild(svgEl('text', { x: legX + 20, y: 23, fill: COLORS.navy, 'font-size': 11.8, 'font-weight': '700' }, 'Tam Ölçek (21 Madde, S26 ters)'));
    svg.appendChild(svgEl('rect', { x: legX + 230, y: 12, width: 14, height: 14, rx: 3, fill: COLORS.teal }));
    svg.appendChild(svgEl('text', { x: legX + 250, y: 23, fill: COLORS.teal, 'font-size': 11.8, 'font-weight': '700' }, 'Duyarlılık Modeli (19 Madde, S15 & S16 Hariç)'));

    const colW = (W - pad.left - pad.right) / metrics.length;
    const chartTop = pad.top + 16;
    const chartH = 152;
    const baseY = chartTop + chartH;

    metrics.forEach((m, i) => {
      const cx = pad.left + i * colW + colW / 2;
      const bw = 44;
      const gap = 12;

      // Subtle panel background
      svg.appendChild(svgEl('rect', {
        x: pad.left + i * colW + 8, y: pad.top, width: colW - 16, height: H - pad.top - 10,
        rx: 10, fill: '#f8fafc', stroke: COLORS.grid, 'stroke-width': 1
      }));

      // Baseline
      svg.appendChild(svgEl('line', {
        x1: pad.left + i * colW + 22, y1: baseY, x2: pad.left + (i + 1) * colW - 22, y2: baseY,
        stroke: '#cbd5e1', 'stroke-width': 1.2
      }));

      const h1 = (m.full / m.max) * (chartH - 28);
      const h2 = (m.reduced / m.max) * (chartH - 28);
      const x1 = cx - bw - gap / 2;
      const x2 = cx + gap / 2;

      const r1 = svgEl('rect', { x: x1, y: baseY - h1, width: bw, height: h1, rx: 6, fill: COLORS.navy, 'fill-opacity': 0.9, style: 'cursor:pointer;' });
      r1.addEventListener('mousemove', (e) => showTip(e, `<strong>${m.label}</strong><br/>Tam Ölçek (21 Madde): <strong>${m.fmt(m.full)}</strong><br/><em>${m.note}</em>`));
      r1.addEventListener('mouseleave', hideTip);
      svg.appendChild(r1);
      svg.appendChild(svgEl('text', { x: x1 + bw / 2, y: baseY - h1 - 7, 'text-anchor': 'middle', fill: COLORS.navy, 'font-size': 11.5, 'font-weight': '800' }, m.fmt(m.full)));

      const r2 = svgEl('rect', { x: x2, y: baseY - h2, width: bw, height: h2, rx: 6, fill: COLORS.teal, 'fill-opacity': 0.9, style: 'cursor:pointer;' });
      r2.addEventListener('mousemove', (e) => showTip(e, `<strong>${m.label}</strong><br/>S15 & S16 Hariç (19 Madde): <strong>${m.fmt(m.reduced)}</strong><br/><em>${m.note}</em>`));
      r2.addEventListener('mouseleave', hideTip);
      svg.appendChild(r2);
      svg.appendChild(svgEl('text', { x: x2 + bw / 2, y: baseY - h2 - 7, 'text-anchor': 'middle', fill: COLORS.teal, 'font-size': 11.5, 'font-weight': '800' }, m.fmt(m.reduced)));

      svg.appendChild(svgEl('text', { x: cx, y: baseY + 20, 'text-anchor': 'middle', fill: COLORS.navy, 'font-size': 12, 'font-weight': '700' }, m.label));
      svg.appendChild(svgEl('text', { x: cx, y: baseY + 37, 'text-anchor': 'middle', fill: COLORS.muted, 'font-size': 10.2 }, m.note));
    });

    stage.appendChild(svg);
  }

  /* ------------------------------------------------------------------------
     5. EVENT WIRING (TABS, FILTERS, LIGHTBOX, REFERENCES, MOBILE MENU)
     ------------------------------------------------------------------------ */
  document.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tab-btn').forEach((b) => { b.classList.remove('active'); b.setAttribute('aria-selected', 'false'); });
      document.querySelectorAll('.tab-panel').forEach((p) => p.classList.remove('active'));
      btn.classList.add('active');
      btn.setAttribute('aria-selected', 'true');
      document.getElementById(btn.dataset.tab).classList.add('active');
    });
  });

  document.querySelectorAll('#gradeFilterGroup .pill-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#gradeFilterGroup .pill-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      activeGrade = btn.dataset.grade;
      renderScatter();
    });
  });

  document.querySelectorAll('#usageSelectGroup .pill-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#usageSelectGroup .pill-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      activeUsage = btn.dataset.var;
      renderUsage();
    });
  });

  document.querySelectorAll('#corrMethodGroup .pill-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#corrMethodGroup .pill-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      activeCorrMethod = btn.dataset.method;
      renderCrossCorr();
    });
  });

  sliders.forEach((s) => document.getElementById(s.id).addEventListener('input', updateSelfReg));

  const resetBtn = document.getElementById('resetSlidersBtn');
  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      sliders.forEach((s) => { document.getElementById(s.id).value = 3; });
      updateSelfReg();
    });
  }

  const toggleBtn = document.getElementById('toggleAllTipsBtn');
  if (toggleBtn) {
    toggleBtn.addEventListener('click', () => {
      showAllTips = !showAllTips;
      toggleBtn.textContent = showAllTips ? 'Tüm 5 Alan Açık' : 'Öncelikli 3 Öneri';
      updateSelfReg();
    });
  }

  // Lightbox
  const lightbox = document.getElementById('lightbox');
  const posterOpen = document.getElementById('posterOpen');
  posterOpen.addEventListener('click', () => { lightbox.classList.add('open'); lightbox.setAttribute('aria-hidden', 'false'); });
  posterOpen.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); posterOpen.click(); } });
  lightbox.addEventListener('click', () => { lightbox.classList.remove('open'); lightbox.setAttribute('aria-hidden', 'true'); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') lightbox.classList.remove('open'); });

  // References search & copy
  const refSearch = document.getElementById('refSearch');
  const refItems = Array.from(document.querySelectorAll('#refList li'));
  refSearch.addEventListener('input', () => {
    const q = refSearch.value.trim().toLowerCase();
    refItems.forEach((li) => {
      li.style.display = li.textContent.toLowerCase().includes(q) ? '' : 'none';
    });
  });

  const copyBtn = document.getElementById('copyRefsBtn');
  copyBtn.addEventListener('click', () => {
    const text = refItems.map((li) => li.textContent.trim()).join('\n\n');
    navigator.clipboard.writeText(text).then(() => {
      const orig = copyBtn.textContent;
      copyBtn.textContent = 'Kopyalandı ✓';
      setTimeout(() => { copyBtn.textContent = orig; }, 1800);
    });
  });

  // Mobile nav
  const navToggle = document.getElementById('navToggle');
  const navLinks = document.getElementById('navLinks');
  navToggle.addEventListener('click', () => navLinks.classList.toggle('open'));
  navLinks.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => navLinks.classList.remove('open')));

  // Initial renders
  renderScatter();
  renderGrades();
  renderUsage();
  renderCrossCorr();
  renderSensitivity();
  updateSelfReg();
})();
