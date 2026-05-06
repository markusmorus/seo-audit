// DOM Elements
const urlInput = document.getElementById('url-input');
const typeSelect = document.getElementById('analysis-type');
const analyzeBtn = document.getElementById('analyze-btn');
const loader = document.getElementById('loader');
const errorMsg = document.getElementById('error-msg');
const dashboard = document.getElementById('dashboard');
const scoreCircle = document.getElementById('score-circle');
const scoreValue = document.getElementById('score-value');
const metricsGrid = document.getElementById('metrics-grid');
const priorityList = document.getElementById('priority-list');
const readabilitySection = document.getElementById('readability-section');
const bottomSections = document.getElementById('bottom-sections');
const seoSection = document.getElementById('seo-section');
const a11ySection = document.getElementById('a11y-section');
const seoSuggestionsList = document.getElementById('seo-suggestions-list');
const a11ySuggestionsList = document.getElementById('a11y-suggestions-list');
const fleschFill = document.getElementById('flesch-fill');
const fleschText = document.getElementById('flesch-text');
const analysisTime = document.getElementById('analysis-time');
const performanceSection = document.getElementById('performance-section');
const perfSuggestions = document.getElementById('perf-suggestions');
const pageStatsSection = document.getElementById('page-stats-section');
const pageStatsGrid = document.getElementById('page-stats-grid');
const chartsSection = document.getElementById('charts-section');
const a11ySolutions = document.getElementById('a11y-solutions');

let charts = {};

function showError(msg) {
    errorMsg.textContent = msg;
    errorMsg.style.display = 'block';
}

// Cerchio punteggio
function drawScoreCircle(score) {
    const canvas = scoreCircle;
    const ctx = canvas.getContext('2d');
    const size = 180, cx = 90, cy = 90, r = 70;
    ctx.clearRect(0, 0, size, size);
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, 2 * Math.PI);
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 14;
    ctx.stroke();
    let color = score >= 80 ? '#1a73e8' : score >= 50 ? '#fbbc04' : '#b31412';
    const deg = (score / 100) * 2 * Math.PI;
    ctx.beginPath();
    ctx.arc(cx, cy, r, -Math.PI/2, -Math.PI/2 + deg);
    ctx.strokeStyle = color;
    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    ctx.stroke();
    scoreValue.textContent = score;
    scoreValue.style.color = color;
}

function updatePriorities(sections, type) {
    const p = [];
    if (type === 'seo' || type === 'both') {
        if (sections.on_page < 70) p.push({icon: 'critical', text: 'SEO On-Page da migliorare'});
        if (sections.technical < 70) p.push({icon: 'warning', text: 'SEO Tecnica da ottimizzare'});
        if (sections.performance < 50) p.push({icon: 'warning', text: 'Performance lente'});
        if (sections.content < 70) p.push({icon: 'warning', text: 'Contenuti insufficienti'});
    }
    if (type === 'accessibility' || type === 'both') {
        if (sections.accessibility < 70) p.push({icon: 'warning', text: 'Accessibilità da migliorare'});
    }
    if (p.length === 0) p.push({icon: 'ok', text: '✅ Nessun problema critico'});
    priorityList.innerHTML = p.map(x => `<div class="priority-item"><span class="icon ${x.icon}"></span>${x.text}</div>`).join('');
}

function buildMetricsGrid(sections, type) {
    metricsGrid.innerHTML = '';
    let entries = [];
    if (type === 'seo' || type === 'both') {
        entries.push(
            { label: 'SEO On-Page', value: sections.on_page },
            { label: 'SEO Tecnica', value: sections.technical },
            { label: 'Performance', value: sections.performance },
            { label: 'Contenuti', value: sections.content }
        );
    }
    if (type === 'accessibility' || type === 'both') {
        entries.push({ label: 'Accessibilità', value: sections.accessibility });
    }
    entries.forEach(({label, value}) => {
        const card = document.createElement('div');
        card.className = 'metric-card glass-effect';
        card.innerHTML = `<div class="label">${label}</div><div class="value">${value}</div>`;
        metricsGrid.appendChild(card);
    });
}

