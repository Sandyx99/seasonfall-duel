// Seasonfall Duel — the card pool: four suits, champions, tricks, patrons, rivals.
// Every name, creature and rule here is original to this game.

export const SUITS = {
  ember: { name: 'Ember', mark: '🔥', color: '#ff7a3c', beats: 'thorn' },
  thorn: { name: 'Thorn', mark: '🌿', color: '#58c96b', beats: 'tide' },
  tide:  { name: 'Tide',  mark: '💧', color: '#39b6e8', beats: 'ember' },
  gilt:  { name: 'Gilt',  mark: '☀️', color: '#f2c14e', beats: null },
};

// kind: 'champion' fights in a lane (power strikes, guard is its health).
// kind: 'trick' resolves at once. effect names are read by the engine.
export const CARD_POOL = [
  // Ember champions — fast, hot, fragile.
  { id: 'cinder-imp',    name: 'Cinder Imp',    suit: 'ember', kind: 'champion', cost: 1, power: 2, guard: 1, art: '👺', text: 'First spark of the season.' },
  { id: 'ash-hound',     name: 'Ash Hound',     suit: 'ember', kind: 'champion', cost: 2, power: 3, guard: 2, art: '🐺', text: 'It fetches only trouble.' },
  { id: 'ember-knight',  name: 'Ember Knight',  suit: 'ember', kind: 'champion', cost: 3, power: 4, guard: 3, art: '♞',  text: 'Her lance never cools.' },
  { id: 'pyre-drake',    name: 'Pyre Drake',    suit: 'ember', kind: 'champion', cost: 5, power: 6, guard: 4, art: '🐲', text: 'The lane it lands in smoulders.' },
  { id: 'wildfire',      name: 'Wildfire',      suit: 'ember', kind: 'trick',    cost: 2, art: '🌋', effect: 'burn',    amount: 2, text: 'Deal 2 to the rival. If a lane is empty, deal 3.' },
  { id: 'second-dawn',   name: 'Second Dawn',   suit: 'ember', kind: 'trick',    cost: 1, art: '🌅', effect: 'sap',     amount: 2, text: 'Gain 2 sap this turn.' },
  // Thorn champions — patient walls that outlast.
  { id: 'briar-sprite',  name: 'Briar Sprite',  suit: 'thorn', kind: 'champion', cost: 1, power: 1, guard: 3, art: '🧚', text: 'Small, and entirely thorns.' },
  { id: 'moss-tortoise', name: 'Moss Tortoise', suit: 'thorn', kind: 'champion', cost: 2, power: 2, guard: 5, art: '🐢', text: 'A hill that decided to walk.' },
  { id: 'thorn-warden',  name: 'Thorn Warden',  suit: 'thorn', kind: 'champion', cost: 3, power: 3, guard: 5, art: '🦌', text: 'The grove keeps its own gate.' },
  { id: 'elder-oak',     name: 'Elder Oak',     suit: 'thorn', kind: 'champion', cost: 5, power: 4, guard: 8, art: '🌳', text: 'Older than the duel itself.' },
  { id: 'deep-roots',    name: 'Deep Roots',    suit: 'thorn', kind: 'trick',    cost: 2, art: '🍄', effect: 'heal',    amount: 4, text: 'Restore 4 life.' },
  { id: 'seed-rain',     name: 'Seed Rain',     suit: 'thorn', kind: 'trick',    cost: 1, art: '🌱', effect: 'draw',    amount: 2, text: 'Draw 2 cards.' },
  // Tide champions — balanced, and they slip sideways.
  { id: 'puddle-fox',    name: 'Puddle Fox',    suit: 'tide',  kind: 'champion', cost: 1, power: 2, guard: 2, art: '🦊', text: 'Gone before the ripple settles.' },
  { id: 'river-otter',   name: 'River Otter',   suit: 'tide',  kind: 'champion', cost: 2, power: 3, guard: 3, art: '🦦', text: 'It juggles your plans, then drops them.' },
  { id: 'tide-herald',   name: 'Tide Herald',   suit: 'tide',  kind: 'champion', cost: 3, power: 4, guard: 4, art: '🐙', text: 'Eight arms, all of them signalling.' },
  { id: 'leviathan',     name: 'Leviathan',     suit: 'tide',  kind: 'champion', cost: 6, power: 7, guard: 6, art: '🐋', text: 'The ford was never deep enough.' },
  { id: 'undertow',      name: 'Undertow',      suit: 'tide',  kind: 'trick',    cost: 2, art: '🌀', effect: 'bounce',  amount: 0, text: 'Return the strongest rival champion to its hand.' },
  { id: 'moon-tide',     name: 'Moon Tide',     suit: 'tide',  kind: 'trick',    cost: 2, art: '🌙', effect: 'drawSap', amount: 1, text: 'Draw 1 card and gain 1 sap.' },
  // Gilt champions — wild suit: they harmonise with everything.
  { id: 'coin-sprite',   name: 'Coin Sprite',   suit: 'gilt',  kind: 'champion', cost: 1, power: 1, guard: 2, art: '🪙', text: 'Luck, with wings.' },
  { id: 'gilded-stag',   name: 'Gilded Stag',   suit: 'gilt',  kind: 'champion', cost: 3, power: 3, guard: 4, art: '🦄', text: 'Every hunter swears it winked.' },
  { id: 'sun-colossus',  name: 'Sun Colossus',  suit: 'gilt',  kind: 'champion', cost: 6, power: 6, guard: 7, art: '🗿', text: 'Noon, standing up.' },
  { id: 'harvest',       name: 'Harvest',       suit: 'gilt',  kind: 'trick',    cost: 3, art: '🌾', effect: 'harvest', amount: 2, text: 'Draw 2 cards and restore 2 life.' },
  { id: 'golden-hour',   name: 'Golden Hour',   suit: 'gilt',  kind: 'trick',    cost: 2, art: '✨', effect: 'buff',    amount: 2, text: 'Your champions gain +2 power this clash.' },
];

