import { HOTEL_DEMO } from './hotel-demo.js';
import { hotelAtPrice, eur } from './economics.js';
import { closeNumber } from './input-checks.js';
import { hotelDebrief } from './debrief.js';

export const HOTEL_CASE = HOTEL_DEMO;
export const caseQuantity = (price = HOTEL_DEMO.referencePrice) => hotelAtPrice(price).requested;
export const caseElasticity = (price = HOTEL_DEMO.referencePrice) => hotelAtPrice(price).elasticity;
const close = closeNumber;
const stages = [['demand', 'Derive demand'], ['mr', 'TR and MR'], ['elasticity', 'Price elasticity'], ['interpretation', 'Test a room rate']];

export function blankCaseHotel() { return { demand: null, mr: null, elasticity: null, interpretation: null, feedback: '' }; }
export const caseHotelComplete = progress => !!(progress.demand && progress.mr && progress.elasticity && progress.interpretation);
export const caseHotelStage = progress => progress.editing || stages.find(([key]) => !progress[key])?.[0] || 'complete';

const fmtCoef = n => String(Number(n));
const numberInput = (name, label, extra = '') => `<label class="wb-slot"><input name="${name}" type="number" step="any" required inputmode="decimal" aria-label="${label}" ${extra}><small>${label}</small></label>`;

function stepper(progress, stage) {
  return `<nav class="hotel-part-track wb-steps" aria-label="Hotel case steps">${stages.map(([key, label], i) => {
    const done = !!progress[key], current = key === stage;
    const inner = `<b aria-hidden="true">${done ? '✓' : i + 1}</b><span>${label}</span>`;
    return done ? `<button type="button" class="wb-step done${current ? ' active' : ''}" data-case-step="${key}" title="Review ${label}" ${current ? 'aria-current="step"' : ''}>${inner}</button>`
      : `<span class="wb-step${current ? ' active' : ''}" ${current ? 'aria-current="step"' : ''}>${inner}</span>`;
  }).join('')}</nav>`;
}

function evidence(interviewed) {
  const lucia = interviewed.includes('price') || interviewed.includes('bookings'), marco = interviewed.includes('other');
  const row = (who, have, price, rooms) => have
    ? `<tr><th scope="row">${who}</th><td>€${price}</td><td>${rooms}</td></tr>`
    : `<tr class="missing"><th scope="row">${who}</th><td colspan="2">Not collected yet · ask ${who}</td></tr>`;
  return `<table class="wb-given"><caption>Your evidence</caption><thead><tr><th></th><th>Price P</th><th>Rooms requested Q</th></tr></thead><tbody>${row('Lucia', lucia, HOTEL_DEMO.observations[0].price, HOTEL_DEMO.observations[0].requested)}${row('Marco', marco, HOTEL_DEMO.observations[1].price, HOTEL_DEMO.observations[1].requested)}</tbody></table>`;
}

function card(n, title, goal, body, progress, esc) {
  const fb = progress.feedback ? `<p class="wb-feedback ${progress.feedbackOk ? 'ok' : 'retry'}" role="status">${esc(progress.feedback)}</p>` : '';
  const back = progress.editing ? '<button type="button" class="wb-link" data-action="finish-review">← Back to the current step</button>' : '';
  // Praise for the step just finished goes on top; a "try again" sits next to the button the student just used.
  return `<section class="wb-card">${progress.feedbackOk ? fb : ''}<header><p class="wb-kicker">Step ${n} of 4${progress.editing ? ' · reviewing saved work' : ''}</p><h2>${title}</h2><p>${goal}</p></header>${body}${progress.feedbackOk ? '' : fb}${back}</section>`;
}

