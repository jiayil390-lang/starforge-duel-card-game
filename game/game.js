// Starforge Duel — game state, turn flow, rival AI and rendering.
// Open hands: both duelists' cards are always face-up, so the duel is
// pure tactics. Chaining one element builds Resonance (+2 power a link).
'use strict';

/* ---------- seeded randomness (same seed = same duel) ---------- */
function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const params = new URLSearchParams(location.search);
const rng = mulberry32(Number(params.get('seed')) || 20261218);
function shuffle(deck) {
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}
function buildDeck() {
  const deck = [];
  for (const [id, copies] of Object.entries(DECK_RECIPE)) {
    for (let i = 0; i < copies; i++) deck.push(id);
  }
  return shuffle(deck);
}

/* ---------- state ---------- */
const DIFFICULTY = {
  novice: { label: 'Novice', rivalHp: 24 },
  adept:  { label: 'Adept',  rivalHp: 30 },
  master: { label: 'Master', rivalHp: 36 },
};
const HAND_LIMIT = 7;
const PLAYER_ENERGY = 4; // the Starforger's forge burns hotter
const RIVAL_ENERGY = 3;
let difficulty = 'adept';
let state = null;

function newDuelist(name, hp, energyPerTurn) {
  return { name, hp, maxHp: hp, shield: 0, energy: energyPerTurn, energyPerTurn,
           deck: buildDeck(), hand: [], discard: [] };
}
function startDuel() {
  const diff = DIFFICULTY[difficulty];
  state = {
    player: newDuelist('You', 34, PLAYER_ENERGY),
    rival: newDuelist('Warden', diff.rivalHp, RIVAL_ENERGY),
    turn: 'player', round: 1, score: 0, over: false, busy: false,
    chainElement: null, chainLength: 0, log: [],
    stats: { damageDealt: 0, cardsPlayed: 0, bestChain: 0, damageTaken: 0 },
  };
  drawCards(state.player, 5);
  drawCards(state.rival, 5);
  logEvent('The duel begins — both hands face-up. Your move, Starforger.');
  showScreen('table');
  render();
}
function drawCards(duelist, count) {
  for (let i = 0; i < count; i++) {
    if (duelist.hand.length >= HAND_LIMIT) return;
    if (duelist.deck.length === 0) {
      duelist.deck = shuffle(duelist.discard.splice(0));
      if (duelist.deck.length === 0) return;
    }
    duelist.hand.push(duelist.deck.pop());
  }
}
function logEvent(text) {
  state.log.unshift(text);
  state.log = state.log.slice(0, 4);
}

/* ---------- playing a card ---------- */
function resonanceBonus(card) {
  return state.chainElement === card.element ? state.chainLength * 2 : 0;
}
function applyDamage(target, amount) {
  const absorbed = Math.min(target.shield, amount);
  target.shield -= absorbed;
  const through = amount - absorbed;
  target.hp = Math.max(0, target.hp - through);
  return { absorbed, through };
}
function playCard(side, handIndex) {
  const me = state[side];
  const foe = side === 'player' ? state.rival : state.player;
  const card = cardById(me.hand[handIndex]);
  if (!card || card.cost > me.energy || state.over) return false;
  me.hand.splice(handIndex, 1);
  me.energy -= card.cost;
  me.discard.push(card.id);
  if (side === 'player') state.stats.cardsPlayed += 1;
  const bonus = resonanceBonus(card);
  if (state.chainElement === card.element) state.chainLength += 1;
  else { state.chainElement = card.element; state.chainLength = 1; }
  state.stats.bestChain = Math.max(state.stats.bestChain, state.chainLength);

  const parts = [];
  if (card.damage) {
    const total = card.damage + bonus;
    const { absorbed, through } = applyDamage(foe, total);
    parts.push(`${total} damage${absorbed ? ` (${absorbed} blocked)` : ''}`);
    if (side === 'player') {
      state.score += through * 10 + absorbed * 4;
      state.stats.damageDealt += through;
    } else state.stats.damageTaken += through;
    SoundFX.hit(total >= 9);
    floater(side === 'player' ? 'rival' : 'player', `-${through}`, '#ff6b6b');
    if (total >= 9) shakeArena();
  }
  if (card.shield) {
    me.shield += card.shield + bonus;
    parts.push(`+${card.shield + bonus} Shield`);
    SoundFX.shieldUp();
    floater(side, `🛡️ +${card.shield + bonus}`, '#9fd8ff');
  }
  if (card.heal) {
    const healed = Math.min(me.maxHp - me.hp, card.heal + bonus);
    me.hp += healed;
    parts.push(`healed ${healed} HP`);
    SoundFX.heal();
    floater(side, `+${healed} HP`, '#7be495');
  }
  if (card.draw) { drawCards(me, card.draw); parts.push(`drew ${card.draw}`); SoundFX.draw(); }
  if (card.energy) { me.energy += card.energy; parts.push(`+${card.energy} ⚡`); }
  SoundFX.playCard(card.element);

  const chainNote = state.chainLength > 1 ? ` · Resonance ×${state.chainLength}` : '';
  const who = side === 'player' ? 'You play' : 'Warden plays';
  const summary = `${who} ${ELEMENTS[card.element].icon} ${card.name} — ${parts.join(', ')}${chainNote}`;
  logEvent(summary);
  document.getElementById('last-played').textContent = summary;
  render();
  if (foe.hp <= 0) endDuel(side === 'player');
  return true;
}