export const PATRONS = [
  { id: 'hearth', name: '🔥 Hearth Patron', text: 'Start at 24 life. Your Ember champions strike for +1.', life: 24, suitBonus: 'ember' },
  { id: 'grove',  name: '🌿 Grove Patron',  text: 'Start at 24 life. Your Thorn champions gain +2 guard.', life: 24, suitBonus: 'thorn' },
  { id: 'moon',   name: '🌙 Moon Patron',   text: 'Start at 20 life, but draw an extra card every other turn.', life: 20, suitBonus: null },
];

export const RIVALS = [
  { name: 'Pippa the Sparrow', title: 'first rival · learns your lanes', face: '🐦', life: 16, skill: 0.3, suit: 'thorn' },
  { name: 'Captain Brine',     title: 'second rival · punishes empty lanes', face: '🦀', life: 19, skill: 0.55, suit: 'tide' },
  { name: 'The Gilt Regent',   title: 'final rival · counts every sap', face: '👑', life: 22, skill: 0.8, suit: 'gilt' },
];

export const LANES = [
  { name: 'THE GROVE', key: 'Q', hint: 'thorn country' },
  { name: 'THE FORD',  key: 'W', hint: 'where tides argue' },
  { name: 'THE CINDER', key: 'E', hint: 'ember ground' },
];

// Deterministic random source so a seed always deals the same duel.
export function makeRng(seed) {
  let state = (seed >>> 0) || 1;
  return function nextRandom() {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export function shuffledDeck(rng, favouredSuit) {
  const deck = [];
  for (const card of CARD_POOL) {
    deck.push(card);
    if (card.cost <= 2) deck.push(card); // cheap cards appear twice: early turns matter
    if (favouredSuit && card.suit === favouredSuit && card.kind === 'champion') deck.push(card);
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

export function cardById(id) {
  return CARD_POOL.find((card) => card.id === id);
}