export function caseHotelTask(progress, interviewed, esc) {
  const stage = caseHotelStage(progress);
  const head = `${stepper(progress, stage)}<p class="wb-context">Main hotel case · EUR per room-night · Q is rooms requested for one night · at most 80 rooms can be sold.</p>`;
  if (stage === 'demand') {
    const missing = !((interviewed.includes('price') || interviewed.includes('bookings')) && interviewed.includes('other'));
    return head + card(1, 'Find the demand line', 'Use the two observations to work out the straight line through them. Calculate on paper or in your own software, then enter the two values.',
      `${evidence(interviewed)}${missing ? '<p class="wb-tip">Talk to Lucia and Marco to collect both observations. You can still enter values you have already worked out.</p>' : ''}
      <form data-form="case-hotel-demand" class="wb-form"><div class="wb-equation"><span class="wb-term">P(Q) =</span>${numberInput('intercept', 'a · intercept (€)', 'id="demand-intercept"')}<span class="wb-op">+</span>${numberInput('slope', 'b · slope, with sign', 'id="demand-slope"')}<span class="wb-term">× Q</span></div>
      <p class="wb-note">Use at least four decimal places where needed, for example −0.1234.</p><div class="wb-actions"><button class="button">Check my line</button></div></form>`, progress, esc);
  }
  if (stage === 'mr' && progress.demand) {
    const a = esc(fmtCoef(progress.demand.intercept));
    return head + card(2, 'Build total and marginal revenue', 'Multiply demand by Q to get total revenue, then find marginal revenue. These describe revenue from requests before the 80-room limit, not profit.',
      `<div class="wb-given-line"><span>Your demand line</span><code>P(Q) = ${a} + (${esc(fmtCoef(progress.demand.slope))})Q</code></div>
      <form data-form="case-hotel-mr" class="wb-form"><div class="wb-equation"><span class="wb-term">TR(Q) =</span><span class="wb-fixed">${a}·Q</span><span class="wb-op">+</span>${numberInput('tr', 'd · Q² coefficient')}<span class="wb-term">× Q²</span></div>
      <div class="wb-equation"><span class="wb-term">MR(Q) =</span><span class="wb-fixed">${a}</span><span class="wb-op">+</span>${numberInput('mr', 'c · Q coefficient')}<span class="wb-term">× Q</span></div>
      <p class="wb-note">Enter decimals to four places.</p><div class="wb-actions"><button class="button">Check TR and MR</button></div></form>`, progress, esc);
  }
  if (stage === 'elasticity') return head + card(3, 'Measure price sensitivity at €170', 'Calculate the point price elasticity of rooms requested at €170. Watch the direction: your line gives dP/dQ, elasticity needs dQ/dP.',
    `<div class="wb-given-line"><span>At the reference price</span><code>P = €${HOTEL_DEMO.referencePrice}, Q = ${HOTEL_DEMO.observations[0].requested} rooms requested</code></div>
    <form data-form="case-hotel-elasticity" class="wb-form"><div class="wb-equation"><span class="wb-term">ε = (dQ/dP) × (P / Q) =</span>${numberInput('value', 'signed, 2 decimals')}</div>
    <label class="field wb-explain">In your own words: what does this number mean for a small price change, and what are you assuming?<textarea name="explanation" minlength="60" required placeholder="A 1% price rise would…"></textarea></label>
    <p class="wb-note">The number is checked automatically. Your explanation is saved for your instructor.</p><div class="wb-actions"><button class="button">Check elasticity</button></div></form>`, progress, esc);
  if (stage === 'interpretation') return head + card(4, 'Test a room rate of your own', 'Pick a nightly price between €110 and €220 and predict what happens. Requests can be fractional in this model; sales stop at 80 rooms.',
    `<form data-form="case-hotel-advice" class="wb-form"><ol class="wb-flow">
      <li><label class="field">Your price (€)<input name="price" type="number" min="110" max="220" step="0.01" required inputmode="decimal"></label></li>
      <li><label class="field">Rooms requested<input name="predictedRequested" type="number" min="0" step="any" required inputmode="decimal"></label></li>
      <li><label class="field">Rooms sold (max 80)<input name="predictedSold" type="number" min="0" max="80" step="any" required inputmode="decimal"></label></li>
      <li><label class="field">Room revenue (€)<input name="predictedRevenue" type="number" min="0" step="any" required inputmode="decimal"></label></li></ol>
      <label class="field">Does the highest room revenue mean the highest profit?<select name="profitClaim" required><option value="">Choose an answer</option><option value="no">No, operating costs are missing</option><option value="yes">Yes</option></select></label>
      <label class="field wb-explain">Defend your rate using demand, capacity and what you don’t know. What would you keep or change?<textarea name="reflection" minlength="80" required></textarea></label>
      <div class="wb-actions"><button class="button">Test and save my rate</button></div></form>`, progress, esc);
  const decision = progress.interpretation;
  return head + `<section class="wb-card wb-done"><header><p class="wb-kicker">All 4 steps complete</p><h2>Hotel case completed</h2><p>Your written reasoning is saved for instructor review. Select any step above to look at it again.</p></header>
    <dl class="wb-summary"><div><dt>Your rate</dt><dd>${eur(decision.price)}</dd></div><div><dt>Requested</dt><dd>${decision.requested.toFixed(2)}</dd></div><div><dt>Sold</dt><dd>${decision.sold.toFixed(2)}</dd></div><div><dt>Room revenue</dt><dd>${eur(decision.revenue)}</dd></div></dl>
    <blockquote>${esc(decision.reflection)}</blockquote><p class="wb-note">Uncapped MR is not the marginal revenue of capped sales, and operating costs are unknown, so these results do not establish maximum profit. Export or print your notebook and try the optional extensions if you wish.</p>${hotelDebrief(progress, esc)}</section>`;
}