/* ---------- turns ---------- */
function beginTurn(side) {
  const me = state[side];
  me.energy = me.energyPerTurn;
  state.chainElement = null;
  state.chainLength = 0;
  drawCards(me, Math.max(0, 5 - me.hand.length));
  state.turn = side;
  SoundFX.turn();
  render();
}
function endPlayerTurn() {
  if (!state || state.over || state.busy || state.turn !== 'player') return;
  state.busy = true;
  state.score += 5;
  logEvent('You end your turn. The Warden studies your open hand…');
  render();
  setTimeout(() => {
    beginTurn('rival');
    rivalTakeTurn();
  }, 650);
}
function rivalTakeTurn() {
  if (state.over) return;
  const move = chooseRivalCard();
  if (move === -1) {
    logEvent('The Warden has no play and ends their turn.');
    finishRivalTurn();
    return;
  }
  playCard('rival', move);
  if (state.over) return;
  setTimeout(rivalTakeTurn, 950);
}
function finishRivalTurn() {
  state.round += 1;
  state.busy = false;
  beginTurn('player');
  logEvent(`Round ${state.round} — your turn. Chain an element for Resonance!`);
  render();
}

/* ---------- rival AI: greedy value, difficulty tunes its eye ---------- */
function cardValue(card, me, foe) {
  const bonus = resonanceBonus(card);
  let value = 0;
  if (card.damage) {
    const total = card.damage + bonus;
    value += Math.min(total, foe.shield) * 0.7 + Math.max(0, total - foe.shield) * 1.6;
    if (total - foe.shield >= foe.hp) value += 100; // lethal
  }
  if (card.shield) value += (card.shield + bonus) * (me.hp < me.maxHp * 0.55 ? 1.1 : 0.75);
  if (card.heal) value += Math.min(me.maxHp - me.hp, card.heal + bonus) * 1.25;
  if (card.draw) value += card.draw * 2.2;
  if (card.energy) value += 2.4;
  if (state.chainElement === card.element) value += 1.2; // keep the chain alive
  return value - card.cost * 0.4;
}
function chooseRivalCard() {
  const me = state.rival;
  const affordable = me.hand
    .map((id, i) => ({ card: cardById(id), i }))
    .filter(({ card }) => card.cost <= me.energy);
  if (affordable.length === 0) return -1;
  const scored = affordable
    .map(({ card, i }) => ({ i, value: cardValue(card, me, state.player) }))
    .sort((a, b) => b.value - a.value);
  if (scored[0].value <= 0.4 && me.energy < me.energyPerTurn) return -1;
  if (difficulty === 'novice' && rng() < 0.45) {
    return affordable[Math.floor(rng() * affordable.length)].i;
  }
  if (difficulty === 'adept' && scored.length > 1 && rng() < 0.18) return scored[1].i;
  return scored[0].i;
}

