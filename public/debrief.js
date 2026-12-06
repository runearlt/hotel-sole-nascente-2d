import { HOTEL_DEMO } from './hotel-demo.js';
import { hotelAtPrice, revenueBestHotel, eur } from './economics.js';

// Shown only after the student has completed every hotel step; it explains the case, it never replaces the student's own work.
const f2 = n => Number(n).toFixed(2);

export function revenueChart(chosenPrice, esc = String) {
  const w = 560, h = 240, pad = { l: 58, r: 16, t: 16, b: 38 };
  const minP = 110, maxP = 220, prices = [];
  for (let p = minP; p <= maxP; p += 1) prices.push(p);
  const best = revenueBestHotel(HOTEL_DEMO);
  const capPrice = best.price;
  if (!prices.includes(capPrice)) prices.push(capPrice);
  prices.sort((a, b) => a - b);
  const rows = prices.map(p => ({ p, r: hotelAtPrice(p, HOTEL_DEMO).revenue }));
  const maxR = Math.ceil(Math.max(...rows.map(r => r.r)) / 2000) * 2000;
  const x = p => pad.l + (p - minP) / (maxP - minP) * (w - pad.l - pad.r);
  const y = r => h - pad.b - r / maxR * (h - pad.t - pad.b);
  const path = rows.map((row, i) => `${i ? 'L' : 'M'}${x(row.p).toFixed(1)},${y(row.r).toFixed(1)}`).join('');
  const marks = [
    { p: HOTEL_DEMO.referencePrice, label: 'Lucia €170', cls: 'obs' },
    { p: HOTEL_DEMO.comparisonPrice, label: 'Marco €190', cls: 'obs' },
    { p: capPrice, label: `Hotel full ${eur(capPrice)}`, cls: 'cap' },
    ...(Number.isFinite(chosenPrice) ? [{ p: chosenPrice, label: `Your rate ${eur(chosenPrice)}`, cls: 'you' }] : [])
  ];
  const yTicks = [0, maxR / 2, maxR];
  return `<figure class="debrief-chart"><svg viewBox="0 0 ${w} ${h}" role="img" aria-label="Room revenue by nightly price from €110 to €220. Revenue peaks at ${esc(eur(capPrice))}, where the hotel fills its ${HOTEL_DEMO.rooms} rooms.">
    ${yTicks.map(t => `<line class="grid" x1="${pad.l}" x2="${w - pad.r}" y1="${y(t)}" y2="${y(t)}"/><text class="tick" x="${pad.l - 8}" y="${y(t) + 4}" text-anchor="end">€${(t / 1000).toFixed(0)}k</text>`).join('')}
    ${[110, 140, 170, 200, 220].map(p => `<text class="tick" x="${x(p)}" y="${h - pad.b + 16}" text-anchor="middle">€${p}</text>`).join('')}
    <text class="axis" x="${(pad.l + w - pad.r) / 2}" y="${h - 4}" text-anchor="middle">Nightly room price</text>
    <rect class="capped-zone" x="${pad.l}" y="${pad.t}" width="${x(capPrice) - pad.l}" height="${h - pad.t - pad.b}"/>
    <text class="zone-label" x="${pad.l + 6}" y="${pad.t + 14}">More requests than rooms</text>
    <path class="revenue" d="${path}"/>
    ${marks.map(m => { const r = hotelAtPrice(m.p, HOTEL_DEMO).revenue; return `<g class="mark ${m.cls}"><circle cx="${x(m.p)}" cy="${y(r)}" r="${m.cls === 'you' ? 6 : 4.5}"/></g>`; }).join('')}
  </svg><figcaption>${marks.map(m => `<span class="legend ${m.cls}"><i></i>${esc(m.label)} · ${esc(eur(hotelAtPrice(m.p, HOTEL_DEMO).revenue))}</span>`).join('')}</figcaption></figure>`;
}

export function hotelDebrief(progress, esc = String) {
  const decision = progress?.interpretation;
  if (!decision) return '';
  const best = revenueBestHotel(HOTEL_DEMO);
  const ref = hotelAtPrice(HOTEL_DEMO.referencePrice, HOTEL_DEMO);
  const atCap = hotelAtPrice(best.price, HOTEL_DEMO);
  const gap = best.revenue - decision.revenue;
  const yourLine = Math.abs(gap) < 1 ? 'Your rate fills the hotel exactly, which is the highest room revenue this demand curve allows.'
    : decision.price < best.price ? `At your rate more guests ask for rooms than the hotel has, so about ${f2(decision.requested - HOTEL_DEMO.rooms)} requests are turned away and room revenue is ${esc(eur(gap))} below the revenue peak.`
    : `At your rate about ${f2(HOTEL_DEMO.rooms - decision.sold)} rooms stay empty and room revenue is ${esc(eur(gap))} below the revenue peak. That can still be a sensible choice if empty rooms save costs.`;
  return `<section class="debrief" aria-labelledby="debrief-title"><p class="eyebrow">Case debrief · shown after you finish</p><h2 id="debrief-title">What the hotel numbers say</h2>
    ${revenueChart(decision.price, esc)}
    <p>${yourLine}</p>
    <ol class="takeaways">
      <li><b>Two comparable observations give a demand line.</b> €170 with 69 requests and €190 with 54 give <code>P(Q) = 262 − (4/3)Q</code>, but only while season, booking window, competitor prices and service stay the same.</li>
      <li><b>Demand is elastic at €170.</b> Elasticity there is about ${f2(ref.elasticity)}. A 1% price cut raises requests by roughly ${f2(Math.abs(ref.elasticity))}%, so room revenue rises when the price falls.</li>
      <li><b>Capacity ends that logic.</b> Uncapped MR is still positive at 80 rooms (MR(80) = ${f2(262 - (8 / 3) * 80)}), so revenue keeps rising as the price falls until the hotel is full at about ${esc(eur(best.price))}. Below that, extra requests cannot be served and revenue falls (${esc(eur(atCap.revenue))} is the peak).</li>
      <li><b>Room revenue is not profit.</b> Without cleaning, staffing and other per-room costs, the revenue peak tells you nothing certain about the profit-maximising rate. With a cost per occupied room, the best rate would be at or above ${esc(eur(best.price))}.</li>
    </ol>
    <h3>For class discussion</h3>
    <ul class="discussion">
      <li>If each occupied room cost €60 to clean and service, would you still fill the hotel? What would you need to calculate?</li>
      <li>Which change in conditions (a festival, a new competitor, a later booking window) would most quickly make the two observations misleading?</li>
      <li>Lucia's and Marco's observations came from different dates. What else could have differed between them?</li>
      <li>When could a hotel rationally price above the rate that fills it?</li>
    </ul></section>`;
}