export function evaluateCaseHotel(formName, values, progress) {
  if (formName === 'case-hotel-demand') {
    if (!close(values.intercept, HOTEL_DEMO.demand.intercept, 0.0001) || !close(values.slope, HOTEL_DEMO.demand.slope, 0.0001)) return { feedback: 'Your values do not match both observations. Recheck the intercept and the signed slope for P(Q) = a + bQ, then try again.' };
    progress.demand = { intercept: Number(values.intercept), slope: Number(values.slope) };
    return { accepted: true, feedback: 'Your demand function matches both observations. What conditions need to stay the same for it to remain useful?' };
  }
  if (formName === 'case-hotel-mr') {
    if (!progress.demand) return { feedback: 'Collect both observations and correctly derive demand first.' };
    if (!close(values.tr, HOTEL_DEMO.demand.slope, 0.0001)) return { feedback: 'Multiply each term of P(Q) by Q. Keep the inverse-demand slope and its sign in the Q² term.' };
    if (!close(values.mr, 2 * HOTEL_DEMO.demand.slope, 0.0001)) return { feedback: 'Differentiate TR term by term. Remember the power rule for the Q² term.' };
    progress.mr = { tr: Number(values.tr), mr: Number(values.mr) };
    return { accepted: true, feedback: 'Good: your TR and MR coefficients agree with your checked demand function.' };
  }
  if (formName === 'case-hotel-elasticity') {
    if (!progress.mr) return { feedback: 'Complete the demand and revenue step first.' };
    if (!close(values.value, caseElasticity())) return { feedback: 'Use dQ/dP, not dP/dQ, in elasticity = (dQ/dP) × (P/Q). Evaluate at €170 and round to two decimal places.' };
    const explanation = String(values.explanation || '').trim();
    if (explanation.length < 60) return { feedback: 'Explain the percentage relationship, interpretation and assumptions.' };
    progress.elasticity = { value: Number(values.value), explanation };
    return { accepted: true, feedback: 'Good: elasticity checked. Now test a room rate of your own.' };
  }
  if (formName === 'case-hotel-advice') {
    if (!progress.elasticity) return { feedback: 'Complete the elasticity step first.' };
    const price = Number(values.price);
    if (!String(values.price ?? '').trim() || !Number.isFinite(price) || price < 110 || price > 220) return { feedback: 'Choose a room rate between €110 and €220.' };
    const outcome = hotelAtPrice(price);
    for (const [field, expected, label] of [['predictedRequested', outcome.requested, 'requested rooms'], ['predictedSold', outcome.sold, 'sold rooms'], ['predictedRevenue', outcome.revenue, 'room revenue']]) if (!close(values[field], expected, 0.02)) return { feedback: `Recheck ${label}: use the demand equation, apply the 80-room sales limit, then multiply sold rooms by price.` };
    if (values.profitClaim !== 'no') return { feedback: 'Room revenue excludes operating costs. Reconsider whether it can establish maximum profit.' };
    const reflection = String(values.reflection || '').trim();
    if (reflection.length < 80) return { feedback: 'Explain your price choice, capacity effects and what the missing costs leave uncertain.' };
    progress.interpretation = { ...outcome, profitClaim: values.profitClaim, reflection };
    return { accepted: true, feedback: 'Saved: your numerical predictions are checked; your explanation is ready for instructor review.' };
  }
  return null;
}