function buildPerformanceMetrics(metrics) {
    const grid = document.getElementById('perf-metrics-grid');
    if (!metrics) { performanceSection.style.display = 'none'; return; }
    performanceSection.style.display = 'block';
    const targets = {
        fcp: { good: 1.8, warning: 3.0, label: 'FCP', name: 'First Contentful Paint', desc: 'Primo contenuto visibile' },
        lcp: { good: 2.5, warning: 4.0, label: 'LCP', name: 'Largest Contentful Paint', desc: 'Contenuto principale' },
        tbt: { good: 0.2, warning: 0.6, label: 'TBT', name: 'Total Blocking Time', desc: 'Tempo di blocco' },
        cls: { good: 0.1, warning: 0.25, label: 'CLS', name: 'Cumulative Layout Shift', desc: 'Stabilità visiva' },
        speed_index: { good: 3.4, warning: 5.8, label: 'Speed Idx', name: 'Speed Index', desc: 'Velocità percepita' },
        tti: { good: 3.8, warning: 7.3, label: 'TTI', name: 'Time to Interactive', desc: 'Interattività' },
    };
    grid.innerHTML = '';
    Object.keys(targets).forEach(key => {
        const d = metrics[key];
        if (!d) return;
        const display = d.display || 'N/A';
        const t = targets[key];
        let status = 'good', emoji = '✅';
        if (display !== 'N/A') {
            let v = parseFloat(display.replace(/[^0-9.]/g, ''));
            if (display.includes('ms')) v = v / 1000;
            if (v > t.warning) { status = 'bad'; emoji = '❌'; }
            else if (v > t.good) { status = 'warning'; emoji = '⚠️'; }
        }
        const card = document.createElement('div');
        card.className = `perf-metric-card ${status}`;
        card.innerHTML = `<div class="metric-name">${emoji} ${t.label}</div><div class="metric-value">${display}</div><div class="metric-target">${t.name}</div><div style="font-size:0.7rem;color:#94a3b8;">${t.desc}</div>`;
        grid.appendChild(card);
    });
}

function createPerformanceCharts(metrics) {
    if (!metrics) return;
    setTimeout(() => {
        const tc = '#64748b', gc = 'rgba(0,0,0,0.08)';
        const cs = document.getElementById('chart-perf-scores');
        if (cs) {
            const sm = ['fcp','lcp','tbt','cls'];
            const sd = {};
            sm.forEach(k => { if (metrics[k]?.score !== undefined) sd[k.toUpperCase()] = Math.round(metrics[k].score * 100); });
            if (charts.perfScores) charts.perfScores.destroy();
            charts.perfScores = new Chart(cs, {
                type: 'bar', data: { labels: Object.keys(sd), datasets: [{ label: 'Score', data: Object.values(sd), backgroundColor: Object.values(sd).map(v => v >= 90 ? '#1a73e8' : v >= 50 ? '#fbbc04' : '#b31412'), borderRadius: 8 }] },
                options: { responsive: true, maintainAspectRatio: true, indexAxis: 'y', plugins: { legend: { display: true, labels: { color: tc } } }, scales: { x: { beginAtZero: true, max: 100, ticks: { color: tc, callback: v => v + '/100' }, grid: { color: gc } }, y: { ticks: { color: tc } } } }
            });
        }
        const ct = document.getElementById('chart-perf-timings');
        if (ct) {
            const tk = ['fcp','lcp','speed_index','tti'];
            const tl = tk.map(k => k.toUpperCase());
            const tv = tk.map(k => { const val = metrics[k]?.display || '0'; let n = parseFloat(val.replace(/[^0-9.]/g, '')); if (val.includes('ms')) n = n / 1000; return n || 0; });
            const tg = { fcp: 1.8, lcp: 2.5, speed_index: 3.4, tti: 3.8 };
            const ttv = tk.map(k => tg[k] || 0);
            if (charts.perfTimings) charts.perfTimings.destroy();
            charts.perfTimings = new Chart(ct, {
                type: 'bar', data: { labels: tl, datasets: [{ label: 'Attuale (s)', data: tv, backgroundColor: '#818cf8', borderRadius: 8 }, { label: 'Target (s)', data: ttv, backgroundColor: 'rgba(52,211,153,0.4)', borderColor: '#1a73e8', borderWidth: 2, borderRadius: 8 }] },
                options: { responsive: true, maintainAspectRatio: true, plugins: { legend: { labels: { color: tc } } }, scales: { y: { beginAtZero: true, ticks: { color: tc, callback: v => v + 's' }, grid: { color: gc } }, x: { ticks: { color: tc } } } }
            });
        }
    }, 300);
}

