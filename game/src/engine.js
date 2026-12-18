// Seasonfall Duel — rules engine: turns, lanes, Harmony, the clash, rival AI.
// No DOM here; main.js renders whatever this state says and animates the log.

import { SUITS, PATRONS, RIVALS, makeRng, shuffledDeck } from './cards.js';

export const MAX_SAP = 6;
export const HAND_LIMIT = 7;

function makeDuelist(name, life, deck) {
  return {
    name, life, maxLife: life, deck, hand: [], sap: 0, maxSap: 0,
    suitsThisTurn: [], buffThisClash: 0, fatigue: 0,
  };
}

export function newDuel({ seed = 1, patronIndex = 0, rivalIndex = 0 } = {}) {
  const rng = makeRng(seed * 7919 + rivalIndex * 104729 + 13);
  const patron = PATRONS[patronIndex];
  const rival = RIVALS[rivalIndex];
  const state = {
    rng, patron, rival, rivalIndex, turn: 1, phase: 'player', winner: null,
    player: makeDuelist('You', patron.life, shuffledDeck(rng, null)),
    foe: makeDuelist(rival.name, rival.life, shuffledDeck(rng, rival.suit)),
    lanes: [0, 1, 2].map(() => ({ player: null, foe: null })),
    log: [], stats: { played: 0, harmonies: 0, damageDealt: 0, clashesWon: 0 },
    intent: '',
  };
  drawCards(state, state.player, 5);
  drawCards(state, state.foe, 4);
  startTurn(state, state.player, true);
  state.intent = rivalIntent(state);
  log(state, `${rival.name} shuffles a ${SUITS[rival.suit].name}-leaning deck. Your move.`);
  return state;
}

export function log(state, text) {
  state.log.push(text);
  if (state.log.length > 30) state.log.shift();
}

export function drawCards(state, who, count) {
  for (let i = 0; i < count; i++) {
    if (who.deck.length === 0) {
      who.fatigue += 1;
      who.life -= who.fatigue;
      log(state, `${who.name} reaches for a card that is not there — ${who.fatigue} fatigue.`);
      continue;
    }
    if (who.hand.length < HAND_LIMIT) who.hand.push(who.deck.pop());
  }
}

function startTurn(state, who, first = false) {
  who.maxSap = Math.min(MAX_SAP, state.turn);
  who.sap = who.maxSap;
  who.suitsThisTurn = [];
  who.buffThisClash = 0;
  if (!first) drawCards(state, who, 1);
  if (who === state.player && state.patron.id === 'moon' && state.turn % 2 === 0 && !first) {
    drawCards(state, who, 1);
    log(state, '🌙 The Moon Patron slips you an extra card.');
  }
}

// Harmony: the second card of a suit in one turn sings. Gilt harmonises with all.
export function harmonyFor(who, card) {
  if (who.suitsThisTurn.length === 0) return false;
  return card.suit === 'gilt' || who.suitsThisTurn.includes(card.suit) || who.suitsThisTurn.includes('gilt');
}

export function canPlay(state, who, card, laneIndex) {
  if (state.winner || card.cost > who.sap) return false;
  if (card.kind === 'champion') {
    const side = who === state.player ? 'player' : 'foe';
    return laneIndex >= 0 && laneIndex < 3 && !state.lanes[laneIndex][side];
  }
  return true;
}

// Plays a card from hand. Returns a short event list for animation and sound.
export function playCard(state, who, handIndex, laneIndex = -1) {
  const card = who.hand[handIndex];
  const events = [];
  if (!card || !canPlay(state, who, card, laneIndex)) return events;
  const harmony = harmonyFor(who, card);
  who.hand.splice(handIndex, 1);
  who.sap -= card.cost;
  who.suitsThisTurn.push(card.suit);
  if (who === state.player) state.stats.played += 1;
  if (harmony && who === state.player) state.stats.harmonies += 1;

  if (card.kind === 'champion') {
    const champion = { ...card, hp: card.guard, bonusPower: 0, justPlayed: true };
    if (who === state.player && state.patron.suitBonus === card.suit) {
      if (card.suit === 'ember') champion.bonusPower += 1;
      if (card.suit === 'thorn') champion.hp += 2;
    }
    if (harmony) { champion.bonusPower += 1; champion.hp += 1; }
    const side = who === state.player ? 'player' : 'foe';
    state.lanes[laneIndex][side] = champion;
    log(state, `${who.name} plays ${card.art} ${card.name} (ATK ${championPower(state, who, champion)} / HP ${champion.hp})${harmony ? ' — Harmony! +1/+1' : ''}.`);
    events.push({ type: 'play', lane: laneIndex, harmony });
  } else {
    resolveTrick(state, who, card, events);
    if (harmony) {
      drawCards(state, who, 1);
      log(state, `✨ Harmony — ${who.name} draws a card.`);
    }
    events.push({ type: 'trick', card, harmony });
  }
  checkWinner(state);
  return events;
}

