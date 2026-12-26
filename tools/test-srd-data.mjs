// Pins the shape and the sums of the SRD 5.1 data: every entry can be
// addressed and shown, every category field is a plain value, and the numbers
// that follow a published rule follow it.
//
//   node --test tools/*.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync, readdirSync } from 'node:fs';

const require = createRequire(import.meta.url);
const { XP_BY_CR } = require('../widgets/encounter-totals.js');

const read = (path) => JSON.parse(readFileSync(new URL('../' + path, import.meta.url), 'utf8'));
const manifest = read('manifest.json');
const files = readdirSync(new URL('../data/', import.meta.url)).map((f) => f.replace(/\.json$/, ''));
const data = Object.fromEntries(files.map((f) => [f, read(`data/${f}.json`)]));

const COUNTS = {
  spells: 319, monsters: 317, items: 240, equipment: 246, classes: 12, 'class-features': 240,
  races: 9, backgrounds: 1, feats: 1, conditions: 15, glossary: 340,
};
const ABILITIES = ['str', 'dex', 'con', 'int', 'wis', 'cha'];

test('every data file is a category, with the whole of the SRD in it', () => {
  assert.deepEqual(manifest.categories.map((c) => c.slug).sort(), files.slice().sort());
  assert.deepEqual(Object.fromEntries(files.map((f) => [f, data[f].length])), COUNTS);
});

test('every entry has its own id, a name, words and its source', () => {
  for (const f of files) {
    const seen = new Set();
    for (const x of data[f]) {
      const at = `${f}/${x.id}`;
      assert.match(x.id, /^[a-z0-9]+(-[a-z0-9]+)*$/, at);
      assert.ok(!seen.has(x.id), `${at} is used twice`);
      seen.add(x.id);
      for (const k of ['name', 'summary', 'description']) assert.ok(x[k].trim(), `${at} ${k}`);
      assert.equal(x.source, 'SRD 5.1', at);
    }
  }
});

test('no text carries what the document’s layout leaves behind', () => {
  const bad = /[\u0000-\u0009\u000b-\u001f\u00ad\u200b]|System Reference Document| {2}/;
  const walk = (v, at) => {
    if (typeof v === 'string') assert.ok(!bad.test(v), `${at}: ${v.slice(0, 80)}`);
    else if (v && typeof v === 'object') for (const [k, w] of Object.entries(v)) walk(w, `${at}.${k}`);
  };
  for (const f of files) for (const x of data[f]) walk(x, `${f}/${x.id}`);
});

test('every category field is plain, never empty, and used by some entry', () => {
  for (const c of manifest.categories) {
    for (const { key, type } of c.fields) {
      const values = data[c.slug].map((x) => x.properties[key]).filter((v) => v !== undefined);
      assert.ok(values.length, `${c.slug}.${key} is on no entry`);
      for (const v of values) {
        assert.equal(typeof v, type, `${c.slug}.${key}`);
        assert.notEqual(v, '', `${c.slug}.${key}`);
      }
    }
  }
});

test('a list has its plain twin, and a category field that draws it', () => {
  for (const c of manifest.categories) {
    const keys = new Set(c.fields.map((f) => f.key));
    for (const x of data[c.slug]) {
      for (const [k, v] of Object.entries(x.properties)) {
        // The class table's numbers, a feature's raises and what a new hero
        // picks are for code; the
        // table's `levels` twin and the feature's words are for reading.
        if (!Array.isArray(v) || k === 'level_table' || k === 'increases' || k === 'pick_grants') continue;
        assert.equal(typeof x.properties[k + '_display'], 'string', `${c.slug}/${x.id} ${k}`);
        assert.ok(keys.has(k + '_display'), `${c.slug} has no field for ${k}`);
      }
    }
  }
});

test('no category takes an address Chronicle keeps for itself', () => {
  const taken = ['before-you-play', 'book', 'browse', 'rules-block', 'rules-glossary', 'search', 'told'];
  assert.deepEqual(manifest.categories.map((c) => c.slug).filter((s) => taken.includes(s)), []);
});