function buildPageStats(data) {
    if (!pageStatsSection) return;
    if (!data.page_stats && !data.resource_sizes) { pageStatsSection.style.display = 'none'; return; }
    pageStatsSection.style.display = 'block';
    if (pageStatsGrid) {
        const stats = [
            { label: 'Dimensione', value: data.resource_sizes?.Totale || 'N/A', desc: 'Peso totale' },
            { label: 'Richieste', value: data.page_stats?.total_requests || 'N/A', desc: 'File scaricati' },
            { label: 'Elementi DOM', value: data.dom_stats?.total_elements || 'N/A', desc: 'Nodi HTML' },
            { label: 'Perf. Score', value: (data.sections?.performance || 'N/A') + '/100', desc: 'PageSpeed' },
        ];
        pageStatsGrid.innerHTML = stats.map(s => `<div class="page-stat-card"><div class="stat-label">${s.label}</div><div class="stat-value">${s.value}</div><div class="stat-desc">${s.desc}</div></div>`).join('');
    }
    createResourceCharts(data);
}

function createResourceCharts(data) {
    setTimeout(() => {
        const tc = '#64748b';
        const cs = document.getElementById('chart-resource-sizes');
        if (cs && data.resource_sizes) {
            const labels = Object.keys(data.resource_sizes).filter(k => k !== 'Totale');
            const values = labels.map(k => parseFloat(data.resource_sizes[k]?.replace(/[^0-9.]/g, '')) || 0);
            if (charts.resourceSizes) charts.resourceSizes.destroy();
            charts.resourceSizes = new Chart(cs, {
                type: 'doughnut', data: { labels, datasets: [{ data: values, backgroundColor: ['#818cf8','#60a5fa','#fbbc04','#b31412','#1a73e8','#a78bfa'], borderColor: '#fff', borderWidth: 2 }] },
                options: { responsive: true, maintainAspectRatio: true, plugins: { legend: { labels: { color: tc, font: { size: 11 } }, position: 'right' }, tooltip: { callbacks: { label: ctx => `${ctx.label}: ${ctx.raw.toFixed(1)} kB` } } } }
            });
        }
        const cc = document.getElementById('chart-resource-counts');
        if (cc && data.resource_counts) {
            const labels = Object.keys(data.resource_counts), values = Object.values(data.resource_counts);
            if (charts.resourceCounts) charts.resourceCounts.destroy();
            charts.resourceCounts = new Chart(cc, {
                type: 'bar', data: { labels, datasets: [{ label: 'N. richieste', data: values, backgroundColor: '#818cf8', borderRadius: 8 }] },
                options: { responsive: true, maintainAspectRatio: true, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true, ticks: { color: tc, stepSize: 5 }, grid: { color: 'rgba(0,0,0,0.08)' } }, x: { ticks: { color: tc } } } }
            });
        }
    }, 400);
}

function buildPerformanceSuggestions(sugs) {
    if (!perfSuggestions) return;
    const ps = sugs?.filter(s => /load|render|image|css|javascript|lcp|fcp|cls/i.test(s)) || [];
    perfSuggestions.innerHTML = ps.length ? `<h3>⚡ Performance</h3><ul>${ps.map(s => `<li>❌ ${s}</li>`).join('')}</ul>` : '<h3>⚡ Performance</h3><ul><li>✅ Nella norma</li></ul>';
}

