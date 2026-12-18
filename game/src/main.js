// Seasonfall Duel — entry point: screens, input, animation, screenshot poses.
// Mouse and keyboard both play the whole game; ?shot= poses a fixed scene so
// the maker's screenshots are real renders of this exact code.

import { CARD_POOL, RIVALS, cardById } from './cards.js';
import { newDuel, playCard, endPlayerTurn, canPlay, log } from './engine.js';
import {
  el, renderTitleFan, renderPatrons, renderDuelistBar, renderLanes,
  renderHand, renderLog, popDamage,
} from './render.js';
import { sfx, toggleMute } from './audio.js';

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') || 7);

let patronIndex = 0;
let rivalIndex = 0;
let crowns = 0;
let state = null;
let selected = -1;
let busy = false;

const FAN_CARDS = ['pyre-drake', 'elder-oak', 'sun-colossus', 'leviathan', 'ember-knight']
  .map(cardById);

function show(screenId) {
  for (const id of ['screen-title', 'screen-duel', 'screen-end']) {
    el(id).classList.toggle('hidden', id !== screenId);
  }
}

function renderTitle() {
  renderTitleFan(el('title-fan'), FAN_CARDS);
  renderPatrons(el('patron-row'), patronIndex, (i) => { patronIndex = i; sfx.pick(); renderTitle(); });
  el('ladder-note').textContent =
    `THE LADDER: ${RIVALS.map((r) => `${r.face} ${r.name}`).join('  →  ')}  ·  crowns won: ${crowns}`;
  show('screen-title');
}

function renderDuel() {
  if (!state) return;
  renderDuelistBar(el('rival-bar'), state, 'foe');
  renderDuelistBar(el('player-bar'), state, 'player');
  el('intent-banner').textContent = state.winner ? '' : state.intent;
  const selectedCard = selected >= 0 ? state.player.hand[selected] : null;
  renderLanes(el('lanes'), state, selectedCard, playSelectedToLane);
  renderHand(el('hand'), state, selected, pickCard);
  renderLog(el('battle-log'), state);
  el('turn-orb').innerHTML = `TURN<b>${state.turn}</b>${state.phase === 'player' ? 'your move' : 'rival moves'}`;
  el('btn-end').disabled = busy || state.phase !== 'player' || Boolean(state.winner);
}

function startDuel() {
  state = newDuel({ seed: seed + crowns * 31, patronIndex, rivalIndex });
  selected = -1;
  busy = false;
  show('screen-duel');
  renderDuel();
  sfx.turn();
}

function pickCard(index) {
  if (busy || !state || state.winner) return;
  const card = state.player.hand[index];
  if (!card) return;
  if (card.kind === 'trick') {
    if (canPlay(state, state.player, card, -1)) {
      selected = -1;
      animateEvents(playCard(state, state.player, index, -1));
      renderDuel();
      maybeEnd();
    } else {
      log(state, `Not enough sap for ${card.name} (cost ${card.cost}).`);
      renderDuel();
    }
    return;
  }
  selected = selected === index ? -1 : index;
  sfx.pick();
  renderDuel();
}

function playSelectedToLane(laneIndex) {
  if (busy || selected < 0 || !state) return;
  const events = playCard(state, state.player, selected, laneIndex);
  selected = -1;
  animateEvents(events);
  renderDuel();
  maybeEnd();
}

function animateEvents(events) {
  for (const event of events) {
    if (event.type === 'play') sfx.play();
    if (event.harmony) sfx.harmony();
    if (event.type === 'trick') sfx.trick();
    if (event.type === 'clash') sfx.clash();
    if (event.type === 'fall') sfx.fall();
    if (event.type === 'heal') sfx.heal();
    if (event.type === 'damage') {
      sfx.hurt();
      const bar = event.target === 'foe' ? el('rival-bar') : el('player-bar');
      bar.classList.remove('hurt-flash');
      void bar.offsetWidth;
      bar.classList.add('hurt-flash');
      popDamage(bar, `-${event.amount} ♥`);
    }
  }
}

function endTurn() {
  if (busy || !state || state.phase !== 'player' || state.winner) return;
  busy = true;
  selected = -1;
  renderDuel();
  // Let the rival's plays and the clash land as one readable beat.
  setTimeout(() => {
    const events = endPlayerTurn(state);
    busy = false;
    animateEvents(events);
    document.querySelectorAll('.lane .card').forEach((node) => node.classList.add('clashing'));
    renderDuel();
    if (!state.winner) sfx.turn();
    maybeEnd();
  }, 420);
}

function maybeEnd() {
  if (!state || !state.winner) return;
  const won = state.winner === 'player';
  if (won) { crowns = Math.max(crowns, rivalIndex + 1); sfx.win(); } else { sfx.lose(); }
  setTimeout(() => renderEnd(won), 900);
}

function renderEnd(won) {
  renderTitleFan(el('end-fan'), FAN_CARDS);
  el('end-eyebrow').textContent = won ? 'THE SEASONS BOW TO YOU' : 'THE SEASONS TURN WITHOUT YOU';
  el('end-title').textContent = won
    ? (rivalIndex >= RIVALS.length - 1 ? 'REGENT FALLEN' : 'VICTORY')
    : 'DEFEAT';
  el('end-text').textContent = won
    ? `You outplayed ${state.rival.name} in ${state.turn} turns, finishing at ${Math.max(0, state.player.life)} life. `
      + (rivalIndex < RIVALS.length - 1
        ? `Next on the ladder: ${RIVALS[rivalIndex + 1].face} ${RIVALS[rivalIndex + 1].name}.`
        : 'Every crown of the ladder is yours. Duel again for a cleaner win.')
    : `${state.rival.name} holds the table at ${Math.max(0, state.foe.life)} life. `
      + 'Counter the suit you see coming, keep a lane contested, and chain Harmony before the clash.';
  el('end-stats').innerHTML = `
    <span class="stat-chip">turns<b>${state.turn}</b></span>
    <span class="stat-chip">cards played<b>${state.stats.played}</b></span>
    <span class="stat-chip">harmonies<b>${state.stats.harmonies}</b></span>
    <span class="stat-chip">damage dealt<b>${state.stats.damageDealt}</b></span>
    <span class="stat-chip">crowns<b>${crowns} / ${RIVALS.length}</b></span>`;
  el('btn-again').innerHTML = won && rivalIndex < RIVALS.length - 1
    ? 'Face the next rival <kbd>Enter</kbd>' : 'Duel again <kbd>Enter</kbd>';
  show('screen-end');
}