function resolveTrick(state, who, card, events) {
  const foe = who === state.player ? state.foe : state.player;
  const amount = card.amount || 0;
  if (card.effect === 'burn') {
    const emptyLane = state.lanes.some((lane) => !lane[who === state.player ? 'foe' : 'player']);
    const damage = emptyLane ? amount + 1 : amount;
    foe.life -= damage;
    if (who === state.player) state.stats.damageDealt += damage;
    log(state, `${who.name} casts ${card.art} ${card.name} — ${damage} damage to ${foe.name}.`);
    events.push({ type: 'damage', target: foe === state.player ? 'player' : 'foe', amount: damage });
  } else if (card.effect === 'sap') {
    who.sap += amount;
    log(state, `${who.name} casts ${card.art} ${card.name} and gains ${amount} sap.`);
  } else if (card.effect === 'heal') {
    who.life = Math.min(who.maxLife, who.life + amount);
    log(state, `${who.name} casts ${card.art} ${card.name} and restores ${amount} life.`);
    events.push({ type: 'heal', target: who === state.player ? 'player' : 'foe', amount });
  } else if (card.effect === 'draw') {
    drawCards(state, who, amount);
    log(state, `${who.name} casts ${card.art} ${card.name} and draws ${amount}.`);
  } else if (card.effect === 'drawSap') {
    drawCards(state, who, 1);
    who.sap += 1;
    log(state, `${who.name} casts ${card.art} ${card.name}: a card and a sap.`);
  } else if (card.effect === 'harvest') {
    drawCards(state, who, amount);
    who.life = Math.min(who.maxLife, who.life + amount);
    log(state, `${who.name} casts ${card.art} ${card.name}: draws ${amount}, restores ${amount}.`);
  } else if (card.effect === 'buff') {
    who.buffThisClash += amount;
    log(state, `${who.name} casts ${card.art} ${card.name} — champions strike +${amount} in the clash.`);
  } else if (card.effect === 'bounce') {
    const side = foe === state.player ? 'player' : 'foe';
    let bestLane = -1; let bestPower = -1;
    state.lanes.forEach((lane, i) => {
      if (lane[side] && lane[side].power > bestPower) { bestPower = lane[side].power; bestLane = i; }
    });
    if (bestLane >= 0) {
      const bounced = state.lanes[bestLane][side];
      state.lanes[bestLane][side] = null;
      if (foe.hand.length < HAND_LIMIT) foe.hand.push(bounced);
      log(state, `${who.name} casts ${card.art} ${card.name} — ${bounced.name} washes back to hand.`);
      events.push({ type: 'bounce', lane: bestLane });
    } else {
      log(state, `${who.name} casts ${card.art} ${card.name}, but no champion stands against it.`);
    }
  }
}

export function championPower(state, who, champion) {
  return champion.power + (champion.bonusPower || 0) + who.buffThisClash;
}

// Suit advantage: a champion striking a suit it beats hits for +2.
export function strikeDamage(state, attackerWho, attacker, defender) {
  let damage = championPower(state, attackerWho, attacker);
  if (defender && SUITS[attacker.suit].beats === defender.suit) damage += 2;
  return damage;
}

// The clash: every lane fights at once. A champion with no opposite number
// strikes the duelist behind the lane for its full power.
export function resolveClash(state) {
  const events = [];
  state.lanes.forEach((lane, i) => {
    const mine = lane.player; const theirs = lane.foe;
    if (!mine && !theirs) return;
    if (mine && theirs) {
      const toTheirs = strikeDamage(state, state.player, mine, theirs);
      const toMine = strikeDamage(state, state.foe, theirs, mine);
      theirs.hp -= toTheirs; mine.hp -= toMine;
      state.stats.damageDealt += toTheirs;
      const edge = SUITS[mine.suit].beats === theirs.suit ? ' (suit advantage +2)' : '';
      log(state, `✦ Lane ${i + 1} clash: ${mine.name} hits ${toTheirs}${edge}, ${theirs.name} answers ${toMine}.`);
      events.push({ type: 'clash', lane: i, toTheirs, toMine });
      if (theirs.hp <= 0 && mine.hp > 0) state.stats.clashesWon += 1;
    } else if (mine) {
      const damage = championPower(state, state.player, mine);
      state.foe.life -= damage;
      state.stats.damageDealt += damage;
      log(state, `✦ ${mine.name} storms through lane ${i + 1} for ${damage}.`);
      events.push({ type: 'damage', target: 'foe', amount: damage, lane: i });
    } else if (theirs) {
      const damage = championPower(state, state.foe, theirs);
      state.player.life -= damage;
      log(state, `✦ ${theirs.name} storms through lane ${i + 1} for ${damage}.`);
      events.push({ type: 'damage', target: 'player', amount: damage, lane: i });
    }
  });
  for (const lane of state.lanes) {
    for (const side of ['player', 'foe']) {
      const champion = lane[side];
      if (champion && champion.hp <= 0) {
        log(state, `💀 ${champion.name} falls.`);
        lane[side] = null;
        events.push({ type: 'fall', side });
      } else if (champion) {
        champion.justPlayed = false;
      }
    }
  }
  checkWinner(state);
  return events;
}

