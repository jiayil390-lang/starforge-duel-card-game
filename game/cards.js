// Starforge Duel — the card pool. Four elements, eighteen original cards.
// Every card: cost (energy), element, and one or more effects.
// damage / shield / heal scale with Resonance; draw / energy do not.
'use strict';

const ELEMENTS = {
  ember: { name: 'Ember', icon: '🔥', color: '#ff7a3c', deep: '#8a2b12' },
  tide:  { name: 'Tide',  icon: '🌊', color: '#38b6ff', deep: '#0d4a73' },
  thorn: { name: 'Thorn', icon: '🌿', color: '#5fd35f', deep: '#1e5c26' },
  star:  { name: 'Star',  icon: '✨', color: '#ffd94d', deep: '#7a5b00' },
};

const CARD_POOL = [
  // ---- Ember: raw damage ----
  { id: 'ember-jab',    name: 'Ember Jab',    element: 'ember', cost: 1, art: '👊', damage: 4,
    text: 'Deal 4 damage.' },
  { id: 'flame-lance',  name: 'Flame Lance',  element: 'ember', cost: 2, art: '🔱', damage: 7,
    text: 'Deal 7 damage.' },
  { id: 'kindling',     name: 'Kindling',     element: 'ember', cost: 0, art: '🪵', energy: 1,
    text: 'Gain 1 ⚡ energy.' },
  { id: 'inferno',      name: 'Inferno',      element: 'ember', cost: 3, art: '🌋', damage: 11,
    text: 'Deal 11 damage.' },
  { id: 'cinder-ward',  name: 'Cinder Ward',  element: 'ember', cost: 1, art: '🧱', damage: 2, shield: 3,
    text: 'Deal 2 damage. Gain 3 Shield.' },

  // ---- Tide: shield and healing ----
  { id: 'tide-shield',  name: 'Tide Shield',  element: 'tide', cost: 1, art: '🛡️', shield: 6,
    text: 'Gain 6 Shield.' },
  { id: 'healing-rain', name: 'Healing Rain', element: 'tide', cost: 2, art: '🌧️', heal: 6,
    text: 'Restore 6 HP.' },
  { id: 'riptide',      name: 'Riptide',      element: 'tide', cost: 2, art: '🌀', damage: 5, draw: 1,
    text: 'Deal 5 damage. Draw 1 card.' },
  { id: 'deep-current', name: 'Deep Current', element: 'tide', cost: 3, art: '🐋', shield: 8, heal: 4,
    text: 'Gain 8 Shield. Restore 4 HP.' },
  { id: 'splash',       name: 'Splash',       element: 'tide', cost: 0, art: '💦', damage: 2,
    text: 'Deal 2 damage.' },

  // ---- Thorn: balanced growth ----
  { id: 'thorn-wall',   name: 'Thorn Wall',   element: 'thorn', cost: 1, art: '🌵', shield: 4, damage: 2,
    text: 'Gain 4 Shield. Deal 2 damage.' },
  { id: 'bramble',      name: 'Bramble',      element: 'thorn', cost: 2, art: '🥀', damage: 6, shield: 3,
    text: 'Deal 6 damage. Gain 3 Shield.' },
  { id: 'wild-growth',  name: 'Wild Growth',  element: 'thorn', cost: 1, art: '🌱', draw: 2,
    text: 'Draw 2 cards.' },
  { id: 'elder-oak',    name: 'Elder Oak',    element: 'thorn', cost: 3, art: '🌳', shield: 6, damage: 6,
    text: 'Gain 6 Shield. Deal 6 damage.' },

  // ---- Star: draw and swing turns ----
  { id: 'starbolt',     name: 'Starbolt',     element: 'star', cost: 1, art: '☄️', damage: 3, draw: 1,
    text: 'Deal 3 damage. Draw 1 card.' },
  { id: 'fortune',      name: 'Fortune',      element: 'star', cost: 0, art: '🔮', draw: 1, energy: 1,
    text: 'Draw 1 card. Gain 1 ⚡.' },
  { id: 'nova',         name: 'Nova',         element: 'star', cost: 3, art: '💥', damage: 8, heal: 3,
    text: 'Deal 8 damage. Restore 3 HP.' },
  { id: 'starlight',    name: 'Starlight',    element: 'star', cost: 2, art: '🌟', heal: 4, draw: 1,
    text: 'Restore 4 HP. Draw 1 card.' },
];

// How many copies of each card go into a 30-card deck.
const DECK_RECIPE = {
  'ember-jab': 3, 'flame-lance': 2, 'kindling': 1, 'inferno': 1, 'cinder-ward': 2,
  'tide-shield': 3, 'healing-rain': 2, 'riptide': 2, 'deep-current': 1, 'splash': 1,
  'thorn-wall': 2, 'bramble': 2, 'wild-growth': 1, 'elder-oak': 1,
  'starbolt': 3, 'fortune': 1, 'nova': 1, 'starlight': 1,
};

function cardById(id) {
  return CARD_POOL.find((c) => c.id === id);
}

// The headline number printed big on the card face.
function cardHeadline(card) {
  if (card.damage) return { value: card.damage, label: 'DMG' };
  if (card.shield) return { value: card.shield, label: 'SHIELD' };
  if (card.heal) return { value: card.heal, label: 'HEAL' };
  if (card.draw) return { value: card.draw, label: 'DRAW' };
  return { value: card.energy || 0, label: 'ENERGY' };
}