/* ---------- end of duel ---------- */
function endDuel(playerWon) {
  state.over = true;
  state.busy = false;
  if (playerWon) {
    state.score += 500 + state.player.hp * 15;
    SoundFX.victory();
  } else SoundFX.defeat();
  render();
  setTimeout(() => showEndScreen(playerWon), 1100);
}
function showEndScreen(playerWon) {
  const screen = document.getElementById('end-screen');
  screen.classList.toggle('defeat', !playerWon);
  document.getElementById('end-emblem').textContent = playerWon ? '🏆' : '🌑';
  document.getElementById('end-title').textContent = playerWon ? 'VICTORY' : 'DEFEAT';
  document.getElementById('end-subtitle').textContent = playerWon
    ? 'The Hollow Star cracks, and dawn pours through. The forge is yours.'
    : 'The Warden dims your forge… but embers remember. Duel again?';
  const s = state.stats;
  document.getElementById('end-stats').innerHTML = [
    [state.score, 'FINAL SCORE'],
    [s.damageDealt, 'DAMAGE DEALT'],
    [`×${Math.max(1, s.bestChain)}`, 'BEST RESONANCE'],
    [state.round, 'ROUNDS'],
  ].map(([v, n]) => `<div class="end-stat"><div class="stat-value">${v}</div>` +
                     `<div class="stat-name">${n}</div></div>`).join('');
  showScreen('end');
}

/* ---------- rendering ---------- */
const $ = (id) => document.getElementById(id);
function showScreen(name) {
  for (const n of ['title', 'table', 'end']) {
    $(`${n}-screen`).classList.toggle('hidden', n !== name);
  }
}
function cardElement(card, opts = {}) {
  const el = document.createElement(opts.button ? 'button' : 'div');
  const element = ELEMENTS[card.element];
  const head = cardHeadline(card);
  el.className = 'card' + (opts.className ? ` ${opts.className}` : '');
  el.style.setProperty('--color', element.color);
  el.style.setProperty('--deep', element.deep);
  el.innerHTML =
    `<span class="cost" title="Cost ${card.cost} energy">${card.cost}</span>` +
    `<div class="card-name">${card.name}</div>` +
    `<div class="card-art">${card.art}</div>` +
    `<div class="card-headline"><span class="card-value">${head.value}</span>` +
    `<span class="card-label">${head.label}</span>` +
    `<span class="card-element" title="${element.name}">${element.icon}</span></div>` +
    `<div class="card-text">${card.text}</div>` +
    (opts.keyHint ? `<span class="key-hint">${opts.keyHint}</span>` : '');
  return el;
}
function renderHand(side) {
  const box = $(`${side}-hand`);
  box.innerHTML = '';
  const me = state[side];
  me.hand.forEach((id, i) => {
    const card = cardById(id);
    if (side === 'rival') {
      box.appendChild(cardElement(card));
      return;
    }
    const playable = state.turn === 'player' && !state.busy && !state.over &&
                     card.cost <= me.energy;
    const el = cardElement(card, {
      button: true, keyHint: i + 1,
      className: (playable ? 'playable' : 'unaffordable') +
                 (state.chainElement === card.element && state.chainLength > 0 ? ' resonant' : ''),
    });
    el.disabled = !playable;
    el.setAttribute('aria-label', `Play ${card.name}, cost ${card.cost}: ${card.text}`);
    el.addEventListener('click', () => {
      if (playCard('player', i)) el.classList.add('playing');
    });
    box.appendChild(el);
  });
  if (me.hand.length === 0) {
    box.innerHTML = '<p style="color:var(--dim);padding:20px">No cards in hand</p>';
  }
}
function renderBar(side) {
  const me = state[side];
  const pct = Math.max(0, (me.hp / me.maxHp) * 100);
  const fill = $(`${side}-hp-fill`);
  fill.style.width = `${pct}%`;
  fill.classList.toggle('low', pct <= 30);
  $(`${side}-hp-text`).textContent = `${me.hp} / ${me.maxHp} HP`;
  $(`${side}-shield`).textContent = `🛡️ Shield ${me.shield}`;
  $(`${side}-deck`).textContent = `🂠 Deck ${me.deck.length}`;
  $(`${side}-energy`).textContent = side === 'player'
    ? '⚡'.repeat(Math.min(me.energy, 6)) + (me.energy === 0 ? '—' : '')
    : `⚡ ${me.energy}`;
}
function render() {
  if (!state) return;
  renderBar('player');
  renderBar('rival');
  renderHand('player');
  renderHand('rival');
  $('rival-diff').textContent = DIFFICULTY[difficulty].label;
  $('turn-banner').textContent = state.over
    ? (state.rival.hp <= 0 ? '🏆 The Warden falls!' : '🌑 Your forge goes dark…')
    : state.turn === 'player' ? '⚔️ Your turn — play your cards' : '🦉 Warden\'s turn…';
  $('score-value').textContent = state.score;
  $('round-text').textContent = `Round ${state.round}`;
  const pips = $('resonance-pips').children;
  for (let i = 0; i < pips.length; i++) {
    pips[i].classList.toggle('lit', i < state.chainLength);
  }
  $('resonance-text').textContent = state.chainLength > 0
    ? `${ELEMENTS[state.chainElement].icon} ${ELEMENTS[state.chainElement].name} chain ×${state.chainLength} — next ${ELEMENTS[state.chainElement].name} card +${state.chainLength * 2} power`
    : 'Chain one element for +2 power';
  $('battle-log').innerHTML = state.log.map((line) => `<li>${line}</li>`).join('');
  $('end-turn-btn').disabled = state.turn !== 'player' || state.busy || state.over;
}
function floater(side, text, color) {
  const bar = $(`${side}-bar`).getBoundingClientRect();
  const el = document.createElement('div');
  el.className = 'floater';
  el.textContent = text;
  el.style.color = color;
  el.style.left = `${bar.left + bar.width / 2}px`;
  el.style.top = `${bar.top + bar.height / 2}px`;
  $('floaters').appendChild(el);
  setTimeout(() => el.remove(), 1200);
}
function shakeArena() {
  const arena = $('arena');
  arena.classList.remove('shake');
  void arena.offsetWidth;
  arena.classList.add('shake');
}