export function checkWinner(state) {
  if (state.winner) return state.winner;
  if (state.foe.life <= 0 && state.player.life > 0) state.winner = 'player';
  else if (state.player.life <= 0 && state.foe.life > 0) state.winner = 'foe';
  else if (state.player.life <= 0 && state.foe.life <= 0) {
    state.winner = state.player.life >= state.foe.life ? 'player' : 'foe';
  }
  if (state.winner) state.phase = 'over';
  return state.winner;
}

// What the rival is telegraphing, so its choices can be read and countered.
export function rivalIntent(state) {
  const emptyAgainst = state.lanes.findIndex((lane) => lane.foe && !lane.player);
  const threatened = state.lanes.findIndex((lane) => lane.player && !lane.foe);
  const names = ['the Grove', 'the Ford', 'the Cinder'];
  if (state.foe.life <= 7) return `${state.rival.face} ${state.rival.name} is cornered — expect healing or a desperate burn.`;
  if (emptyAgainst >= 0) return `${state.rival.face} ${state.rival.name} will press ${names[emptyAgainst]} while it stands open.`;
  if (threatened >= 0) return `${state.rival.face} ${state.rival.name} eyes ${names[threatened]} — your champion there is unopposed.`;
  if (state.turn >= 4) return `${state.rival.face} ${state.rival.name} is saving sap for something large.`;
  return `${state.rival.face} ${state.rival.name} weighs the lanes, favouring ${SUITS[state.rival.suit].name} cards.`;
}

// Rival AI: score every legal play, take the best the skill level can see.
// Weak rivals often take a merely-decent play; the Regent rarely misses.
export function rivalTakeTurn(state) {
  const events = [];
  const foe = state.foe;
  startTurn(state, foe);
  let guard = 0;
  while (!state.winner && guard++ < 8) {
    const options = [];
    foe.hand.forEach((card, handIndex) => {
      if (card.cost > foe.sap) return;
      if (card.kind === 'champion') {
        state.lanes.forEach((lane, laneIndex) => {
          if (!lane.foe) options.push({ handIndex, laneIndex, score: scoreChampionPlay(state, card, laneIndex) });
        });
      } else {
        options.push({ handIndex, laneIndex: -1, score: scoreTrickPlay(state, card) });
      }
    });
    if (options.length === 0) break;
    options.sort((a, b) => b.score - a.score);
    const skill = state.rival.skill;
    const pickFrom = state.rng() < skill ? 1 : Math.min(3, options.length);
    const chosen = options[Math.floor(state.rng() * pickFrom)];
    if (chosen.score < 0.4 && foe.sap <= 2) break; // hold weak cards for a better turn
    events.push(...playCard(state, foe, chosen.handIndex, chosen.laneIndex));
  }
  return events;
}

function scoreChampionPlay(state, card, laneIndex) {
  const lane = state.lanes[laneIndex];
  let score = card.power * 1.1 + card.guard * 0.55 - card.cost * 0.7;
  if (harmonyFor(state.foe, card)) score += 1.6;
  if (lane.player) {
    score += 1.2; // contesting a lane stops free damage
    if (SUITS[card.suit].beats === lane.player.suit) score += 1.8;
    if (card.power + 2 >= lane.player.hp && SUITS[card.suit].beats === lane.player.suit) score += 2.2;
    if (lane.player.power >= card.guard && card.cost >= 4) score -= 1.5;
  } else {
    score += card.power * 0.5; // an open lane is next clash's damage
  }
  return score;
}

function scoreTrickPlay(state, card) {
  const foe = state.foe;
  if (card.effect === 'burn') return state.player.life <= 4 ? 9 : 2.6;
  if (card.effect === 'heal') return foe.life <= foe.maxLife - 5 ? 4.2 : 0.2;
  if (card.effect === 'bounce') {
    const strongest = Math.max(0, ...state.lanes.map((lane) => (lane.player ? lane.player.power : 0)));
    return strongest >= 4 ? 5 : 0.6;
  }
  if (card.effect === 'buff') {
    const standing = state.lanes.filter((lane) => lane.foe).length;
    return standing >= 2 ? 4.5 : 0.8;
  }
  if (card.effect === 'sap') return foe.hand.some((c) => c.cost > foe.sap) ? 3 : 0.5;
  return 2.4; // draw tricks are almost always worth it
}

// One full round after the player ends their turn: rival plays, then lanes clash.
export function endPlayerTurn(state) {
  const events = [];
  if (state.winner) return events;
  state.phase = 'foe';
  events.push(...rivalTakeTurn(state));
  if (!state.winner) events.push(...resolveClash(state));
  if (!state.winner) {
    state.turn += 1;
    state.phase = 'player';
    startTurn(state, state.player);
    state.intent = rivalIntent(state);
    log(state, `— Turn ${state.turn}: sap rises to ${state.player.maxSap}. —`);
  }
  return events;
}
