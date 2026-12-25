// Writes what a class, background or species lets a new hero pick into its
// entry (`pick_grants`, which Chronicle's hero creator asks), from the words
// and tables already in the data. Run it after editing classes, spells,
// backgrounds or species: node tools/build/picks.mjs
import { readFileSync, writeFileSync } from 'node:fs';

const url = (f) => new URL(`../../data/${f}.json`, import.meta.url);
const read = (f) => JSON.parse(readFileSync(url(f), 'utf8'));

export const SKILLS = {
  Acrobatics: 'Dexterity', 'Animal Handling': 'Wisdom', Arcana: 'Intelligence', Athletics: 'Strength', Deception: 'Charisma',
  History: 'Intelligence', Insight: 'Wisdom', Intimidation: 'Charisma', Investigation: 'Intelligence', Medicine: 'Wisdom',
  Nature: 'Intelligence', Perception: 'Wisdom', Performance: 'Charisma', Persuasion: 'Charisma', Religion: 'Intelligence',
  'Sleight of Hand': 'Dexterity', Stealth: 'Dexterity', Survival: 'Wisdom',
};
const skillOption = (name) => ({ name, value: name, description: `${SKILLS[name]}.` });
const named = (text) => Object.keys(SKILLS).filter((s) => String(text).includes(s));

const WORDS = ['none', 'one', 'two', 'three', 'four'];

// The spells of one class at one level, as options.
function spellOptions(spells, cls, level) {
  return spells
    .filter((s) => s.properties.level === level && s.properties.classes.split(', ').includes(cls))
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((s) => ({ name: s.name, value: s.name, group: s.properties.school, description: s.summary }));
}

export function classGrants(cls, spells) {
  const p = cls.properties;
  const out = [];
  const m = /^Choose (?:any )?(\w+)/.exec(p.proficiency_choices);
  const list = named(p.proficiency_choices);
  out.push({ label: cls.name, count: WORDS.indexOf(m[1]), options: (list.length ? list : Object.keys(SKILLS)).map(skillOption) });
  const first = p.level_table[0];
  if (first.cantrips) {
    out.push({ label: cls.name, kind: 'ability', noun: ['cantrip', 'cantrips'], count: first.cantrips, options: spellOptions(spells, cls.name, 0) });
  }
  const known = first.spells_known || startingPrepared(cls);
  if (known) out.push({ label: cls.name, kind: 'ability', noun: ['1st-level spell', '1st-level spells'], count: known, options: spellOptions(spells, cls.name, 1) });
  return out;
}

// A class that prepares its spells prepares its ability modifier plus its
// level. The count here takes the score its own array places; the sheet counts
// again from the hero's real one.
const PREPARES = { Cleric: 'wis', Druid: 'wis', Wizard: 'int' };
function startingPrepared(cls) {
  const at = ['str', 'dex', 'con', 'int', 'wis', 'cha'].indexOf(PREPARES[cls.name]);
  return at < 0 ? 0 : Math.floor((Number(cls.properties.ability_arrays.split(', ')[at]) - 10) / 2) + 1;
}

export function backgroundGrants(b) {
  return [{ label: b.name, gives: named(b.properties.skill_proficiencies).map((name) => ({ name, value: name })) }];
}

// The races whose traits train a hero in a skill or teach it a cantrip.
export function raceGrants(r, spells) {
  const out = [];
  for (const { description: d } of r.properties.species_traits) {
    const one = /proficiency in the ([\w ]+?) skill/.exec(d);
    if (one) out.push({ label: r.name, gives: [{ name: one[1], value: one[1] }] });
    if (/proficiency in two skills of your choice/.test(d)) out.push({ label: r.name, count: 2, options: Object.keys(SKILLS).map(skillOption) });
    if (/one cantrip of your choice from the wizard spell list/.test(d)) out.push({ label: r.name, kind: 'ability', noun: ['wizard cantrip', 'wizard cantrips'], count: 1, options: spellOptions(spells, 'Wizard', 0) });
    const knows = /You know the (\w+) cantrip/.exec(d);
    const spell = knows && spells.find((s) => s.name.toLowerCase() === knows[1]);
    if (spell) out.push({ label: r.name, kind: 'ability', gives: [{ name: spell.name, value: spell.name }] });
  }
  return out.length ? out : null;
}

export function build() {
  const spells = read('spells');
  const set = (e, grants) => {
    const { pick_grants: _old, ...rest } = e.properties;
    return { ...e, properties: grants ? { ...rest, pick_grants: grants } : rest };
  };
  return {
    classes: read('classes').map((c) => set(c, classGrants(c, spells))),
    backgrounds: read('backgrounds').map((b) => set(b, backgroundGrants(b))),
    races: read('races').map((r) => set(r, raceGrants(r, spells))),
  };
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop())) {
  for (const [f, list] of Object.entries(build())) writeFileSync(url(f), `${JSON.stringify(list, null, 2)}\n`);
}