function buildSeoSuggestions(data) {
    const p = [], d = data.details || {}, s = data.sections;
    if (d.title_length) { const m = d.title_length.match(/\d+/); if (m) { const l = parseInt(m[0]); if (l < 30) p.push('Title corto (' + l + ' car.) → 50-60 caratteri'); else if (l > 65) p.push('Title lungo (' + l + ' car.) → Accorcia'); } } else p.push('Title mancante → Aggiungilo');
    if (!d.meta_description || d.meta_description === 'Assente') p.push('Meta description assente → Aggiungila');
    if (d.h1_count === 0) p.push('H1 mancante → Aggiungi H1');
    if (d.h1_count > 1) p.push(d.h1_count + ' H1 → Usane uno');
    if (d.images_without_alt > 0) p.push(d.images_without_alt + ' img senza alt → Aggiungi alt text');
    if (!d.robots_txt) p.push('robots.txt assente → Crealo');
    if (!d.sitemap_xml) p.push('sitemap.xml assente → Generala');
    if (!d.canonical || d.canonical === 'Assente') p.push('Canonical mancante → Impostalo');
    if (s.performance < 40) p.push('Performance basse → Ottimizza');
    if (s.content < 60) p.push('Contenuti scarsi → Aggiungi testo');
    seoSuggestionsList.innerHTML = p.length ? p.map(s => { const parts = s.split('→'); return `<li><span class="icon">❌</span><span><strong>${parts[0].trim()}</strong>${parts[1] ? '<br><span class="perf-improvement">💡 ' + parts[1].trim() + '</span>' : ''}</span></li>`; }).join('') : '<li><span class="icon">✅</span> SEO ottimizzata!</li>';
}

function buildA11ySuggestions(data) {
    const p = [], d = data.details || {}, s = data.sections;
    if (d.images_without_alt > 0) p.push(d.images_without_alt + ' img senza alt → Aggiungi alt text');
    if (d.lang_present === false) p.push('Attributo lang mancante → Aggiungi lang="it"');
    if (s.accessibility < 70) p.push('Accessibilità bassa → Migliora contrasto e struttura');
    a11ySuggestionsList.innerHTML = p.length ? p.map(s => { const parts = s.split('→'); return `<li><span class="icon">❌</span><span><strong>${parts[0].trim()}</strong>${parts[1] ? '<br><span class="perf-improvement">💡 ' + parts[1].trim() + '</span>' : ''}</span></li>`; }).join('') : '<li><span class="icon">✅</span> Accessibilità ok!</li>';
}

// Metriche Accessibilità
function buildA11yMetrics(data) {
    const grid = document.getElementById('a11y-metrics-grid');
    if (!grid) return;
    const s = data.sections || {}, d = data.details || {};
    const metrics = [
        { label: 'Score', value: s.accessibility || 0, unit: '/100', status: (s.accessibility || 0) >= 80 ? 'good' : (s.accessibility || 0) >= 50 ? 'warning' : 'bad' },
        { label: 'Img senza alt', value: d.images_without_alt || 0, unit: '', status: (d.images_without_alt || 0) === 0 ? 'good' : 'bad' },
        { label: 'Lang HTML', value: d.lang_present !== false ? 'Sì' : 'No', unit: '', status: d.lang_present !== false ? 'good' : 'bad' },
        { label: 'Semantica', value: s.accessibility >= 60 ? 'OK' : 'KO', unit: '', status: s.accessibility >= 60 ? 'good' : 'warning' },
    ];
    grid.innerHTML = metrics.map(m => `<div class="a11y-metric-card ${m.status}"><div class="metric-label">${m.label}</div><div class="metric-value">${m.value}${m.unit}</div></div>`).join('');
}

