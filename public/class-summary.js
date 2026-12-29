// Instructor class view: reads exported student notebooks locally. Nothing is uploaded or stored.
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const eur = n => Number.isFinite(n) ? new Intl.NumberFormat('en-IE', { style: 'currency', currency: 'EUR', maximumFractionDigits: 2 }).format(n) : '';
const num = (n, d = 2) => Number.isFinite(Number(n)) && n !== '' && n !== null && n !== undefined ? Number(n).toFixed(d) : '';
const MAX_FILE = 2 * 1024 * 1024;

export function summarise(file, data) {
  const s = data?.state;
  if (!s || typeof s !== 'object') throw new Error('Not a Hotel Sole Nascente notebook export.');
  const h = s.caseHotel || {}, rate = h.interpretation || null;
  const steps = ['demand', 'mr', 'elasticity', 'interpretation'].filter(k => h[k]).length;
  const hints = Object.entries(s.hints || {}).filter(([k]) => k.startsWith('hotel')).reduce((sum, [, n]) => sum + (Number(n) || 0), 0);
  const questions = (s.log || []).filter(e => e?.kind === 'question').length;
  const attempts = (s.log || []).filter(e => e?.kind === 'case_work').length;
  return {
    file, student: String(data.student || s.studentName || '').slice(0, 80) || file.replace(/\.json$/i, ''),
    exportedAt: data.exportedAt || '', steps, complete: steps === 4, hints, questions, attempts,
    elasticity: h.elasticity?.value ?? null, elasticityText: h.elasticity?.explanation || '',
    price: rate?.price ?? null, requested: rate?.requested ?? null, sold: rate?.sold ?? null, revenue: rate?.revenue ?? null,
    reflection: rate?.reflection || '',
    bakery: s.breakfast?.decision ? `${s.breakfast.decision.bakers} bakers` : '',
    wine: s.winery?.choice ? (s.winery.choice === 'house' ? 'House' : 'Mixed') : ''
  };
}

export function toCsv(rows) {
  const cols = [['student', 'Student'], ['steps', 'Steps done (of 4)'], ['price', 'Room rate (EUR)'], ['requested', 'Rooms requested'], ['sold', 'Rooms sold'], ['revenue', 'Room revenue (EUR)'], ['elasticity', 'Elasticity at 170'], ['hints', 'Hotel hints used'], ['questions', 'Questions asked'], ['attempts', 'Workbook submissions'], ['bakery', 'Bakery'], ['wine', 'Wine'], ['elasticityText', 'Elasticity explanation'], ['reflection', 'Rate reasoning'], ['exportedAt', 'Exported at'], ['file', 'File']];
  // Prefix formula-like cells so spreadsheet apps don't execute student text.
  const cell = v => { let t = String(v ?? ''); if (/^[=+\-@\t\r]/.test(t) && !/^-?\d/.test(t)) t = "'" + t; return /[",\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t; };
  return [cols.map(c => cell(c[1])).join(','), ...rows.map(r => cols.map(([k]) => cell(r[k])).join(','))].join('\n');
}

const rows = [], errors = [];
const $ = sel => document.querySelector(sel);

function render() {
  rows.sort((a, b) => a.student.localeCompare(b.student));
  const done = rows.filter(r => r.complete), prices = done.map(r => r.price).filter(Number.isFinite).sort((a, b) => a - b);
  const median = prices.length ? (prices.length % 2 ? prices[(prices.length - 1) / 2] : (prices[prices.length / 2 - 1] + prices[prices.length / 2]) / 2) : null;
  $('#tiles').innerHTML = [['Notebooks', rows.length], ['Hotel case complete', `${done.length} of ${rows.length}`], ['Median rate', median === null ? '—' : eur(median)], ['Rates at or below €155.33 (hotel full)', done.length ? `${done.filter(r => r.price <= 155.34).length} of ${done.length}` : '—']]
    .map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('');
  $('#errors').innerHTML = errors.map(e => `<li>${esc(e)}</li>`).join('');
  $('#table-wrap').hidden = !rows.length; $('#download').disabled = !rows.length; $('#clear').disabled = !rows.length;
  $('#rows').innerHTML = rows.map((r, i) => `<tr><td><b>${esc(r.student)}</b><small>${esc(r.file)}</small></td><td><span class="pill ${r.complete ? 'ok' : ''}">${r.steps}/4</span></td><td>${eur(r.price)}</td><td>${num(r.sold)}</td><td>${eur(r.revenue)}</td><td>${num(r.elasticity)}</td><td>${r.hints}</td><td>${r.questions}</td><td>${esc([r.bakery, r.wine].filter(Boolean).join(' · '))}</td><td>${r.reflection || r.elasticityText ? `<details><summary>Read</summary>${r.elasticityText ? `<p><b>Elasticity:</b> ${esc(r.elasticityText)}</p>` : ''}${r.reflection ? `<p><b>Rate:</b> ${esc(r.reflection)}</p>` : ''}</details>` : ''}</td></tr>`).join('');
}

async function addFiles(files) {
  for (const file of files) {
    if (!/\.json$/i.test(file.name)) { errors.push(`${file.name}: not a .json file`); continue; }
    if (file.size > MAX_FILE) { errors.push(`${file.name}: larger than 2 MB`); continue; }
    try {
      const row = summarise(file.name, JSON.parse(await file.text()));
      const existing = rows.findIndex(r => r.file === row.file); if (existing >= 0) rows.splice(existing, 1);
      rows.push(row);
    } catch (e) { errors.push(`${file.name}: ${e.message}`); }
  }
  render();
}

if (typeof document !== 'undefined' && document.querySelector('#drop')) {
  const drop = $('#drop'), input = $('#files');
  input.addEventListener('change', () => { addFiles([...input.files]); input.value = ''; });
  drop.addEventListener('dragover', e => { e.preventDefault(); drop.classList.add('over'); });
  drop.addEventListener('dragleave', () => drop.classList.remove('over'));
  drop.addEventListener('drop', e => { e.preventDefault(); drop.classList.remove('over'); addFiles([...e.dataTransfer.files]); });
  $('#clear').addEventListener('click', () => { rows.length = 0; errors.length = 0; render(); });
  $('#download').addEventListener('click', () => {
    const url = URL.createObjectURL(new Blob(['﻿' + toCsv(rows)], { type: 'text/csv' })), a = document.createElement('a');
    a.href = url; a.download = 'hotel-sole-nascente-class.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
  render();
}
