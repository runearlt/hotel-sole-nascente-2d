
import {townScene,meetingScene,MEETINGS,restoreInterviewHistory} from './seated-scenes.js';
import { SCENARIO, ACTORS } from './config.js';
import { bakeryOutcome, wineOutcome, eur, round } from './economics.js';
import { STREET_PEOPLE, streetChoice, bestStreetChoice } from './town.js';
import { ROOM_STAFF } from './interior.js';
import { answerFreeQuestion, FREE_AGENTS } from './free-agents.js';
import { numericInput } from './input-checks.js';
import { hotelDebrief } from './debrief.js';
import { blankCaseHotel, caseHotelTask, evaluateCaseHotel, caseHotelComplete, caseHotelStage } from './case-hotel.js';

const KEY = 'sole-bay-simulation-v1';
const main = document.querySelector('#main');
const ROOM_IDS = ['hotel', 'bakery', 'winery'];
const emptyScratch = () => ({ left: '', operator: '+', right: '', notes: '' });
const blank = () => ({
  mode: null, view: 'town', actor: null, overlay: null, mapVersion: 2, caseVersion: 3, extensionVersion: 2, player: { x: 500, y: 250, color: '#477f9a' },
  hotelPlayer: { x: 450, y: 456, color: '#477f9a' }, bakeryPlayer: { x: 450, y: 480, color: '#477f9a' }, wineryPlayer: { x: 450, y: 480, color: '#477f9a' },
  roomPeople: { hotel: 'lucia', bakery: 'marta', winery: 'sofia' }, notebookReturn: 'town', streetId: null, street: {},
  interviews: { hotel: [], bakery: [], winery: [] }, replies: {}, visits: [],
  caseHotel: blankCaseHotel(),
  breakfast: { runs: [], decision: null, feedback: '' }, scratchpads: { hotel: emptyScratch(), bakery: emptyScratch(), winery: emptyScratch() },
  winery: { choice: null, reason: '' }, hints: {}, drafts: {}, log: []
});
let state, stored = null;
let entryOpen = true;
try { stored = JSON.parse(localStorage.getItem(KEY) || 'null'); state = { ...blank(), ...stored }; } catch { state = blank(); }
state.interviews ||= { hotel: [], bakery: [], winery: [] };
state.breakfast ||= blank().breakfast; state.winery ||= blank().winery;
state.caseHotel ||= blankCaseHotel();
state.drafts ||= {};
if (stored && stored.caseVersion !== 3) {
  state.archives = [...(state.archives || []), { label: 'Previous hotel exercise', savedAt: new Date().toISOString(), caseHotel: state.caseHotel, interviews: state.interviews.hotel, log: state.log?.filter(row => row.actor === 'hotel') || [] }];
  state.log = (state.log || []).filter(row => row.actor !== 'hotel');
  for (const name of Object.keys(state.drafts)) if (name.startsWith('case-hotel-')) delete state.drafts[name];
  state.interviews.hotel = [];
  state.replies.hotel = null;
  state.caseHotel = blankCaseHotel();
  state.caseVersion = 3;
}
if (state.mode) state.mode = 'free';
if (stored && stored.extensionVersion !== 2) {
  state.archives = [...(state.archives || []), { label: 'Previous wine exercise', savedAt: new Date().toISOString(), winery: state.winery, interviews: state.interviews.winery, log: state.log?.filter(row => row.actor === 'winery') || [] }];
  state.winery = blank().winery;
  state.interviews.winery = [];
  state.log = (state.log || []).filter(row => row.actor !== 'winery');
  for (const name of Object.keys(state.drafts)) if (name.startsWith('winery-')) delete state.drafts[name];
  state.extensionVersion = 2;
}
state.hints ||= {}; state.log ||= []; state.player ||= blank().player;
state.hotelPlayer ||= blank().hotelPlayer;
state.bakeryPlayer ||= blank().bakeryPlayer; state.wineryPlayer ||= blank().wineryPlayer;
state.roomPeople = { ...blank().roomPeople, ...state.roomPeople };
if (stored?.hotelPerson) state.roomPeople.hotel = stored.hotelPerson;
state.street ||= {};
if (stored && stored.mapVersion !== 2) {
  state.player = { ...state.player, x: 500, y: 250 };
  state.mapVersion = 2;
}
state.scratchpads ||= {};
for (const actor of ['hotel', 'bakery', 'winery']) state.scratchpads[actor] = { ...emptyScratch(), ...state.scratchpads[actor] };
let toastTimer = null, storageUnavailable = false;
state.questionDrafts ||= {};
const pendingQuestions = new Map();
const conversations = restoreInterviewHistory(state.log,ROOM_STAFF); // Rebuild per-person history from saved evidence, including older sessions.
let conversationId=crypto.randomUUID();
const roomPerson = (actor = state.actor) => ROOM_STAFF[actor]?.[state.roomPeople[actor]];
const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const fmt = n => Number.isFinite(n) ? round(n, 2).toString() : '—';
function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); storageUnavailable=false; } catch { storageUnavailable=true; } }
function captureDraft(form) {
  if (!form?.matches('[data-form]')) return;
  if(form.dataset.form==='free-question'){state.questionDrafts[state.roomPeople[state.actor]]=form.elements.question.value;save();return;}
  state.drafts[form.dataset.form] = Object.fromEntries(new FormData(form));
  save();
}
function restoreDrafts() {
  for (const form of main.querySelectorAll('form[data-form]')) {
    const draft = state.drafts[form.dataset.form];
    if (!draft) continue;
    for (const [name, value] of Object.entries(draft)) {
      const input = form.elements.namedItem(name);
      if (input instanceof RadioNodeList) {
        for (const option of input) option.checked = option.value === value;
      } else if (input) input.value = value;
    }
  }
}
function record(kind, actor, detail, data = null) {
  state.log.unshift({ kind, actor, detail, data, at: new Date().toISOString() });
  state.log = state.log.slice(0, 250);
  save();
}
function toast(message) {
  const el = document.querySelector('#toast'); el.textContent = message; el.classList.add('visible');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('visible'), 2600);
}
const asked = (actor, id) => state.interviews[actor]?.includes(id);
const has = (actor, ids) => ids.every(id => asked(actor, id));
async function askFree(text) {
  if (state.mode !== 'free' || !ROOM_IDS.includes(state.view)) return;
  const person = roomPerson();
  const input = String(text || '').trim().slice(0, 400);
  if (!input) return;
  const actor = state.actor, personId = state.roomPeople[actor], requestState = state;
  if (pendingQuestions.has(personId)) return;
  delete state.questionDrafts[personId];
  pendingQuestions.set(personId, { input, requestState });
  render();
  const history = (conversations.get(personId) || []).slice(-30);
  const fallback = () => answerFreeQuestion(personId, input, { nextPeriodGuests: nextPeriodGuests(), history });
  let result;
  try {
    const response = await fetch('/api/actor', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({personId,question:input,conversationId}), signal: AbortSignal.timeout(32000) });
    if (!response.ok) {
      const error = new Error('Actor service unavailable');
      const details = await response.json().catch(() => ({}));
      error.reason = details.reason || (response.status === 429 ? 'rate_limited' : 'endpoint_unavailable');
      error.requestId = details.requestId;
      throw error;
    }
    result = await response.json();
    if (typeof result.answer !== 'string' || result.answer.length > 800) throw new Error('Invalid actor response');
  } catch (error) { result = { ...fallback(), source: 'fallback', reason: error.reason || (error.name === 'TimeoutError' ? 'api_timeout' : 'endpoint_unavailable'), requestId: error.requestId }; }
  if (pendingQuestions.get(personId)?.requestState === requestState) pendingQuestions.delete(personId);
  if (state !== requestState) return;
  conversations.set(personId, [...history, { question: input, answer: result.answer, source: result.source, reason: result.reason }]);
  const permitted = new Set(FREE_AGENTS[personId].facts.map(fact => fact.id));
  for (const id of new Set([result.factId, ...(Array.isArray(result.factIds) ? result.factIds : [])])) if (permitted.has(id) && !asked(actor, id)) state.interviews[actor].push(id);
  if (state.roomPeople[actor] === personId) state.replies[actor] = { id: result.factId, answer: result.answer };
  record('question', actor, input, { answer: result.answer, speaker: person.name, personId, mode: 'free', factId: result.factId, source: result.source, reason: result.reason, requestId: result.requestId });
  render();
}
function visit(actor) {
  if (!ACTORS[actor]) return;
  state.actor = actor;
  state.view = actor; state.overlay = null; state[`${actor}Player`].color = state.player.color;
  if (!state.visits.includes(actor)) { state.visits.push(actor); record('visit', actor, `Entered ${actor === 'hotel' ? 'Hotel Sole Nascente' : actor === 'bakery' ? 'Marta’s Bakery' : 'Sole Vineyard'}`); }
  save(); render(); window.scrollTo(0, 0);
}
function go(view) {
  if (view === 'notebook') state.notebookReturn = ROOM_IDS.includes(state.view) ? state.view : 'town';
  if (ROOM_IDS.includes(view)) state.actor = view;
  state.view = view; state.overlay = null; save(); render(); window.scrollTo(0, 0);
}
function closeOverlay() {
  state.overlay = null;
  save(); render();
  const target=ROOM_IDS.includes(state.view)?`.person-hotspot[data-person="${state.roomPeople[state.actor]}"]`:'.building-hotspot';
  main.querySelector(target)?.focus();
}
function openWorkspace() {
  entryOpen = false;
  state.mode ||= 'free';
  if (!ROOM_IDS.includes(state.actor)) state.actor = 'hotel';
  if (state.view !== 'town' && !ROOM_IDS.includes(state.view)) state.view = state.actor;
  state.overlay = 'workspace'; save(); render(); window.scrollTo(0, 0);
}
function openDialogue() { if(!ROOM_IDS.includes(state.view))visit(state.actor||'hotel');state.overlay = 'dialogue'; save(); render(); }
function talkRoomPerson(id) {
  const actor = state.view;
  if (!ROOM_STAFF[actor]?.[id]) return;
  state.actor = actor; state.roomPeople[actor] = id; state.overlay = 'dialogue';
  state.replies[actor] = null;
  save(); render();
}
function roomGuide(actor) {
  if (actor === 'bakery') {
    if (!has('bakery', ['order', 'cost'])) return 'marta';
    if (!has('bakery', ['one', 'two', 'three'])) return 'paolo';
    return null;
  }
  if (actor === 'winery') {
    if (!has('winery', ['options', 'taste'])) return 'sofia';
    if (!has('winery', ['stock', 'forecast'])) return 'giulia';
    return null;
  }
  if (!has('hotel', ['price', 'bookings'])) return 'lucia';
  if (!has('hotel', ['other', 'comparable'])) return 'marco';
  if (!has('hotel', ['full', 'costs'])) return 'elena';
  return null;
}
function nextTask() {
  if (!state.visits.includes('hotel')) return { actor: 'hotel', label: 'Meet Lucia at the hotel', action: 'Ask about the 80-room hotel and the EUR reference observations.' };
  if (!has('hotel', ['price', 'bookings'])) return { actor: 'hotel', label: 'Ask Lucia about the case', action: 'Collect her reference price and bookings, including the units.' };
  if (!has('hotel', ['other', 'comparable'])) return { actor: 'hotel', label: 'Ask Marco about the comparison', action: 'Collect his comparison observation and the comparable conditions.' };
  if (!has('hotel', ['full', 'costs'])) return { actor: 'hotel', label: 'Ask Elena about capacity and costs', action: 'Distinguish nightly room capacity from period demand and identify missing cost information.' };
  if (!state.caseHotel.demand) return { actor: 'hotel', label: 'Derive the demand function', action: 'Use the two points collected from different actors, then check your function in the workspace.' };
  if (!state.caseHotel.mr) return { actor: 'hotel', label: 'Derive TR and MR', action: 'Use your checked demand function to work out TR and MR.' };
  if (!state.caseHotel.elasticity) return { actor: 'hotel', label: 'Calculate price elasticity', action: 'Calculate price elasticity of requested rooms at €170.' };
  if (!state.caseHotel.interpretation) return { actor: 'hotel', label: 'Advise the hotel', action: 'Predict demand, capped sales and room revenue for your chosen rate.' };
  return { actor: 'hotel', label: 'Hotel case complete · Review your notebook', action: 'Export your work for discussion. Bakery, wine and street practice are optional extensions.' };
}
function nextPeriodGuests() { return SCENARIO.wine.dinnerGuests - SCENARIO.wine.outsideDiners; }
function dinnerBottles() { return Math.ceil((nextPeriodGuests() + SCENARIO.wine.outsideDiners) * SCENARIO.wine.bottlesPerDiner); }
function progressTrail() {
 const p=state.caseHotel,marks=[has('hotel',['price','bookings','other','comparable','full','costs']),!!p.demand,!!p.mr,!!p.elasticity,!!p.interpretation];
 const labels=['Gather evidence','Model demand','Analyse revenue','Interpret elasticity','Recommend a rate'];
 const current=marks.findIndex(v=>!v);
 return `<ol class="meeting-progress" aria-label="Hotel case progress">${labels.map((label,i)=>`<li class="${marks[i]?'done':i===current?'current':''}" ${i===current?'aria-current="step"':''}><span>${marks[i]?'✓':i+1}</span>${label}</li>`).join('')}</ol>`;
}
function townView() {
 return `<div class="scene-heading"><div><p class="eyebrow">MANAGERIAL CITY · LAKE GARDA</p><h1>Your investigation starts here.</h1><p>Choose a building to enter. Speak with the team, gather the evidence and make your recommendation.</p></div><a href="student-case.html" target="_blank" rel="noopener">Read the hotel brief ↗</a></div>${progressTrail()}<div class="scene-host">${townScene()}${state.overlay==='street'?streetOverlay():state.overlay==='workspace'?workspaceOverlay():''}</div><nav class="district-links" aria-label="Places to visit">${[['hotel','Hotel Sole Nascente','Main case · Demand, revenue and pricing'],['bakery','Marta’s Bakery','Optional · Production and marginal product'],['winery','Sole Vineyard','Optional · Wine supply and purchasing']].map(([id,name,description])=>`<button class="district-link" data-visit="${id}"><strong>${name}</strong><small>${description}</small><span>Enter ↗</span></button>`).join('')}</nav><nav class="street-links" aria-label="Optional street exercises"><span>Optional street encounters</span>${STREET_PEOPLE.map(p=>`<button data-street="${p.id}">${esc(p.name)} · ${state.street[p.id]?.solved?'Completed':'Utility exercise'} ↗</button>`).join('')}</nav>`;
}
function roomView(actor) {
 const staff=ROOM_STAFF[actor],meeting=MEETINGS[actor];
 return `<div class="scene-heading"><div><p class="eyebrow">${actor==='hotel'?'MAIN HOTEL CASE':'OPTIONAL EXTENSION'} · ${meeting.location}</p><h1>${meeting.title}</h1><p>You’re at the table. Select a staff member to speak, or open the workbook in front of you.</p></div><button class="back-to-town" data-view="town">← Back to town</button></div>${progressTrail()}<div class="scene-host meeting-host">${meetingScene(actor,staff,esc)}${state.overlay==='dialogue'?dialogueOverlay():state.overlay==='workspace'?workspaceOverlay():''}</div><nav class="interior-actions" aria-label="Meeting controls">${Object.entries(staff).map(([id,p])=>`<button data-person="${id}"><strong>${esc(p.name)}</strong><small>${esc(p.role)}</small></button>`).join('')}<button data-action="workspace"><strong>Your workbook</strong><small>Calculations, evidence and recommendation</small></button><button data-view="town"><strong>Leave the meeting</strong><small>Return to the town overview</small></button></nav><p class="meeting-note">Your conversations, notes and unfinished calculations are saved in this browser. Return to any colleague whenever you need more information.</p>`;
}
// Topic prompts help students start an interview; they fill the box but the student still edits and sends the question.
const STARTERS = {
  lucia: ['your reference room price', 'the bookings at that price', 'the conditions behind your figures'],
  marco: ['your comparison price', 'the bookings at that price', 'whether the two dates are comparable'],
  elena: ['the hotel’s room capacity', 'the operating costs per room'],
  marta: ['the hotel’s bread order', 'labour and ingredient costs'],
  paolo: ['output with one, two or three bakers', 'the oven'],
  sofia: ['the wine options and prices', 'the tasting results'],
  giulia: ['estate stock', 'the dinner forecast']
};
function dialogueOverlay() {
  const id = state.actor, actor = ACTORS[id], current = state.replies[id];
  const speaker = ROOM_IDS.includes(state.view) ? roomPerson(id) : actor;
  const turns = (conversations.get(state.roomPeople[id]) || []).slice(-30).reverse().map(turn => ({ detail: turn.question, data: { answer: turn.answer, source: turn.source, reason: turn.reason } }));
  const pending = pendingQuestions.get(state.roomPeople[id]);
  const latest = turns[0]?.data;
  // Students only see a reason when they can act on it; configuration problems stay in the exported notebook for the instructor.
  const fallbackLabels = {offline_mode:'Case reply · Offline mode',concurrency_limit:'Case reply · Busy, try again shortly',session_rate_limit:'Case reply · Please pause before asking again',ip_rate_limit:'Case reply · Busy, try again shortly'};
  const replyLabel = latest?.source === 'model' ? 'AI reply' : latest?.source === 'mock' ? 'Simulated reply · Offline test' : latest?.source === 'boundary' ? 'Case reply · Student-work rule' : latest ? (fallbackLabels[latest.reason] || 'Case reply') : '';
  return `<div class="scene-shade"></div><section class="scene-dialogue business-${id}" role="dialog" aria-modal="true" aria-label="Conversation with ${esc(speaker.name)}">
    <div class="scene-dialogue-head"><span>${esc(speaker.name)} · ${esc(speaker.role)}</span><button type="button" data-action="close-overlay" aria-label="Close conversation" title="Close conversation">×</button></div>
    <div class="scene-interior ${id}" aria-hidden="true"><i></i><b></b><em></em></div>
    ${turns.length ? `<div class="student-turn"><b>You asked:</b> ${esc(turns[0].detail)}</div>` : ''}<div class="scene-speech" aria-live="polite"><div class="scene-avatar ${id}" aria-hidden="true">${esc(speaker.name.slice(0, 1))}</div><p>${esc(turns[0]?.data.answer || speaker.introduction)}</p></div>
    ${pending ? '<small role="status">Waiting for a reply… You can close this conversation while it loads.</small>' : ''}${replyLabel ? `<small class="reply-source" role="status">${esc(replyLabel)}</small>` : ''}
    ${turns.length > 1 ? `<details class="conversation-history"><summary>Earlier in this conversation</summary>${turns.slice(1).reverse().map(row => `<p><b>You:</b> ${esc(row.detail)}<br><b>${esc(speaker.name)}:</b> ${esc(row.data.answer)}</p>`).join('')}</details>` : ''}
    <form class="free-question" data-form="free-question" aria-busy="${Boolean(pending)}"><label for="free-question-input">Your question for ${esc(speaker.name)}</label><div><input id="free-question-input" name="question" maxlength="400" autocomplete="off" required value="${esc(pending?.input || state.questionDrafts[state.roomPeople[id]] || '')}" ${pending ? 'disabled' : ''} placeholder="Type your own question…"><button type="submit" ${pending ? 'disabled' : ''}>${pending ? 'Waiting…' : 'Ask'}</button></div><small>Ask for facts; you work out the calculation and decision.</small></form>${!pending && (STARTERS[state.roomPeople[id]] || []).length ? `<div class="question-starters"><span>Ask about</span>${STARTERS[state.roomPeople[id]].map(topic => `<button type="button" data-starter="${esc(topic)}">${esc(topic)}</button>`).join('')}</div>` : ''}
    <nav class="interview-switch" aria-label="Meeting colleagues"><span>Speak with</span>${Object.entries(ROOM_STAFF[id]).map(([key,p])=>`<button type="button" data-person="${key}" ${state.roomPeople[id]===key?'disabled':''}>${esc(p.name)}</button>`).join('')}</nav><div class="scene-dialogue-foot"><button type="button" class="scene-primary" data-action="workspace">Open ${id === 'hotel' ? 'hotel case' : id === 'bakery' ? 'production' : 'purchasing'} workspace →</button><button type="button" data-view="notebook" class="scene-secondary">Notebook</button></div>
  </section>`;
}
function openStreet(id) {
  if (!STREET_PEOPLE.some(person => person.id === id)) return;
  state.streetId = id; state.overlay = 'street'; save(); render();
}
function chooseStreet(id) {
  const person = STREET_PEOPLE.find(item => item.id === state.streetId);
  const option = person?.options.find(item => item.id === id);
  if (!option) return;
  const previous = state.street[person.id] || { attempts: 0, solved: false };
  const result = streetChoice(person, option.amounts);
  const best = bestStreetChoice(person);
  const correct = result.affordable && result.utility === best.utility;
  state.street[person.id] = { choice: id, attempts: previous.attempts + 1, solved: previous.solved || correct };
  record('utility_choice', 'street', `${person.name}: chose ${option.amounts.join(' and ')} items; €${result.cost} spent; ${result.utility} utility points${correct ? ' (highest affordable total)' : ''}.`, { person: person.name, choice: option.amounts, result, correct });
  render();
}
function streetOverlay() {
  const person = STREET_PEOPLE.find(item => item.id === state.streetId);
  if (!person) return '';
  const answer = state.street[person.id];
  const chosen = person.options.find(option => option.id === answer?.choice);
  const outcome = chosen ? streetChoice(person, chosen.amounts) : null;
  const best = bestStreetChoice(person);
  const correct = outcome?.affordable && outcome.utility === best.utility;
  return `<div class="scene-shade"></div><section class="street-dialogue" role="dialog" aria-modal="true" aria-label="Utility choice with ${esc(person.name)}">
    <header><div><small>${esc(person.role)} · Street encounter</small><strong>${esc(person.name)} needs your advice</strong></div><button type="button" data-action="close-overlay" aria-label="Close street exercise" title="Close">×</button></header>
    <div class="street-body"><p>${esc(person.question)}</p><div class="street-goods">${person.goods.map(good => `<div><b>${esc(good.name)}</b><span>€${good.price} each</span><small>Extra utility from each: ${good.marginalUtility.join(', ')}</small></div>`).join('')}</div><small class="street-context">Illustrative utility points for this classroom exercise.</small>
    <span class="scene-caption">Choose a bundle</span><div class="street-options">${person.options.map(option => { const result = streetChoice(person, option.amounts); return `<button type="button" data-street-choice="${option.id}" ${answer?.choice === option.id ? 'aria-current="true"' : ''}><strong>${option.amounts.map((amount, i) => `${amount} ${person.goods[i].name}`).join(' + ')}</strong><small>Cost €${result.cost} · ${result.affordable ? 'within budget' : 'over budget'}</small></button>`; }).join('')}</div>
    ${outcome ? `<div class="street-result ${correct ? 'correct' : ''}" role="status"><b>${correct ? 'Best affordable choice' : 'Look again'}</b><p>Your bundle costs €${outcome.cost} and gives ${outcome.utility} utility points. ${correct ? `No affordable combination gives more than ${best.utility} points. Add the marginal utility of each item to see why.` : 'Add the extra utility from each item, then compare the affordable bundles.'}</p></div>` : ''}</div>
  </section>`;
}
function scratchResult(actor) {
  const { left, operator, right } = state.scratchpads[actor];
  if (left === '' || right === '') return { valid: false, text: 'Enter two numbers to calculate.' };
  const a = Number(left), b = Number(right);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return { valid: false, text: 'Use valid numbers.' };
  if (operator === '/' && b === 0) return { valid: false, text: 'Cannot divide by zero.' };
  const value = { '+': a + b, '-': a - b, '×': a * b, '/': a / b }[operator];
  return Number.isFinite(value) ? { valid: true, value, text: `${fmt(a)} ${operator} ${fmt(b)} = ${fmt(value)}` } : { valid: false, text: 'Check the numbers.' };
}
function formulaHelp(actor) {
  if (actor === 'hotel') {
    return `<p><code>TR(Q) = P(Q) × Q</code><br><code>MR(Q) = dTR/dQ</code> for uncapped demand revenue.</p><p><code>Q = (P − a) / b</code> for <code>P(Q) = a + bQ</code>.</p><p><code>Price elasticity = (1 / b) × (P / Q)</code>. Use the €170 reference observation.</p><p><code>Rooms sold = min(requested rooms, 80)</code><br><code>Room revenue = price × rooms sold</code>.</p><p>Uncapped MR does not describe capped sales. Operating costs are missing.</p>`;
  }
  if (actor === 'bakery') return `<p><code>Extra output = new rolls − previous rolls</code><br>Compare the extra rolls from each additional baker.</p><p><code>Order cost = (€20 × bakers) + (€0.60 × rolls produced)</code>.</p><p><code>Guests served = min(rolls, 60)</code><br><code>Contract contribution = (€3 × guests served) − order cost</code>.</p><p>Contribution from this contract is not total hotel profit.</p>`;
  return `<p><code>Purchase cost = (estate bottles × €12) + (house bottles × €8)</code>.</p><p>Cover the forecast dinners, but remember that estate supply is limited to 30 bottles. A tasting score does not measure willingness to pay or profit.</p>`;
}
function scratchpad(actor) {
  const s = state.scratchpads[actor];
  return `<details class="scratchpad"><summary>Scratchpad <small>optional</small></summary><div class="scratch-body"><div class="scratch-calc"><input type="number" step="any" inputmode="decimal" data-scratch-field="left" aria-label="First number" placeholder="Number" value="${esc(s.left)}"><select data-scratch-field="operator" aria-label="Operation">${['+', '-', '×', '/'].map(op => `<option value="${op}" ${s.operator === op ? 'selected' : ''}>${op}</option>`).join('')}</select><input type="number" step="any" inputmode="decimal" data-scratch-field="right" aria-label="Second number" placeholder="Number" value="${esc(s.right)}"></div><output class="scratch-result" aria-live="polite">${esc(scratchResult(actor).text)}</output><button type="button" class="scratch-add" data-action="scratch-add">Add result to notes</button><label for="scratch-notes-${actor}">Working notes</label><textarea id="scratch-notes-${actor}" data-scratch-field="notes" rows="4" maxlength="2000" placeholder="Keep your calculations here...">${esc(s.notes)}</textarea><small>Saved on this device, separate from your answer.</small></div></details>`;
}
function workspaceOverlay() {
  const id = state.actor, actor = ACTORS[id];
  const contact = ROOM_IDS.includes(state.view) ? roomPerson(id) : actor;
  // Optional extensions share the hotel workbook's card layout; their logic and form names are unchanged.
  const task = id === 'hotel' ? caseHotelTask(state.caseHotel, state.interviews.hotel, esc) : `<p class="wb-context">Optional extension · illustrative euro figures, independent of the hotel room-demand case.</p><section class="wb-card wb-ext">${id === 'bakery' ? bakeryTask() : wineryTask()}</section>`;
  const latest = state.log.filter(entry => entry.actor === id && entry.kind === 'question');
  return `<div class="scene-shade"></div><section class="mini-workspace business-${id}" role="dialog" aria-modal="true" aria-label="${id === 'hotel' ? 'Hotel' : esc(actor.name)} calculation workspace">
    <div class="mini-head"><div><small>${id === 'hotel' ? 'At the hotel meeting table · EUR demonstration' : 'At the '+(id==='bakery'?'bakery work table':'winery tasting table')+' · Optional extension'}</small><strong>${id === 'hotel' ? 'Hotel case exercises' : id === 'bakery' ? 'Breakfast production' : 'Wine purchasing'}</strong></div><button type="button" data-action="close-overlay" aria-label="Close workspace" title="Close workspace">×</button></div>
    <div class="mini-columns"><aside class="mini-tools"><div class="mini-tool-links"><button type="button" class="scene-secondary" data-action="dialogue">← Talk to ${esc(contact.name)}</button><button type="button" class="scene-secondary" data-view="notebook">Notebook</button></div><details class="mini-evidence" open><summary>Collected evidence <small>${latest.length} saved</small></summary><div>${latest.length ? latest.map(entry => `<div class="mini-note"><small>${esc(entry.data?.speaker||'Hotel team')}</small><b>${esc(entry.detail)}</b><p>${esc(entry.data?.answer || '')}</p></div>`).join('') : '<p>No evidence yet. Ask the team about the information you need.</p>'}</div></details><div class="formula-tool"><button type="button" data-action="formula-help" aria-expanded="false" aria-controls="formula-help-${id}">Formula help <span aria-hidden="true">?</span></button><div id="formula-help-${id}" class="formula-content" hidden>${formulaHelp(id)}</div></div>${scratchpad(id)}</aside><div class="mini-task">${task}${id === 'hotel' ? `<div class="button-row"><button class="button secondary" data-action="hint">Need a hint?</button></div>${hintText('hotel')}` : ''}</div></div>
  </section>`;
}
function reflectionForm(actor, value = '') {
  const prompt = actor === 'hotel' ? 'After seeing demand, MR, room revenue, and the capacity limit, would you keep or revise your rate? Why?'
    : actor === 'bakery' ? 'After comparing the three plans, would you keep or revise your breakfast order? Why?'
    : 'After seeing the quantities and purchase cost, would you keep or revise your wine order? Why?';
  return `<form class="post-result-reflection" data-form="${actor}-reflect"><label class="field">${prompt}<textarea name="reflection" minlength="25" required placeholder="Use the result to explain your next move...">${esc(value)}</textarea></label><button class="button secondary">${value ? 'Update reflection' : 'Save reflection'}</button>${value ? '<span class="reflection-saved">Reflection saved in the notebook</span>' : ''}</form>`;
}
function bakeryTask() {
  const b = state.breakfast, ready = has('bakery', ['order', 'one', 'two', 'three', 'cost']);
  const tested = new Set(b.runs.filter(run => run.verified !== false).map(run => run.bakers));
  const nextBakers = SCENARIO.breakfast.plans.find(plan => !tested.has(plan.bakers))?.bakers ?? 1;
  let body = `<span class="stage-badge">${!ready ? '01 · Investigate production' : tested.size < 3 ? '02 · Calculate and test' : '03 · Compare and decide'}</span>`;
  if (!ready) {
    body += `<h2>Find the production facts</h2><p>Ask Marta about the hotel order and costs. Ask Paolo how many rolls one, two, and three bakers produce using the same oven.</p><div class="step-list">${[['order','Hotel order'],['one','One baker'],['two','Two bakers'],['three','Three bakers'],['cost','Labour and ingredient cost']].map(([id,label]) => `<div class="step ${asked('bakery',id)?'done':''}"><b>${asked('bakery',id)?'✓':'•'}</b><span>${label}</span></div>`).join('')}</div>`;
  } else {
    body += `<h2>${tested.size < 3 ? 'Calculate a production plan' : 'Choose a plan you can defend'}</h2><p>Use the figures you gathered to calculate extra output, order cost, and guests served. Test all three plans before choosing.</p><div class="scroll-table"><table class="observation-table"><tr><th>Bakers</th><th>Rolls from one oven</th></tr>${SCENARIO.breakfast.plans.map(plan => `<tr><td>${plan.bakers}</td><td>${plan.rolls}</td></tr>`).join('')}</table></div><p class="muted">Hotel order: ${SCENARIO.breakfast.guests} rolls · Labour: €20 per baker for a one-hour breakfast batch · Ingredients: €0.60 per roll produced. Surplus rolls have no resale value in this contract.</p><div class="step-list">${SCENARIO.breakfast.plans.map(plan => `<div class="step ${tested.has(plan.bakers) ? 'done' : ''}"><b>${tested.has(plan.bakers) ? '✓' : '•'}</b><span>${plan.bakers} baker${plan.bakers > 1 ? 's' : ''} ${tested.has(plan.bakers) ? 'tested' : 'to test'}</span></div>`).join('')}</div>
    <form data-form="bakery-test"><label class="field">Bakers scheduled<select name="bakers">${SCENARIO.breakfast.plans.map(p => `<option value="${p.bakers}" ${nextBakers === p.bakers ? 'selected' : ''}>${p.bakers} baker${p.bakers > 1 ? 's' : ''}</option>`).join('')}</select></label><div class="field-grid"><label class="field">Extra rolls from this baker<input name="predictedExtra" type="number" min="0" step="any" required placeholder="Difference from prior plan"></label><label class="field">Predicted order cost (€)<input name="predictedCost" type="number" min="0" step="any" required placeholder="Labour + ingredients"></label><label class="field">Predicted guests served<input name="prediction" type="number" min="0" max="60" step="any" required placeholder="At most 60"></label></div><button class="button">Test this production plan</button></form>`;
    if (b.runs.length) body += `<details class="prior-tests"><summary>Review tested plans (${tested.size}/3 verified)</summary><div class="scroll-table"><table class="data-table"><tr><th>Bakers</th><th>Your extra</th><th>Actual extra</th><th>Served</th><th>Order cost</th><th>Status</th></tr>${b.runs.map(r => `<tr><td>${r.bakers}</td><td>${fmt(r.predictions?.extraOutput)}</td><td>${r.verified ? r.extraOutput : '—'}</td><td>${r.verified ? r.served : '—'}</td><td>${r.verified ? eur(r.orderCost) : '—'}</td><td>${r.verified === false ? 'Re-test' : 'Checked'}</td></tr>`).join('')}</table></div></details>`;
    if (tested.size === 3) body += `<hr class="section-rule"><h3>Final breakfast order</h3><p>Which plan best balances service with cost? You can still test another option first.</p><form data-form="bakery-decide"><label class="field">Choose number of bakers<select name="bakers">${SCENARIO.breakfast.plans.map(p => `<option value="${p.bakers}" ${b.decision?.bakers === p.bakers ? 'selected' : ''}>${p.bakers} baker${p.bakers > 1 ? 's' : ''}</option>`).join('')}</select></label><label class="field">Explain your decision<textarea name="reason" required placeholder="Compare extra output, guests served, costs, and the fixed oven...">${esc(b.decision?.reason || '')}</textarea></label><button class="button">${b.decision ? 'Update order' : 'Commit breakfast order'}</button></form>`;
    if (b.decision) body += `<div class="notice"><b>Current order:</b> ${b.decision.bakers} bakers serve ${b.decision.served}/60 guests. Contribution from this breakfast contract is ${eur(b.decision.contribution)}, not total hotel profit.</div>${reflectionForm('bakery', b.decision.reflection)}`;
  }
  if (b.feedback) body += `<p class="feedback ${b.feedback.startsWith('Good') || b.feedback.startsWith('Saved') ? 'good' : ''}" role="status">${esc(b.feedback)}</p>`;
  body += `<div class="button-row"><button class="button secondary" data-action="hint">Need a hint?</button></div>${hintText('bakery')}`;
  return body;
}
function wineryTask() {
  const ready = has('winery', ['options', 'stock', 'forecast', 'taste']);
  let body = `<span class="stage-badge">${ready ? '02 · Compare purchase options' : '01 · Interview the winery team'}</span>`;
  if (!ready) body += `<h2>What can the winery supply?</h2><p>Ask Sofia about the wines and tasting results. Ask Giulia about available stock and the hotel’s dinner forecast.</p><div class="step-list">${[['options','Purchase options'],['stock','Estate supply limit'],['forecast','Dinner forecast'],['taste','Tasting evidence']].map(([id,label]) => `<div class="step ${asked('winery',id)?'done':''}"><b>${asked('winery',id)?'✓':'•'}</b><span>${label}</span></div>`).join('')}</div>`;
  else {
    const bottles = dinnerBottles();
    body += `<h2>Choose wine for ${nextPeriodGuests() + SCENARIO.wine.outsideDiners} diners</h2><p>This optional extension assumes ${nextPeriodGuests()} resident dinner guests plus ${SCENARIO.wine.outsideDiners} outside diners, one 750 ml bottle shared by two adult diners who choose wine. These figures are independent of the hotel room-demand estimate. House wine is €8 per bottle; estate reserve is €12 and limited to 30 bottles. Calculate quantities and cost before ordering.</p><form data-form="winery-decide"><div class="choice-cards">${SCENARIO.wine.options.map(opt => `<label class="choice-card"><input type="radio" name="choice" value="${opt.id}" ${state.winery.choice === opt.id ? 'checked' : ''} required><span><b>${opt.id === 'mixed' ? 'Estate stock first then house wine' : 'House wine only'}</b><small>${esc(opt.tasting)}</small></span></label>`).join('')}</div><div class="field-grid"><label class="field">Estate bottles<input name="predictedEstate" type="number" min="0" max="30" step="1" required placeholder="0–30"></label><label class="field">House bottles<input name="predictedHouse" type="number" min="0" step="1" required placeholder="Cover the rest"></label><label class="field">Predicted purchase cost (€)<input name="predictedCost" type="number" min="0" step="any" required placeholder="Work out total"></label></div><label class="field">Why this option?<textarea name="reason" required placeholder="Discuss cost, availability, and what is still uncertain...">${esc(state.winery.reason)}</textarea></label><button class="button">${state.winery.choice ? 'Test revised order' : 'Test and save wine order'}</button></form>`;
    if (state.winery.choice) body += `<div class="notice ${state.winery.needsReview ? 'warning' : ''}" data-wine-result><b>Your last tested order:</b> ${state.winery.estate} estate + ${state.winery.house} house bottles · ${eur(state.winery.cost)} purchase cost. ${state.winery.needsReview ? 'The room forecast changed. Calculate the new quantities and test this order again.' : 'We have not estimated its effect on hotel profit or guest satisfaction.'}</div>${state.winery.needsReview ? '' : reflectionForm('winery', state.winery.reflection)}`;
  }
  if (state.winery.feedback) body += `<p class="feedback ${state.winery.feedback.startsWith('Saved') ? 'good' : ''}" role="status">${esc(state.winery.feedback)}</p>`;
  body += `<div class="button-row"><button class="button secondary" data-action="hint">Need a hint?</button></div>${hintText('winery')}<details><summary>Later: own-winery investment</summary><p>A make-or-buy investment requires initial outlay, future cash flows, opportunity cost, a discount rate, and risk. This first district covers the purchase decision only.</p></details>`;
  return body;
}
function hintText(actor) {
  const stage = actor === 'hotel' ? caseHotelStage(state.caseHotel) : null;
  const level = state.hints[stage ? `hotel-${stage}` : actor] || 0;
  if (!level) return '';
  const hotelHints = {
    demand: ['Find one complete price–quantity observation from each of Lucia and Marco.', 'Choose your axes and compare the changes between observations.', 'Check whether your function reproduces both observations under the stated conditions.'],
    mr: ['Multiply your checked P(Q) by Q to find TR(Q).', 'Differentiate TR(Q) term by term for MR(Q).', 'Keep the sign and distinguish uncapped revenue from sales with a capacity limit.'],
    elasticity: ['Use the €170 observation and its requested rooms.', 'Invert the inverse-demand slope to obtain dQ/dP.', 'Interpret a percentage demand response, holding other demand conditions fixed.'],
    interpretation: ['Calculate requested rooms using the demand equation.', 'Cap rooms sold at 80 before calculating room revenue.', 'A revenue comparison cannot establish profit maximization when operating costs are missing.'],
    complete: ['Review your saved reasoning in the notebook.', 'Check that your units and assumptions are clear.', 'Export your notebook for discussion with your instructor.']
  };
  const hints = actor === 'hotel' ? hotelHints[stage]
    : actor === 'bakery' ? ['Compare extra output from each additional baker.', 'Compare each crew’s output with the order; extra production may not serve additional guests.', 'Compare the contribution for each plan: breakfast revenue minus the bread order cost.']
    : ['The estate can provide only 30 bottles.', 'First calculate the bottle requirement from the dinner forecast and sharing assumption.', 'A tasting score is not a measured willingness to pay.'];
  return `<div class="hint-box">Hint ${Math.min(level, 3)}: ${esc(hints[Math.min(level, 3) - 1])}</div>`;
}
function notebookView() {
  const interviews = state.log.filter(e => e.kind === 'question');
  const work = state.log.filter(e => e.kind !== 'question' && e.kind !== 'visit');
  const returnPlace = ROOM_IDS.includes(state.notebookReturn) ? state.notebookReturn : 'town';
  const h = state.caseHotel, done = caseHotelComplete(h);
  const hints = Object.entries(state.hints || {}).filter(([key]) => key.startsWith('hotel')).reduce((sum, [, n]) => sum + n, 0);
  const row = (label, value) => `<div class="metric-row"><span>${label}</span><strong>${value}</strong></div>`;
  const step = (n, title, ok, body) => `<li class="nb-step ${ok ? 'done' : ''}"><b aria-hidden="true">${ok ? '✓' : n}</b><div><h3>${title}</h3>${ok ? body : '<p class="empty">Not finished yet.</p>'}</div></li>`;
  // Evidence grouped by the person who gave it, oldest question first.
  const byPerson = new Map();
  for (const e of [...interviews].reverse()) { const who = e.data?.speaker || e.actor; byPerson.set(who, [...(byPerson.get(who) || []), e]); }
  const evidence = byPerson.size ? [...byPerson].map(([who, rows]) => `<div class="nb-person"><h3>${esc(who)}</h3>${rows.map(e => `<div class="entry"><strong>${esc(e.detail)}</strong><p>${esc(e.data?.answer || '')}</p></div>`).join('')}</div>`).join('') : '<p class="empty">Interview the hotel staff to begin.</p>';
  const ext = [
    state.breakfast.decision ? `<div class="nb-ext"><h3>Bakery · ${state.breakfast.decision.bakers} bakers</h3><p>${state.breakfast.decision.served}/60 guests served · ${eur(state.breakfast.decision.contribution)} contract contribution</p>${state.breakfast.decision.reason ? `<blockquote>${esc(state.breakfast.decision.reason)}</blockquote>` : ''}${state.breakfast.decision.reflection ? `<blockquote>${esc(state.breakfast.decision.reflection)}</blockquote>` : ''}</div>` : '',
    state.winery.choice ? `<div class="nb-ext"><h3>Wine · ${state.winery.choice === 'house' ? 'House wine only' : 'Estate stock first, then house wine'}</h3><p>${state.winery.estate ?? 0} estate + ${state.winery.house ?? 0} house bottles · ${eur(state.winery.cost || 0)} purchase cost</p>${state.winery.reflection ? `<blockquote>${esc(state.winery.reflection)}</blockquote>` : ''}</div>` : ''
  ].join('');
  return `<div class="screen-head"><div><p class="eyebrow">${storageUnavailable ? 'Kept in this tab only' : 'Saved on this device'}</p><h1>Field notebook</h1></div><div class="button-row"><button class="button secondary" data-view="${returnPlace}">← ${returnPlace[0].toUpperCase() + returnPlace.slice(1)}</button><button class="button secondary" data-action="print">Print or save as PDF</button><button class="button" data-action="export">Export JSON ↓</button></div></div>
  <section class="panel nb-id"><label class="field">Your name or student number <small>(included when you export or print, so your instructor knows whose work this is)</small><input data-student-name maxlength="80" autocomplete="name" value="${esc(state.studentName || '')}" placeholder="e.g. Maria Rossi · s123456"></label></section>
  <div class="notebook-grid nb-report">
  <section class="panel full"><h2>Hotel case · Saved rate</h2><p>${done ? 'Completed · Written reasoning awaits instructor review.' : 'Continue the hotel workspace to finish the main assignment.'}${hints ? ` · ${hints} hint${hints > 1 ? 's' : ''} used` : ''}</p>
    <ol class="nb-steps">
      ${step(1, 'Demand line', h.demand, h.demand ? `<p><code>P(Q) = ${esc(h.demand.intercept)} + (${esc(h.demand.slope)})Q</code></p>` : '')}
      ${step(2, 'Total and marginal revenue', h.mr, h.mr && h.demand ? `<p><code>TR(Q) = ${esc(h.demand.intercept)}Q + (${esc(h.mr.tr)})Q²</code> · <code>MR(Q) = ${esc(h.demand.intercept)} + (${esc(h.mr.mr)})Q</code></p>` : '')}
      ${step(3, 'Price elasticity at €170', h.elasticity, h.elasticity ? `<p>Your elasticity: <b>${esc(h.elasticity.value)}</b></p><blockquote>${esc(h.elasticity.explanation)}</blockquote>` : '')}
      ${step(4, 'Room rate', h.interpretation, h.interpretation ? `<p>${eur(h.interpretation.price)} · ${fmt(h.interpretation.requested)} requested · ${fmt(h.interpretation.sold)} sold · ${eur(h.interpretation.revenue)} room revenue</p><blockquote>${esc(h.interpretation.reflection)}</blockquote>` : '')}
    </ol>${done ? hotelDebrief(h, esc) : ''}${state.archives?.length ? '<p class="muted">Work from the previous hotel exercise is preserved in the exported notebook under archives.</p>' : ''}</section>
  <section class="panel"><h2>Evidence by person</h2>${evidence}</section>
  <section class="panel"><h2>Optional extensions</h2>${ext || '<p class="empty">No bakery or wine decisions yet. These are optional.</p>'}
    <h2 class="nb-sub">Current results</h2>${row('Hotel TR and MR', h.mr ? 'Completed' : 'To explore')}${row('Hotel elasticity', h.elasticity ? 'Checked' : 'To explore')}${row('Hotel advice', h.interpretation ? 'Saved' : 'To write')}${row('Bakery extension', state.breakfast.decision ? `${state.breakfast.decision.bakers} bakers` : 'Not decided')}${row('Wine extension', state.winery.choice ? (state.winery.choice === 'house' ? 'House' : 'Mixed') : 'Not decided')}</section>
  <details class="panel full nb-log"><summary>Full activity log (${work.length} entries)</summary>${work.length ? work.map(e => `<div class="entry"><strong>${esc(e.kind.replaceAll('_',' '))} · ${esc(ACTORS[e.actor]?.name || e.actor)}</strong><p>${esc(e.detail)}</p><small>${new Date(e.at).toLocaleString()}</small></div>`).join('') : '<p class="empty">Your proposals, tests, revisions, hints, and decisions will appear here.</p>'}</details>
  </div><p class="muted nb-foot">The hotel case uses EUR and an 80-room limit. Bakery and winery are separate illustrative euro exercises. Export your notebook before clearing browser storage.</p>`;
}
function render() {
  document.querySelectorAll('[data-view]').forEach(button => button.classList.toggle('active', button.dataset.view === state.view));
  document.querySelector('#notebook-count').textContent = state.log.length;
  const showEntry = entryOpen || !state.mode;
  document.body.classList.toggle('at-entry', showEntry);
  document.body.classList.toggle('in-game', !showEntry);
  document.querySelector('.header').inert = showEntry || !!state.overlay;
  main.innerHTML = showEntry ? modeView() : state.view === 'town' ? townView() : ROOM_IDS.includes(state.view) ? roomView(state.view) : notebookView();
  if (storageUnavailable) main.insertAdjacentHTML('afterbegin', '<p class="notice" role="status">Browser storage is unavailable. Keep this tab open and export your notebook before leaving; your work cannot survive a reload.</p>');
  restoreDrafts();
  if (showEntry) {
    requestAnimationFrame(() => { if (!main.querySelector('.entry-card')?.contains(document.activeElement)) main.querySelector('[data-mode]')?.focus({preventScroll:true}); });
    return;
  }
  if (state.view === 'town' || ROOM_IDS.includes(state.view)) {
    if (state.overlay) requestAnimationFrame(() => {
      if (main.querySelector('[role="dialog"]')?.contains(document.activeElement)) return;
      const selector = state.overlay === 'dialogue' ? '#free-question-input' : state.overlay === 'street' ? '.street-options button' : '.mini-task input, .mini-task select, .mini-task textarea, .mini-tool-links button';
      main.querySelector(selector)?.focus({ preventScroll: true });
    });
  }
}
function modeView() {
  return `<section class="investigation-entry" aria-labelledby="mode-title"><div class="entry-world" aria-hidden="true"></div><div class="entry-veil" aria-hidden="true"></div><section class="entry-card" role="dialog" aria-modal="true" aria-labelledby="mode-title" aria-describedby="entry-description"><p class="entry-kicker">A managerial economics investigation</p><p class="entry-location">LAKE GARDA, ITALY · HOTEL SOLE NASCENTE</p><h1 id="mode-title">Take a seat.<br>Make your case.</h1><p id="entry-description">Enter the hotel, meet the team and gather your evidence. Work out the pricing decision yourself, with your workbook at the table.</p><div class="entry-steps" aria-label="Your investigation"><span>01 <b>Ask questions</b></span><span>02 <b>Do the calculations</b></span><span>03 <b>Make your case</b></span></div><button type="button" class="entry-start" data-mode="free">Enter the town <span aria-hidden="true">→</span></button><p class="entry-resume">${state.mode ? 'Your saved investigation will continue where you left off.' : 'Your calculations and notes are saved in this browser.'}</p><a class="entry-brief" href="student-case.html" target="_blank" rel="noopener">Read the student case brief ↗</a><p class="entry-optional">The hotel is the main case. Bakery, wine and street exercises are optional.</p></section><p class="entry-footer">HOTEL SOLE NASCENTE <span>Investigate. Calculate. Decide.</span></p></section>`;
}
function feedback(actor, message) { state[actor === 'bakery' ? 'breakfast' : actor].feedback = message; save(); render(); }
function handleForm(form) {
  const values = Object.fromEntries(new FormData(form));
  if (form.dataset.form.startsWith('case-hotel-')) {
    const result = evaluateCaseHotel(form.dataset.form, values, state.caseHotel);
    if (!result) return;
    state.caseHotel.feedback = result.feedback;
    state.caseHotel.feedbackOk = !!result.accepted;
    if (result.accepted) {
      delete state.drafts[form.dataset.form];
      delete state.caseHotel.editing;
    }
    record('case_work', 'hotel', result.feedback, { form: form.dataset.form, values });
    render(); return;
  }
  const reflectionActor = form.dataset.form.match(/^(bakery|winery)-reflect$/)?.[1];
  if (reflectionActor) {
    const reflection = String(values.reflection || '').trim();
    if (reflection.length < 25) return feedback(reflectionActor, 'Use the result to explain what you would keep or revise.');
    const decision = reflectionActor === 'bakery' ? state.breakfast.decision : state.winery;
    if (!decision || (reflectionActor === 'winery' && !decision.choice)) return;
    decision.reflection = reflection;
    delete state.drafts[form.dataset.form];
    record('reflection', reflectionActor, reflection);
    return feedback(reflectionActor, 'Saved: your post-result reflection is in the notebook.');
  }
  switch (form.dataset.form) {
    case 'bakery-test': {
      const bakers = Number(values.bakers), prediction = numericInput(values.prediction);
      if (!has('bakery', ['order', 'cost', 'one', 'two', 'three'])) return feedback('bakery', 'Collect the order, costs and crew observations first.');
      const plan = SCENARIO.breakfast.plans.find(p => p.bakers === bakers);
      if (!plan) return;
      const previousRolls = SCENARIO.breakfast.plans.find(p => p.bakers === bakers - 1)?.rolls ?? 0;
      const extraOutput = plan.rolls - previousRolls;
      const predictions = { extraOutput: numericInput(values.predictedExtra), orderCost: numericInput(values.predictedCost), served: prediction };
      if (Object.values(predictions).some(value => !Number.isFinite(value)) || !Number.isInteger(predictions.extraOutput) || !Number.isInteger(predictions.served)) return feedback('bakery', 'Enter whole roll and guest counts, and a valid order cost.');
      const outcome = bakeryOutcome(plan);
      const errors = [['extra output', predictions.extraOutput, extraOutput], ['order cost', predictions.orderCost, outcome.orderCost], ['guests served', predictions.served, outcome.served]].filter(([, predicted, actual]) => Math.abs(predicted - actual) > .02).map(([label]) => label);
      const result = { ...outcome, extraOutput, predictions, prediction, verified: errors.length === 0, at: new Date().toISOString() };
      if (result.verified) delete state.drafts[form.dataset.form];
      state.breakfast.runs.push(result);
      record('prediction_test', 'bakery', `${bakers} bakers: predicted ${fmt(predictions.extraOutput)} extra rolls, ${eur(predictions.orderCost)} cost, ${fmt(prediction)} served. ${errors.length ? 'Recheck the calculations before this plan is verified.' : `Verified: ${result.rolls} rolls, ${extraOutput} extra, ${eur(result.orderCost)} cost, ${result.served} served.`}`, result);
      return feedback('bakery', errors.length ? `Recheck your ${errors.join(', ')} against the crew observations, unit costs and order size. Re-test before deciding.` : `Good test: ${bakers} bakers produce ${result.rolls} rolls; extra output ${extraOutput}, cost ${eur(result.orderCost)}, ${result.served} guests served.`);
    }
    case 'bakery-decide': {
      const bakers = Number(values.bakers), reason = String(values.reason || '').trim();
      if (!SCENARIO.breakfast.plans.every(plan => state.breakfast.runs.some(run => run.verified && run.bakers === plan.bakers))) return feedback('bakery', 'Correctly test all three crews before choosing.');
      if (!SCENARIO.breakfast.plans.some(plan => plan.bakers === bakers)) return feedback('bakery', 'Choose one of the listed crews.');
      if (reason.length < 25) return feedback('bakery', 'Explain why the extra output is or is not worth its extra cost.');
      delete state.drafts[form.dataset.form];
      const result = bakeryOutcome(SCENARIO.breakfast.plans.find(p => p.bakers === bakers));
      state.breakfast.decision = { ...result, reason, at: new Date().toISOString() };
      record('decision', 'bakery', `${bakers} bakers; ${result.served} guests served; ${eur(result.contribution)} contribution. ${reason}`, state.breakfast.decision);
      const best = Math.max(...SCENARIO.breakfast.plans.map(p => bakeryOutcome(p).contribution));
      return feedback('bakery', `Saved: your plan serves ${result.served}/60 guests. ${result.contribution === best ? 'It has the highest contribution of these three plans.' : `A different plan reaches ${eur(best)} contribution; compare marginal benefit and cost.`}`);
    }
    case 'winery-decide': {
      const choice = values.choice, reason = String(values.reason || '').trim();
      if (!has('winery', ['options', 'stock', 'forecast'])) return feedback('winery', 'Collect prices, stock and forecast assumptions first.');
      if (!['house','mixed'].includes(choice)) { toast('Choose one wine plan.'); return; }
      if (reason.length < 25) { toast('Explain cost, availability, and remaining uncertainty.'); return; }
      const outcome = wineOutcome(choice, SCENARIO.wine, dinnerBottles());
      const predictions = { estate: numericInput(values.predictedEstate), house: numericInput(values.predictedHouse), cost: numericInput(values.predictedCost) };
      if (Object.values(predictions).some(value => !Number.isFinite(value)) || !Number.isInteger(predictions.estate) || !Number.isInteger(predictions.house)) { toast('Enter whole bottle quantities and a valid purchase cost.'); return; }
      const errors = [['estate bottles', predictions.estate, outcome.estate], ['house bottles', predictions.house, outcome.house], ['purchase cost', predictions.cost, outcome.cost]].filter(([, predicted, actual]) => Math.abs(predicted - actual) > .02).map(([label]) => label);
      if (errors.length) {
        record('purchase_check', 'winery', `${choice} plan: predicted ${predictions.estate} estate + ${predictions.house} house at ${eur(predictions.cost)}; calculation not yet verified.`, { predictions, outcome });
        return feedback('winery', `Check your ${errors.join(', ')}. Use the dinner forecast, bottle-sharing assumption, stock limit and unit prices. Recalculate before saving the order.`);
      }
      state.winery = { choice, reason, ...outcome, predictions, needsReview: false, feedback: 'Saved. Your purchase calculations were close.', at: new Date().toISOString() };
      delete state.drafts[form.dataset.form];
      record('decision', 'winery', `${choice} plan; predicted ${eur(predictions.cost)}, purchase cost ${eur(outcome.cost)}. ${reason}`, state.winery);
      toast(`Wine order checked · ${eur(outcome.cost)} purchase cost`); render(); return;
    }
  }
}
main.addEventListener('submit', e => {
  if (!e.target.matches('[data-form]')) return;
  e.preventDefault();
  if (e.target.dataset.form === 'free-question') { const question = new FormData(e.target).get('question'); e.target.querySelector('button[type="submit"]').disabled = true; askFree(question); return; }
  const name = e.target.dataset.form;
  captureDraft(e.target);
  const draft = [...e.target.elements].filter(input => input.name).map(input => ({ name: input.name, value: input.value, checked: input.checked, type: input.type }));
  handleForm(e.target);
  const replacement = main.querySelector(`[data-form="${name}"]`);
  const message = state.actor === 'hotel' ? state.caseHotel.feedback : state.actor === 'bakery' ? state.breakfast.feedback : state[state.actor]?.feedback;
  if (replacement?.closest('details') && message && !/^(Good|Saved)/.test(message)) replacement.closest('details').open = true;
  if (replacement && message && !/^(Good|Saved)/.test(message)) for (const field of draft) {
    const input = replacement.elements.namedItem(field.name);
    if (!input) continue;
    if (input instanceof RadioNodeList) {
      if (field.type === 'radio') for (const option of input) if (option.value === field.value) option.checked = field.checked;
      continue;
    }
    input.value = field.value;
    if (field.type === 'checkbox' || field.type === 'radio') input.checked = field.checked;
  }
});
function updateScratch(event) {
  const field = event.target.closest('[data-scratch-field]');
  if (!field || !state.actor) return;
  state.scratchpads[state.actor][field.dataset.scratchField] = field.value;
  save();
  const output = main.querySelector('.scratch-result');
  if (output) output.textContent = scratchResult(state.actor).text;
}
main.addEventListener('input', e => {
  captureDraft(e.target.closest('form'));
  updateScratch(e);
  if (e.target.matches('[data-price-slider], [data-price-input]')) {
    const slider = main.querySelector('[data-price-slider]');
    const input = main.querySelector('[data-price-input]');
    const value = e.target.value;
    if (e.target === slider) input.value = value;
    else if (value !== '' && Number.isFinite(Number(value))) slider.value = String(Math.round(Number(value)));
    main.querySelector('[data-selected-price]').textContent = value !== '' && Number.isFinite(Number(value)) ? eur(Number(value)) : '—';
    main.querySelector('[data-hotel-preview]').textContent = hotelPricePreview(value);
  }
});
main.addEventListener('input', e => { if (e.target.matches('[data-student-name]')) { state.studentName = e.target.value.slice(0, 80); save(); } });
main.addEventListener('change', e => { updateScratch(e); captureDraft(e.target.closest('form')); });
main.addEventListener('click', e => {
  const review = e.target.closest('[data-case-step]');
  if (review && state.caseHotel[review.dataset.caseStep]) {
    const step = review.dataset.caseStep;
    const result = state.caseHotel[step];
    const formName = { demand: 'case-hotel-demand', mr: 'case-hotel-mr', elasticity: 'case-hotel-elasticity', interpretation: 'case-hotel-advice' }[step];
    if (!state.drafts[formName] && step === 'demand') state.drafts[formName] = { intercept: result.intercept, slope: result.slope };
    if (!state.drafts[formName]) state.drafts[formName] = step === 'interpretation' ? { ...result, predictedRequested: result.requested, predictedSold: result.sold, predictedRevenue: result.revenue } : { ...result };
    state.caseHotel.editing = step;
    state.caseHotel.feedback = '';
    state.actor = 'hotel'; state.view = 'hotel'; state.overlay = 'workspace';
    save(); render(); return;
  }
  const mode = e.target.closest('[data-mode]'); if (mode) { entryOpen = false; state.mode = 'free'; record('mode', 'game', 'Started free-text conversations'); render(); return; }
  const view = e.target.closest('[data-view]'); if (view) { go(view.dataset.view); return; }
  const place = e.target.closest('[data-visit]'); if (place) { visit(place.dataset.visit); return; }
  const street = e.target.closest('[data-street]'); if (street) { openStreet(street.dataset.street); return; }
  const streetChoiceButton = e.target.closest('[data-street-choice]'); if (streetChoiceButton) { chooseStreet(streetChoiceButton.dataset.streetChoice); return; }
  const person = e.target.closest('[data-person]'); if (person) { talkRoomPerson(person.dataset.person); return; }
  const color = e.target.closest('[data-color]'); if (color) { state.player.color = color.dataset.color; save(); render(); return; }
  const starter = e.target.closest('[data-starter]');
  if (starter) {
    const input = main.querySelector('#free-question-input'); if (!input) return;
    input.value = `Could you tell me about ${starter.dataset.starter}?`;
    state.questionDrafts[state.roomPeople[state.actor]] = input.value; save();
    input.focus(); input.setSelectionRange(input.value.length, input.value.length); return;
  }
  const action = e.target.closest('[data-action]'); if (!action) return;
  if (action.dataset.action === 'change-mode') { state.mode = null; save(); render(); return; }
  if (action.dataset.action === 'finish-review') { delete state.caseHotel.editing; state.caseHotel.feedback = ''; save(); render(); return; }
  if (action.dataset.action === 'close-overlay') { closeOverlay(); return; }
  if (action.dataset.action === 'workspace') { openWorkspace(); return; }
  if (action.dataset.action === 'dialogue') { openDialogue(); return; }
  if (action.dataset.action === 'formula-help') {
    const panel = document.getElementById(action.getAttribute('aria-controls'));
    panel.hidden = !panel.hidden;
    action.setAttribute('aria-expanded', String(!panel.hidden));
    return;
  }
  if (action.dataset.action === 'scratch-add') {
    const result = scratchResult(state.actor);
    if (!result.valid) { toast(result.text); return; }
    const pad = state.scratchpads[state.actor];
    pad.notes = [pad.notes.trim(), result.text].filter(Boolean).join('\n').slice(0, 2000);
    main.querySelector('[data-scratch-field="notes"]').value = pad.notes;
    save(); return;
  }
  if (action.dataset.action === 'hint') {
    const actor = state.actor, stage = actor === 'hotel' ? caseHotelStage(state.caseHotel) : null;
    const key = stage ? `hotel-${stage}` : actor;
    state.hints[key] = Math.min(3, (state.hints[key] || 0) + 1);
    record('hint', actor, `Used ${stage ? `${stage} ` : ''}hint ${state.hints[key]}`); render(); return;
  }
  if (action.dataset.action === 'print') { window.print(); return; }
  if (action.dataset.action === 'export') {
    const blob = new Blob([JSON.stringify({ scenario: SCENARIO.label, exportedAt: new Date().toISOString(), student: state.studentName || '', state }, null, 2)], { type: 'application/json' });
    const slug = String(state.studentName || '').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);
    const url = URL.createObjectURL(blob), link = document.createElement('a'); link.href = url; link.download = slug ? `sole-bay-notebook-${slug}.json` : 'sole-bay-notebook.json'; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
});
document.querySelector('.tabs').addEventListener('click', e => {
  if (e.target.closest('[data-action="workspace"]')) { openWorkspace(); return; }
  const button = e.target.closest('[data-view]'); if (button) go(button.dataset.view);
});
window.addEventListener('keydown', e => {
  if (entryOpen || !state.mode) {
    if (e.key === 'Tab') {
      const controls=[...main.querySelectorAll('.entry-card button, .entry-card a')];
      const first=controls[0],last=controls.at(-1);
      if (first && (!main.contains(document.activeElement) || (e.shiftKey && document.activeElement===first) || (!e.shiftKey && document.activeElement===last))) { e.preventDefault();(e.shiftKey?last:first).focus(); }
    }
    return;
  }
  if (!['town', ...ROOM_IDS].includes(state.view) || !state.overlay) return;
  if (e.key === 'Escape') { e.preventDefault(); closeOverlay(); return; }
  const dialog=main.querySelector('[role="dialog"]');
  if (e.key === 'Tab' && dialog) {
    const controls=[...dialog.querySelectorAll('button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), a[href], summary, [tabindex="0"]')].filter(el=>el.getClientRects().length);
    const first=controls[0],last=controls.at(-1);
    if (first && (!dialog.contains(document.activeElement) || (e.shiftKey && document.activeElement===first) || (!e.shiftKey && document.activeElement===last))) {e.preventDefault();(e.shiftKey?last:first).focus();}
  }
});
document.querySelector('#restart').addEventListener('click', () => { if (!confirm('Restart this simulation? This clears all saved interviews, tests, and decisions on this device.')) return; localStorage.removeItem(KEY); conversations.clear(); pendingQuestions.clear(); conversationId=crypto.randomUUID(); state = blank(); entryOpen = true; render(); toast('New simulation started'); });
render();