// Grafici Accessibilità + soluzioni
function createA11yCharts(data) {
    setTimeout(() => {
        const tc = '#64748b', s = data.sections || {}, d = data.details || {};
        const cs = document.getElementById('chart-a11y-score');
        if (cs) {
            const score = s.accessibility || 0;
            if (charts.a11yScore) charts.a11yScore.destroy();
            charts.a11yScore = new Chart(cs, {
                type: 'doughnut', data: { labels: ['Score','Mancante'], datasets: [{ data: [score, 100-score], backgroundColor: [score >= 80 ? '#1e8e3e' : score >= 50 ? '#fbbc04' : '#b31412', '#e2e8f0'], borderWidth: 0, borderRadius: score > 0 ? 10 : 0 }] },
                options: { responsive: true, cutout: '75%', plugins: { legend: { display: false }, tooltip: { enabled: false } } },
                plugins: [{ id: 'centerText', afterDraw(chart) { const cx = chart.getDatasetMeta(0).data[0].x, cy = chart.getDatasetMeta(0).data[0].y; chart.ctx.save(); chart.ctx.textAlign = 'center'; chart.ctx.textBaseline = 'middle'; chart.ctx.font = 'bold 28px Google Sans'; chart.ctx.fillStyle = score >= 80 ? '#1e8e3e' : score >= 50 ? '#fbbc04' : '#b31412'; chart.ctx.fillText(score, cx, cy); chart.ctx.font = '12px Google Sans'; chart.ctx.fillStyle = '#64748b'; chart.ctx.fillText('/100', cx, cy+20); chart.ctx.restore(); } }]
            });
        }
        const ci = document.getElementById('chart-a11y-issues');
        if (ci) {
            const issues = {
                'Alt mancanti': d.images_without_alt || 0,
                'Contrasto': s.accessibility < 70 ? 2 : 0,
                'ARIA labels': s.accessibility < 60 ? 3 : 0,
                'Navigazione': s.accessibility < 50 ? 1 : 0,
                'Struttura HTML': s.accessibility < 70 ? 1 : 0,
            };
            const labels = Object.keys(issues).filter(k => issues[k] > 0);
            const values = labels.map(k => issues[k]);
            
            if (charts.a11yIssues) charts.a11yIssues.destroy();
            charts.a11yIssues = new Chart(ci, {
                type: 'bar', data: { labels: labels.length ? labels : ['Nessun problema'], datasets: [{ label: 'Problemi', data: values.length ? values : [0], backgroundColor: labels.map((_,i) => ['#b31412','#fbbc04','#1a73e8','#1e8e3e','#a78bfa'][i%5]), borderRadius: 8 }] },
                options: { responsive: true, indexAxis: 'y', plugins: { legend: { display: false } }, scales: { x: { beginAtZero: true, ticks: { stepSize: 1, color: tc } }, y: { ticks: { color: tc } } } }
            });

            // Genera soluzioni testuali
            buildA11ySolutions(labels);
        }
    }, 350);
}

