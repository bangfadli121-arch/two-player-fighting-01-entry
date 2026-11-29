// Ember Clash — shared constants and fighter definitions.
// Two original fighters meet on a rooftop at sunset. Nothing here is
// copied from any commercial fighting game: names, colours, stage and
// moves are invented for this game.
'use strict';

const EC = {
  VIEW_W: 1280,
  VIEW_H: 720,
  GROUND_Y: 612,
  GRAVITY: 0.85,
  WALK_SPEED: 4.4,
  JUMP_VEL: -14.5,
  ROUND_TIME: 60,
  ROUNDS_TO_WIN: 2,
  MAX_HP: 100,
  MAX_METER: 100,
  ARENA_LEFT: 70,
  ARENA_RIGHT: 1210,
};

// Moves: each has distinct reach, speed and recovery so the match-up
// rewards reading the opponent instead of mashing one button.
const MOVES = {
  punch: { name: 'Ember Jab', startup: 4, active: 3, recovery: 9, range: 78, damage: 6, knockback: 3, meterGain: 8, hitstop: 3, shake: 3 },
  kick: { name: 'Rising Kick', startup: 9, active: 4, recovery: 15, range: 118, damage: 10, knockback: 6, meterGain: 12, hitstop: 5, shake: 6 },
  special: { name: 'Special', startup: 13, active: 2, recovery: 22, range: 0, damage: 14, knockback: 9, meterCost: 50, cooldownMs: 3000, hitstop: 7, shake: 9 },
};

const FIGHTERS = [
  {
    id: 'kira',
    name: 'KIRA',
    title: 'the Ember Fox',
    body: '#e8641c', dark: '#a83a08', light: '#ffb347', accent: '#ffd23e',
    skin: '#f7c873', hair: '#d94f04',
    specialName: 'Foxfire Bolt',
    specialColor: '#ff7a1a',
    blurb: 'A quick brawler who dances in close and throws fire.',
  },
  {
    id: 'noko',
    name: 'NOKO',
    title: 'the Tide Heron',
    body: '#1f6fd6', dark: '#0d3f8f', light: '#7cc4ff', accent: '#5ef2e0',
    skin: '#cfe8ff', hair: '#0d3f8f',
    specialName: 'Tide Surge',
    specialColor: '#37b6ff',
    blurb: 'A long-legged striker who keeps range and answers with water.',
  },
];
