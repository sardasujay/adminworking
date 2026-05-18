// ============================================
// ARTISAN ANALYTICS MODULE
// ============================================
// Purpose: Click analytics dashboard for Handcrafted Artisan Directory
// Dependencies: config.js, storage.js, artisans.js
// ============================================

function loadArtisanAnalytics() {
  const artisans = getArtisans();
  const clicks = getArtisanClicks();

  renderAnalyticsSummary(artisans, clicks);
  renderTopArtisans(artisans, clicks);
  renderDailyTrend(clicks);
  renderMonthlyTrend(clicks);
}

// ── Summary Cards ─────────────────────────────────────────────────────────────

function renderAnalyticsSummary(artisans, clicks) {
  const el = document.getElementById('analyticsStats');
  if (!el) return;

  const totalClicks = clicks.length;
  const igClicks = clicks.filter(c => c.click_type === 'instagram').length;
  const waClicks = clicks.filter(c => c.click_type === 'whatsapp').length;
  const activeArtisans = artisans.filter(a => a.status === 'active').length;

  el.innerHTML = `
    <div class="stat-card">
      <div class="stat-icon" style="background:#c19a6b;"><i class="fas fa-hands"></i></div>
      <div class="stat-info"><h3>${artisans.length}</h3><p>Total Artisans</p></div>
    </div>
    <div class="stat-card">
      <div class="stat-icon" style="background:#4CAF50;"><i class="fas fa-chart-bar"></i></div>
      <div class="stat-info"><h3>${totalClicks}</h3><p>Total Clicks</p></div>
    </div>
    <div class="stat-card">
      <div class="stat-icon" style="background:#e1306c;"><i class="fab fa-instagram"></i></div>
      <div class="stat-info"><h3>${igClicks}</h3><p>Instagram Clicks</p></div>
    </div>
    <div class="stat-card">
      <div class="stat-icon" style="background:#25d366;"><i class="fab fa-whatsapp"></i></div>
      <div class="stat-info"><h3>${waClicks}</h3><p>WhatsApp Clicks</p></div>
    </div>
  `;
}

// ── Top Artisans Table ────────────────────────────────────────────────────────

function renderTopArtisans(artisans, clicks) {
  const tbody = document.getElementById('analyticsArtisansBody');
  if (!tbody) return;

  const artisanStats = artisans.map(a => {
    const aClicks = clicks.filter(c => c.artisan_id === a.id);
    const ig = aClicks.filter(c => c.click_type === 'instagram').length;
    const wa = aClicks.filter(c => c.click_type === 'whatsapp').length;
    return { ...a, igClicks: ig, waClicks: wa, totalClicks: ig + wa };
  }).sort((a, b) => b.totalClicks - a.totalClicks);

  if (artisanStats.length === 0) {
    tbody.innerHTML = '<tr><td colspan="7" class="no-data">No artisans yet</td></tr>';
    return;
  }

  const maxClicks = artisanStats[0]?.totalClicks || 1;

  tbody.innerHTML = artisanStats.map((a, idx) => {
    const barWidth = maxClicks > 0 ? Math.round((a.totalClicks / maxClicks) * 100) : 0;
    const rankColor = idx === 0 ? '#c19a6b' : idx === 1 ? '#aaa' : idx === 2 ? '#cd7f32' : '#555';
    return `<tr>
      <td style="text-align:center;color:${rankColor};font-weight:700;font-size:16px;">${idx + 1}</td>
      <td>
        <div style="display:flex;align-items:center;gap:10px;">
          ${a.photo ? `<img src="${a.photo}" style="width:32px;height:32px;border-radius:50%;object-fit:cover;border:1px solid #c19a6b;">` : `<div style="width:32px;height:32px;border-radius:50%;background:#333;display:flex;align-items:center;justify-content:center;color:#c19a6b;"><i class="fas fa-user"></i></div>`}
          <div>
            <strong style="color:#fff;">${a.name}</strong><br>
            <small style="color:#888;">${a.city}${a.state ? ', ' + a.state : ''}</small>
          </div>
        </div>
      </td>
      <td style="color:#c19a6b;font-size:13px;">${a.specialization}</td>
      <td style="text-align:center;color:#e1306c;font-weight:600;"><i class="fab fa-instagram"></i> ${a.igClicks}</td>
      <td style="text-align:center;color:#25d366;font-weight:600;"><i class="fab fa-whatsapp"></i> ${a.waClicks}</td>
      <td style="text-align:center;font-weight:700;color:#fff;">${a.totalClicks}</td>
      <td style="min-width:120px;">
        <div style="background:#1a1a1a;border-radius:4px;height:8px;overflow:hidden;">
          <div style="background:linear-gradient(90deg,#c19a6b,#e1b87a);width:${barWidth}%;height:100%;border-radius:4px;transition:width 0.5s;"></div>
        </div>
      </td>
    </tr>`;
  }).join('');
}