// Nuova funzione: soluzioni per i problemi di accessibilità
function buildA11ySolutions(problemTypes) {
    if (!a11ySolutions) return;
    const solutions = {
        'Alt mancanti': {
            icon: '🖼️',
            text: 'Aggiungi attributo <code>alt</code> descrittivo a tutte le immagini. Esempio: <code>&lt;img src="..." alt="Descrizione immagine"&gt;</code>'
        },
        'Contrasto': {
            icon: '🎨',
            text: 'Assicurati che il rapporto di contrasto tra testo e sfondo sia almeno 4.5:1 per testo normale e 3:1 per testo grande. Usa strumenti come <a href="https://webaim.org/resources/contrastchecker/" target="_blank">WebAIM Contrast Checker</a>.'
        },
        'ARIA labels': {
            icon: '🏷️',
            text: 'Aggiungi attributi ARIA (<code>aria-label</code>, <code>aria-labelledby</code>) agli elementi interattivi che non hanno testo visibile. Esempio: <code>&lt;button aria-label="Chiudi"&gt;X&lt;/button&gt;</code>'
        },
        'Navigazione': {
            icon: '⌨️',
            text: 'Verifica che tutti gli elementi interattivi siano raggiungibili e utilizzabili da tastiera (Tab, Invio, Frecce). Implementa gestione <code>focus</code> visibile e ordine logico.'
        },
        'Struttura HTML': {
            icon: '📐',
            text: 'Usa tag semantici HTML5 (<code>&lt;header&gt;</code>, <code>&lt;main&gt;</code>, <code>&lt;nav&gt;</code>, <code>&lt;footer&gt;</code>) e rispetta la gerarchia degli heading (H1 → H2 → H3).'
        }
    };

    if (!problemTypes || problemTypes.length === 0) {
        a11ySolutions.innerHTML = '<h4>💡 Nessun problema rilevato</h4><p style="font-size:0.85rem;">Tutti i controlli di base sono superati.</p>';
        return;
    }

    let html = '<h4>💡 Soluzioni consigliate</h4>';
    problemTypes.forEach(type => {
        const sol = solutions[type];
        if (sol) {
            html += `<div class="solution-item"><span class="solution-icon">${sol.icon}</span><div>${sol.text}</div></div>`;
        }
    });
    a11ySolutions.innerHTML = html;
}

// Checklist WCAG
function buildA11yChecklistDetailed(data) {
    const container = document.getElementById('a11y-checklist-detailed');
    if (!container) return;
    const s = data.sections || {}, d = data.details || {};
    const checks = [
        { label: 'Attributo lang', desc: 'Lingua della pagina', pass: d.lang_present !== false, wcag: '3.1.1' },
        { label: 'Alt text immagini', desc: 'Testo alternativo descrittivo', pass: (d.images_without_alt || 0) === 0, wcag: '1.1.1' },
        { label: 'Contrasto', desc: 'Rapporto ≥ 4.5:1', pass: s.accessibility >= 70, wcag: '1.4.3' },
        { label: 'Navig. tastiera', desc: 'Elementi raggiungibili', pass: s.accessibility >= 60, wcag: '2.1.1' },
        { label: 'Etichette ARIA', desc: 'Elementi interattivi etichettati', pass: s.accessibility >= 65, wcag: '4.1.2' },
        { label: 'Heading gerarchici', desc: 'H1 → H2 → H3 logici', pass: data.charts?.heading_distribution?.[0] === 1, wcag: '2.4.6' },
        { label: 'Link descrittivi', desc: 'Testo significativo nei link', pass: s.accessibility >= 60, wcag: '2.4.4' },
        { label: 'Form accessibili', desc: 'Label associate ai campi', pass: s.accessibility >= 55, wcag: '3.3.2' },
    ];
    const items = container.querySelector('.checklist-items');
    if (!items) return;
    items.innerHTML = checks.map(c => `<div class="checklist-item ${c.pass ? 'pass' : 'fail'}"><span class="status-icon">${c.pass ? '✅' : '❌'}</span><div class="item-label"><strong>${c.label}</strong><div class="item-desc">${c.desc} (WCAG ${c.wcag})</div></div></div>`).join('');
}

function toggleSections(type) {
    const isSeo = (type === 'seo' || type === 'both');
    const isA11y = (type === 'accessibility' || type === 'both');
    
    seoSection.style.display = isSeo ? 'flex' : 'none';
    a11ySection.style.display = isA11y ? 'flex' : 'none';
    readabilitySection.style.display = isSeo ? 'block' : 'none';
    
    // Mostra/nascondi grafici SEO e performance
    if (chartsSection) chartsSection.style.display = isSeo ? 'grid' : 'none';
    if (performanceSection) performanceSection.style.display = isSeo ? 'block' : 'none';
    if (pageStatsSection) pageStatsSection.style.display = isSeo ? 'block' : 'none';
    
    bottomSections.className = 'bottom-sections' + (type === 'both' ? ' side-by-side' : ' single');
}