test('named sections have a name and words', () => {
  const lists = { monsters: ['traits', 'actions', 'reactions', 'legendary_actions'], races: ['species_traits'], classes: ['subclasses', 'levels'] };
  for (const [f, keys] of Object.entries(lists)) {
    for (const x of data[f]) {
      for (const k of keys) {
        for (const s of x.properties[k] || []) assert.ok(s.name.trim() && s.description.trim(), `${f}/${x.id} ${k} ${s.name}`);
      }
    }
  }
});

const proficiency = (cr) => (cr.includes('/') || Number(cr) < 5 ? 2 : 2 + Math.floor((Number(cr) - 1) / 4));

test('a monster’s XP follows its challenge rating', () => {
  for (const { id, properties: { challenge_rating: cr, xp } } of data.monsters) assert.ok(xp === XP_BY_CR[cr] || (cr === '0' && xp === 0), `${id}: CR ${cr}, ${xp} XP`);
});

test('a monster’s hit points are the average of its dice', () => {
  for (const m of data.monsters) {
    const [, hp, n, die, sign, plus] = /^(\d+) \((\d+)d(\d+)(?: ([+−]) (\d+))?\)$/.exec(m.properties.hit_points) || [];
    assert.ok(hp, `${m.id}: ${m.properties.hit_points}`);
    const avg = Math.floor((n * (Number(die) + 1)) / 2 + (sign === '−' ? -1 : 1) * Number(plus || 0));
    assert.equal(Number(hp), Math.max(avg, 1), m.id);
  }
});

test('a monster’s listed saves are its modifier and its proficiency', () => {
  let n = 0;
  for (const { id, properties: p } of data.monsters) {
    for (const [a, v] of (p.saving_throws || '').split(', ').filter(Boolean).map((s) => s.split(' '))) {
      n += 1;
      assert.equal(Number(v.replace('−', '-')), Math.floor((p[a.toLowerCase()] - 10) / 2) + proficiency(p.challenge_rating), `${id} ${a}`);
    }
  }
  assert.ok(n > 250, `only ${n} saves were read`);
});

test('a monster that can multiattack has the attacks its Multiattack names', () => {
  let named = 0;
  for (const { id, properties: p } of data.monsters) {
    const multi = (p.actions || []).find((a) => a.name.startsWith('Multiattack'));
    if (!multi) continue;
    const has = ['traits', 'actions', 'reactions', 'legendary_actions'].flatMap((k) => (p[k] || []).map((a) => a.name.replace(/ \(.*/, '').toLowerCase()));
    for (const [, n] of multi.description.matchAll(/ (?:with its|with their|with his) ([a-z]+)/g)) {
      named += 1;
      assert.ok(has.some((h) => h.includes(n.replace(/s$/, '').replace(/ve$/, 'f')) || n.includes(h)), `${id}: Multiattack names ${n}, not among ${has.join(', ')}`);
    }
  }
  assert.ok(named > 100, `only ${named} names were read`);
});

test('no action is left inside the text of another', () => {
  const glued = /[\w)] [A-Z][\w’'-]+(?: [A-Z][\w’'-]+)*(?: \([^)]*\))?\. (?:Melee|Ranged)[\w ]* Attack:/;
  for (const m of data.monsters) for (const k of ['traits', 'actions', 'reactions', 'legendary_actions'])
    for (const a of m.properties[k] || []) assert.ok(!glued.test(a.description), `${m.id} ${a.name}`);
});

test('spells give a level from 0 to 9, a school and the classes that cast them', () => {
  const classes = new Set(data.classes.map((c) => c.name));
  for (const { id, properties: p } of data.spells) {
    assert.ok(Number.isInteger(p.level) && p.level >= 0 && p.level <= 9, id);
    assert.match(p.school, /^(Abjuration|Conjuration|Divination|Enchantment|Evocation|Illusion|Necromancy|Transmutation)$/, id);
    for (const c of p.classes.split(', ')) assert.ok(classes.has(c), `${id}: ${c}`);
    assert.equal(p.concentration, /Concentration/.test(p.duration) ? 'Yes' : 'No', id);
    assert.match(p.ritual, /^(Yes|No)$/, id);
  }
});

