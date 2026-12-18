// Seasonfall Duel — rendering: cards, lanes, duelist bars, screens.
// Pure view code: it reads engine state and paints it; clicks are wired in main.js.

import { SUITS, LANES, PATRONS, RIVALS } from './cards.js';
import { harmonyFor, championPower } from './engine.js';

export function el(id) { return document.getElementById(id); }

export function cardElement(card, { champion = null, state = null, who = null } = {}) {
  const node = document.createElement('div');
  node.className = `card suit-${card.suit}${card.kind === 'trick' ? ' trick' : ''}`;
  const suit = SUITS[card.suit];
  const power = champion && state ? championPower(state, who, champion) : card.power;
  const guard = champion ? champion.hp : card.guard;
  const hurt = champion && champion.hp < champion.guard;
  const stats = card.kind === 'champion'
    ? `<span class="stat-badge power" title="Power: damage in the clash">ATK ${power}</span>
       <span class="stat-badge guard${hurt ? ' hurt' : ''}" title="Guard: health">HP ${guard}</span>`
    : `<span class="card-kind">✦ ${suit.name} trick ✦</span>`;
  node.innerHTML = `
    <div class="card-top">
      <span class="cost-gem" title="Sap cost"><span>${card.cost}</span></span>
      <span class="suit-mark" title="${suit.name}">${suit.mark}</span>
    </div>
    <div class="card-art">${card.art}</div>
    <div class="card-name">${card.name}</div>
    <div class="card-text">${card.text}</div>
    <div class="card-stats">${stats}</div>`;
  node.title = `${card.name} — ${suit.name}, cost ${card.cost}. ${card.text}`;
  return node;
}

export function renderTitleFan(container, cards) {
  container.innerHTML = '';
  for (const card of cards) container.appendChild(cardElement(card));
}

export function renderPatrons(container, chosenIndex, onChoose) {
  container.innerHTML = '';
  PATRONS.forEach((patron, i) => {
    const button = document.createElement('button');
    button.className = `patron${i === chosenIndex ? ' chosen' : ''}`;
    button.innerHTML = `<b>${patron.name}</b><span>${patron.text}</span>`;
    button.addEventListener('click', () => onChoose(i));
    container.appendChild(button);
  });
}

function sapGems(who) {
  let gems = '';
  for (let i = 0; i < 6; i++) gems += `<span class="sap-gem${i < who.sap ? ' full' : ''}"></span>`;
  return `<span class="sap" title="Sap: spend it to play cards">SAP ${gems} ${who.sap}/${who.maxSap}</span>`;
}

export function renderDuelistBar(container, state, side) {
  const who = side === 'player' ? state.player : state.foe;
  const face = side === 'player' ? '🧙' : state.rival.face;
  const sub = side === 'player'
    ? `${state.patron.name} · crown ${state.rivalIndex} of ${RIVALS.length}`
    : state.rival.title;
  const backs = side === 'foe'
    ? `<span class="rival-hand" title="Rival hand">${'<span class="card-back"></span>'.repeat(who.hand.length)}</span>`
    : '';
  const pct = Math.max(0, Math.min(100, (who.life / who.maxLife) * 100));
  container.innerHTML = `
    <span class="portrait">${face}</span>
    <span><span class="duelist-name">${who.name}</span><br><span class="duelist-sub">${sub}</span></span>
    ${backs}
    <span class="deck-pile" title="Cards left in deck">DECK<b>${who.deck.length}</b></span>
    ${sapGems(who)}
    <span class="life-wrap">
      <span class="life-bar"><span class="life-fill" style="display:block;width:${pct}%"></span></span>
      <span class="life-heart">♥</span><span class="life-num">${Math.max(0, who.life)}</span>
    </span>`;
}

export function renderLanes(container, state, selectedCard, onLane) {
  container.innerHTML = '';
  state.lanes.forEach((lane, i) => {
    const laneNode = document.createElement('div');
    const playable = selectedCard && selectedCard.kind === 'champion' && !lane.player
      && selectedCard.cost <= state.player.sap && !state.winner;
    laneNode.className = `lane${playable ? ' playable' : ''}`;
    laneNode.innerHTML = `
      <div class="lane-head"><span class="lane-name">${LANES[i].name}</span>
      <span class="lane-key">${LANES[i].hint} · key ${LANES[i].key}</span></div>`;
    const slots = document.createElement('div');
    slots.className = 'lane-slots';
    slots.appendChild(slotElement(state, lane.foe, state.foe, 'rival champion'));
    const vs = document.createElement('div');
    vs.className = 'lane-vs';
    vs.textContent = lane.player && lane.foe ? '✦ CLASH ✦' : '· vs ·';
    slots.appendChild(vs);
    slots.appendChild(slotElement(state, lane.player, state.player, playable ? 'play here!' : 'your champion'));
    laneNode.appendChild(slots);
    if (playable) laneNode.addEventListener('click', () => onLane(i));
    container.appendChild(laneNode);
  });
}

function slotElement(state, champion, who, emptyText) {
  const slot = document.createElement('div');
  slot.className = 'slot';
  if (champion) {
    const card = cardElement(champion, { champion, state, who });
    if (champion.justPlayed) card.classList.add('dealt');
    slot.appendChild(card);
    slot.style.border = 'none';
    slot.style.background = 'none';
  } else {
    slot.textContent = emptyText;
  }
  return slot;
}

export function renderHand(container, state, selectedIndex, onPick) {
  container.innerHTML = '';
  state.player.hand.forEach((card, i) => {
    const node = cardElement(card);
    if (i === selectedIndex) node.classList.add('selected');
    if (card.cost > state.player.sap) node.classList.add('unaffordable');
    if (harmonyFor(state.player, card) && card.cost <= state.player.sap) {
      const tag = document.createElement('span');
      tag.className = 'harmony-tag';
      tag.textContent = '✨ HARMONY';
      node.appendChild(tag);
    }
    node.dataset.key = String(i + 1);
    node.addEventListener('click', () => onPick(i));
    container.appendChild(node);
  });
  if (state.player.hand.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'howto';
    empty.textContent = 'Your hand is empty — end the turn and draw.';
    container.appendChild(empty);
  }
}

export function renderLog(container, state) {
  const recent = state.log.slice(-3);
  container.innerHTML = recent
    .map((line, i) => `<li class="${i < recent.length - 1 ? 'old' : ''}">${line}</li>`)
    .join('');
}

export function popDamage(anchor, text, color = '#ff5d73') {
  if (!anchor) return;
  const rect = anchor.getBoundingClientRect();
  const pop = document.createElement('div');
  pop.className = 'damage-pop';
  pop.textContent = text;
  pop.style.color = color;
  pop.style.left = `${rect.left + rect.width / 2 - 24}px`;
  pop.style.top = `${rect.top + 6}px`;
  document.body.appendChild(pop);
  setTimeout(() => pop.remove(), 1100);
}