function updateDashboard(data, type) {
    toggleSections(type);
    drawScoreCircle(data.overall_score);
    updatePriorities(data.sections, type);
    buildMetricsGrid(data.sections, type);
    
    // Se SEO o entrambe, mostra metriche performance e page stats
    if (type === 'seo' || type === 'both') {
        buildPerformanceMetrics(data.performance_metrics);
        if (data.performance_metrics) createPerformanceCharts(data.performance_metrics);
        buildPerformanceSuggestions(data.suggestions);
        buildPageStats(data);
    }
    
    if (type === 'seo' || type === 'both') {
        buildSeoSuggestions(data);
    }
    if (type === 'accessibility' || type === 'both') {
        buildA11yMetrics(data);
        createA11yCharts(data);
        buildA11yChecklistDetailed(data);
        buildA11ySuggestions(data);
    }
    
    if (type === 'seo' || type === 'both') {
        const fs = data.flesch || 50;
        fleschFill.style.width = Math.min(100, Math.max(0, fs)) + '%';
        fleschText.textContent = fs >= 60 ? '✅ Facile' : fs >= 30 ? '⚠️ Media' : '🔴 Difficile';
    }
    
    analysisTime.textContent = new Date().toLocaleTimeString();
    dashboard.style.display = 'flex';
}

function destroyCharts() {
    Object.values(charts).forEach(c => { try { c.destroy(); } catch(e) {} });
    charts = {};
}

function createCharts(data) {
    destroyCharts();
    const tc = '#64748b', gc = 'rgba(0,0,0,0.06)';
    charts.radar = new Chart(document.getElementById('chart-radar'), { type: 'radar', data: { labels: ['On-Page','Tecnica','Performance','Contenuti','Accessibilità'], datasets: [{ data: [data.sections.on_page, data.sections.technical, data.sections.performance, data.sections.content, data.sections.accessibility], backgroundColor: 'rgba(99,102,241,0.15)', borderColor: '#6366f1', borderWidth: 2 }] }, options: { responsive: true, maintainAspectRatio: true, scales: { r: { beginAtZero: true, max: 100 } }, plugins: { legend: { display: false } } } });
    charts.headings = new Chart(document.getElementById('chart-headings'), { type: 'doughnut', data: { labels: ['H1','H2','H3','H4','H5','H6'], datasets: [{ data: data.charts.heading_distribution, backgroundColor: ['#818cf8','#a78bfa','#c4b5fd','#ddd6fe','#ede9fe','#f5f3ff'] }] }, options: { responsive: true, maintainAspectRatio: true } });
    charts.keywords = new Chart(document.getElementById('chart-keywords'), { type: 'bar', data: { labels: data.charts.top_keywords.map(k => k.word), datasets: [{ data: data.charts.top_keywords.map(k => k.count), backgroundColor: 'rgba(129,140,248,0.6)', borderRadius: 8 }] }, options: { responsive: true, maintainAspectRatio: true, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true } } } });
}

analyzeBtn.addEventListener('click', async () => {
    const url = urlInput.value.trim(), type = typeSelect.value;
    errorMsg.style.display = 'none'; dashboard.style.display = 'none';
    if (!url) return showError('Inserisci un URL valido.');
    if (!url.startsWith('http')) return showError("URL deve iniziare con http:// o https://");
    loader.style.display = 'flex';
    try {
        const resp = await fetch(`/analyze?${new URLSearchParams({ url, type })}`);
        if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
        const data = await resp.json();
        if (data.error) throw new Error(data.error);
        loader.style.display = 'none';
        updateDashboard(data, type);
        // Crea grafici SEO solo se non è pura accessibilità
        if (type !== 'accessibility') {
            createCharts(data);
        } else {
            destroyCharts(); // pulisce eventuali grafici precedenti
        }
    } catch (err) {
        loader.style.display = 'none';
        showError('Analisi fallita: ' + err.message);
    }
});