test('each class has twenty levels, and its features name a real class and subclass', () => {
  const subclasses = new Map();
  for (const { id, name, properties: p } of data.classes) {
    assert.deepEqual(p.level_table.map((r) => r.level), Array.from({ length: 20 }, (_, i) => i + 1), id);
    for (const r of p.level_table) assert.equal(r.proficiency_bonus, '+' + (2 + Math.floor((r.level - 1) / 4)), `${id} ${r.level}`);
    subclasses.set(name, new Set(p.subclasses.map((s) => s.name)));
  }
  for (const { id, properties: p } of data['class-features']) {
    assert.ok(subclasses.has(p.class), id);
    if (p.subclass !== undefined) assert.ok(subclasses.get(p.class).has(p.subclass), id);
    assert.ok(p.level >= 1 && p.level <= 20, id);
  }
});

test('a class or subclass whose features change Armor Class without armor names the score it adds', () => {
  const said = {}, set = {};
  for (const { properties: p, description } of data['class-features']) {
    const m = /(?:AC|Armor Class) equals 10 \+ your Dexterity modifier \+ your (\w+) modifier/.exec(description);
    if (m) said[p.subclass || p.class] = m[1].slice(0, 3).toLowerCase();
  }
  for (const { name, properties: p } of data.classes) {
    for (const [who, props] of [[name, p], ...p.subclasses.map((s) => [s.name, s])]) if (props.unarmored_defense) set[who] = props.unarmored_defense;
  }
  assert.deepEqual(set, { Barbarian: 'con', Monk: 'wis' });
  assert.deepEqual(set, said);
});

test('a class names the level its subclass is picked at, and gives that subclass a feature there', () => {
  for (const { name, properties: p } of data.classes) {
    const own = data['class-features'].filter((f) => f.properties.class === name && f.properties.subclass).map((f) => f.properties.level);
    assert.equal(Math.min(...own), p.subclass_level, name);
  }
});

test('a race’s raises are what its own words give', () => {
  const all = ['Strength', 'Dexterity', 'Constitution', 'Intelligence', 'Wisdom', 'Charisma'];
  for (const { name, properties: p } of data.races) {
    const said = p.ability_score_increase, gave = p.ability_raises.split(', ').map((r) => r.split(' +'));
    if (name === 'Human') assert.deepEqual(gave, all.map((a) => [a, '1']));
    else for (const [a, n] of gave) assert.ok(said.includes(`${a} score increases by ${n}`), `${name} ${a}`);
    assert.equal(!!p.raise_choices, /two other ability scores/.test(said), name);
  }
});

test('what only the maths reads stays off the hero builder, and Armor Class without armor is in words', () => {
  const hero = manifest.entity_presets.find((p) => p.category === 'character');
  const words = { str: 'Strength', dex: 'Dexterity', con: 'Constitution', int: 'Intelligence', wis: 'Wisdom', cha: 'Charisma' };
  const seen = new Set();
  for (const { properties: p } of data.classes) {
    for (const props of [p, ...p.subclasses]) {
      for (const [k, v] of Object.entries(props)) {
        seen.add(k);
        if (words[v]) assert.ok(hero.creator_hides.includes(k), `${k} would print "${v}"`);
      }
      const adds = props.unarmored_defense ? `10 + Dexterity + ${words[props.unarmored_defense]}` : props.armor_bonus ? `${10 + Number(props.armor_bonus)} + Dexterity` : undefined;
      assert.equal(props.armor_class_without_armor, adds);
    }
  }
  assert.deepEqual(hero.creator_hides.filter((k) => !seen.has(k)), [], 'a hidden name no class carries');
});

test('every number a new hero gets can be worked out from the class alone', () => {
  // Chronicle leaves a sum blank when none of the picks it reads carries its
  // property, so a number only some subclasses carry can't stand by itself.
  const { sums } = manifest.entity_presets.find((p) => p.category === 'character').creator_numbers;
  for (const s of sums) {
    const read = s.parts.filter((p) => p.step && !p.modifier);
    if (!read.length) continue;
    for (const c of data.classes) assert.ok(read.some((p) => p.step === 'class' && Number.isFinite(c.properties[p.property])), `${s.fields} is blank for ${c.name}`);
  }
});