// ── Daily Trend (last 14 days) ────────────────────────────────────────────────

function renderDailyTrend(clicks) {
  const el = document.getElementById('dailyTrendChart');
  if (!el) return;

  const days = 14;
  const labels = [];
  const igData = [];
  const waData = [];

  for (let i = days - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    labels.push(d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }));
    igData.push(clicks.filter(c => c.click_type === 'instagram' && c.timestamp && c.timestamp.slice(0, 10) === key).length);
    waData.push(clicks.filter(c => c.click_type === 'whatsapp' && c.timestamp && c.timestamp.slice(0, 10) === key).length);
  }

  renderBarChart(el, labels, igData, waData, 'Daily Click Trend (Last 14 Days)');
}

// ── Monthly Trend (last 6 months) ────────────────────────────────────────────

function renderMonthlyTrend(clicks) {
  const el = document.getElementById('monthlyTrendChart');
  if (!el) return;

  const months = 6;
  const labels = [];
  const igData = [];
  const waData = [];

  for (let i = months - 1; i >= 0; i--) {
    const d = new Date();
    d.setMonth(d.getMonth() - i);
    const key = d.toISOString().slice(0, 7);
    labels.push(d.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' }));
    igData.push(clicks.filter(c => c.click_type === 'instagram' && c.timestamp && c.timestamp.slice(0, 7) === key).length);
    waData.push(clicks.filter(c => c.click_type === 'whatsapp' && c.timestamp && c.timestamp.slice(0, 7) === key).length);
  }

  renderBarChart(el, labels, igData, waData, 'Monthly Click Trend (Last 6 Months)');
}

// ── Pure CSS/HTML Bar Chart ───────────────────────────────────────────────────

function renderBarChart(container, labels, igData, waData, title) {
  const combined = igData.map((v, i) => v + waData[i]);
  const maxVal = Math.max(...combined, 1);

  container.innerHTML = `
    <h4 style="color:#c19a6b;margin-bottom:16px;font-size:15px;">${title}</h4>
    <div style="display:flex;align-items:flex-end;gap:6px;height:160px;padding-bottom:24px;position:relative;border-bottom:1px solid #333;">
      ${labels.map((label, i) => {
        const ig = igData[i];
        const wa = waData[i];
        const total = ig + wa;
        const igH = maxVal > 0 ? Math.round((ig / maxVal) * 130) : 0;
        const waH = maxVal > 0 ? Math.round((wa / maxVal) * 130) : 0;
        return `<div style="flex:1;display:flex;flex-direction:column;align-items:center;gap:2px;">
          <span style="color:#888;font-size:10px;margin-bottom:2px;">${total > 0 ? total : ''}</span>
          <div style="display:flex;align-items:flex-end;gap:2px;height:130px;">
            <div title="Instagram: ${ig}" style="width:10px;height:${igH}px;background:#e1306c;border-radius:2px 2px 0 0;"></div>
            <div title="WhatsApp: ${wa}" style="width:10px;height:${waH}px;background:#25d366;border-radius:2px 2px 0 0;"></div>
          </div>
          <div style="color:#666;font-size:9px;text-align:center;white-space:nowrap;overflow:hidden;max-width:44px;text-overflow:ellipsis;" title="${label}">${label}</div>
        </div>`;
      }).join('')}
    </div>
    <div style="display:flex;gap:20px;margin-top:10px;justify-content:center;">
      <span style="color:#e1306c;font-size:12px;"><i class="fab fa-instagram"></i> Instagram</span>
      <span style="color:#25d366;font-size:12px;"><i class="fab fa-whatsapp"></i> WhatsApp</span>
    </div>
  `;
}

console.log('✓ artisan-analytics.js loaded');