function again() {
  if (state && state.winner === 'player' && rivalIndex < RIVALS.length - 1) rivalIndex += 1;
  startDuel();
}

// ---- screenshot poses: fixed, honest scenes built through the real engine ----
function poseDuel() {
  patronIndex = 0; rivalIndex = 1;
  state = newDuel({ seed, patronIndex, rivalIndex });
  // A readable mid-duel: both sides hold lanes, hands full, life totals dented.
  const give = (who, ids) => { who.hand = ids.map(cardById); };
  const place = (side, lane, id, hp) => {
    const card = cardById(id);
    state.lanes[lane][side] = { ...card, hp: hp ?? card.guard, bonusPower: 0, justPlayed: false };
  };
  place('foe', 0, 'thorn-warden', 4);
  place('player', 0, 'ember-knight', 3);
  place('foe', 1, 'tide-herald', 4);
  place('player', 2, 'gilded-stag', 4);
  give(state.player, ['pyre-drake', 'seed-rain', 'river-otter', 'wildfire', 'briar-sprite']);
  give(state.foe, ['leviathan', 'deep-roots', 'ash-hound', 'moon-tide']);
  state.turn = 5;
  state.player.deck.length = 17; state.foe.deck.length = 16;
  state.player.life = 17; state.foe.life = 14;
  state.player.sap = 5; state.player.maxSap = 5;
  state.foe.sap = 2; state.foe.maxSap = 5;
  state.player.suitsThisTurn = ['ember'];
  state.intent = '🦀 Captain Brine eyes the Cinder — your Gilded Stag there is unopposed.';
  state.log = [
    '✦ Lane 1 clash: Ember Knight hits 6 (suit advantage +2), Thorn Warden answers 3.',
    'You play 🦄 Gilded Stag (ATK 3 / HP 4) — Harmony! +1/+1.',
    'Your move: Pyre Drake has Harmony ready in the Ford.',
  ];
  selected = 0;
  show('screen-duel');
  renderDuel();
}

function poseEnd(won) {
  patronIndex = 0; rivalIndex = won ? 2 : 1; crowns = won ? 3 : 1;
  state = newDuel({ seed, patronIndex, rivalIndex });
  state.turn = won ? 9 : 8;
  state.player.life = won ? 11 : 0;
  state.foe.life = won ? 0 : 9;
  state.winner = won ? 'player' : 'foe';
  state.stats = { played: 16, harmonies: 5, damageDealt: 31, clashesWon: 6 };
  renderEnd(won);
}

// ---- ambient fireflies over the table ----
function startFireflies() {
  const canvas = el('fireflies');
  const ctx = canvas.getContext('2d');
  const resize = () => { canvas.width = innerWidth; canvas.height = innerHeight; };
  resize();
  addEventListener('resize', resize);
  const motes = Array.from({ length: 46 }, (_, i) => ({
    x: (i * 173) % 1280, y: (i * 97) % 800, r: 1 + (i % 3), phase: i * 0.7,
  }));
  const tick = (now) => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (const mote of motes) {
      const x = (mote.x + Math.sin(now / 2400 + mote.phase) * 26) * (canvas.width / 1280);
      const y = (mote.y + Math.cos(now / 3100 + mote.phase) * 18) * (canvas.height / 800);
      const glow = 0.35 + 0.3 * Math.sin(now / 700 + mote.phase);
      ctx.beginPath();
      ctx.arc(x, y, mote.r + 1.4, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 214, 120, ${glow})`;
      ctx.fill();
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

// ---- wiring ----
el('btn-start').addEventListener('click', startDuel);
el('btn-end').addEventListener('click', endTurn);
el('btn-again').addEventListener('click', again);
el('btn-title').addEventListener('click', renderTitle);
addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (key === 'm') { log(state || { log: [] }, toggleMute() ? 'Sound off.' : 'Sound on.'); return; }
  if (!el('screen-title').classList.contains('hidden')) {
    if (key === 'enter') startDuel();
    if (['1', '2', '3'].includes(key)) { patronIndex = Number(key) - 1; renderTitle(); }
    return;
  }
  if (!el('screen-end').classList.contains('hidden')) {
    if (key === 'enter') again();
    return;
  }
  if (!state || busy) return;
  if (/^[1-7]$/.test(key)) pickCard(Number(key) - 1);
  else if (key === 'q') playSelectedToLane(0);
  else if (key === 'w') playSelectedToLane(1);
  else if (key === 'e') playSelectedToLane(2);
  else if (key === ' ') { event.preventDefault(); endTurn(); }
  else if (key === 'escape') { selected = -1; renderDuel(); }
});

startFireflies();
if (shot === 'duel') poseDuel();
else if (shot === 'win') poseEnd(true);
else if (shot === 'loss') poseEnd(false);
else renderTitle();

// Exposed for the maker's own play-tests in a browser console.
window.seasonfall = { get state() { return state; }, pool: CARD_POOL };