/* ---------- input ---------- */
document.querySelectorAll('.diff-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    difficulty = btn.dataset.diff;
    document.querySelectorAll('.diff-btn').forEach((b) =>
      b.classList.toggle('selected', b === btn));
    SoundFX.unlock(); SoundFX.turn();
  });
});
$('start-btn').addEventListener('click', () => { SoundFX.unlock(); startDuel(); });
$('again-btn').addEventListener('click', () => { SoundFX.unlock(); startDuel(); });
$('menu-btn').addEventListener('click', () => showScreen('title'));
$('end-turn-btn').addEventListener('click', endPlayerTurn);
$('help-close').addEventListener('click', () => $('help-overlay').classList.add('hidden'));
document.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  const onTitle = !$('title-screen').classList.contains('hidden');
  const onEnd = !$('end-screen').classList.contains('hidden');
  if (key === 'h') { $('help-overlay').classList.toggle('hidden'); return; }
  if (key === 'm') { SoundFX.toggleMute(); return; }
  if ((onTitle || onEnd) && (key === 'enter' || key === ' ')) {
    event.preventDefault(); SoundFX.unlock(); startDuel(); return;
  }
  if (!state || state.over) return;
  if (key === 'r') { startDuel(); return; }
  if (key === ' ' || key === 'e') { event.preventDefault(); endPlayerTurn(); return; }
  const index = Number(key) - 1;
  if (index >= 0 && index < state.player.hand.length &&
      state.turn === 'player' && !state.busy) {
    playCard('player', index);
  }
});

/* ---------- title fan + screenshot states ---------- */
(function titleFan() {
  const fan = $('title-fan');
  for (const id of ['inferno', 'deep-current', 'elder-oak', 'nova']) {
    fan.appendChild(cardElement(cardById(id)));
  }
})();
// ?shot=table|win|lose renders a real mid/end-game state for screenshots.
(function shotState() {
  const shot = params.get('shot');
  if (!shot || shot === 'title') return;
  startDuel();
  if (shot === 'table') {
    state.round = 4; state.score = 340;
    state.player.hp = 22; state.player.shield = 6;
    state.rival.hp = 19; state.rival.shield = 4;
    state.player.hand = ['flame-lance', 'ember-jab', 'tide-shield', 'starbolt', 'bramble'];
    state.rival.hand = ['cinder-ward', 'healing-rain', 'thorn-wall', 'nova', 'splash'];
    state.chainElement = 'ember'; state.chainLength = 2;
    state.stats.bestChain = 2;
    $('last-played').textContent = 'You play 🔥 Ember Jab — 6 damage · Resonance ×2';
    state.log = ['You play 🔥 Ember Jab — 6 damage (4 blocked) · Resonance ×2',
                 'Warden plays 🌊 Tide Shield — +6 Shield',
                 'You play 🔥 Kindling — +1 ⚡'];
  } else if (shot === 'win' || shot === 'lose') {
    const won = shot === 'win';
    state.round = 7; state.score = won ? 1240 : 460;
    state.player.hp = won ? 14 : 0;
    state.rival.hp = won ? 0 : 11;
    state.stats = { damageDealt: won ? 32 : 21, cardsPlayed: 16,
                    bestChain: 3, damageTaken: won ? 16 : 30 };
    state.over = true;
    showEndScreen(won);
    return;
  }
  render();
})();
