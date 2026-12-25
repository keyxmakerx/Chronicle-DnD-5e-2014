<h1 align="center">D&amp;D 5e (2014 rules) for Chronicle</h1>

<p align="center">
  <b>D&amp;D 5e page types, a DM Screen layout and Foundry VTT sync for <a href="https://github.com/keyxmakerx/Chronicle">Chronicle</a>.</b><br>
  The 2014 rules, from the SRD 5.1 under CC-BY-4.0.
</p>

## What it adds

- **Page types**: Character, Monster, Spell and Magic Item. The character sheet carries all five coins (cp, sp, ep, gp, pp).
- **Hero sheet**: the hero read as one turn: hit points, Armor Class and spell slots, then actions, bonus actions and reactions, with the figures worked out by the 2014 rules. A wizard's spellbook is not kept apart from the spells they have prepared.
- **DM Screen**: each hero's Hit Points (current and max, flagged below half) and Armor Class, the class under the hero's name, and the conditions from the Conditions reference.
- **Encounter totals**: a panel in the encounter builder that sums the fight: the heroes and their levels, and the creatures and their XP (from each monster page's challenge rating, using the SRD's table). Type the XP your party takes on comfortably once per campaign, and every encounter's bar fills against it. The panel never labels a fight easy or deadly, and lists a figure a page doesn't give as not counted.
- **Shop checks**: haggling (Charisma) and looking closer (Wisdom) in a Chronicle shop roll a d20 against DC 10, 15 or 20.
- **Relation types**: ally, enemy, patron, leader, mentor, worships, created and owns (with quantity and equipped details).
- **Reference data**, everything the SRD 5.1 has of each kind: 319 spells, 317 monsters with their full stat blocks, 240 magic items, 246 pieces of equipment (weapons, armor, tools, gear, mounts and trade goods), 9 races, 12 classes with their level tables and one subclass each, 240 class features, 1 background, 1 feat, 15 conditions and a rules glossary. The hero builder offers a class, background and race step from it, and asks for a subclass at the level the class gives it. Players never see the monster entries: only the DM and co-DMs can open or search them.

### Foundry VTT sync

Needs the [Chronicle Sync module](https://github.com/keyxmakerx/Chronicle-Foundry-Module). There is nothing else to set up. When a spell, weapon or race has a version for each rules year in Foundry, the 2014 one is used.

- **Characters**: ability scores, hit points and coins sync both ways. Level, Armor Class, speed and proficiency bonus are read from Foundry and never written back, because Foundry works them out.
- **Race and background** are the race and background items on the Foundry sheet. A pick made in Chronicle puts that item on the sheet (from a compendium when one has it), and the item on the sheet is what Chronicle shows.
- **Class, alignment and player name** stay in Chronicle. Class drives Foundry's own level-up steps, so set it there too.
- **Monsters** become Foundry NPC actors when they are used: a fight places one, or **Add to Foundry** on the page. Size, type and subtype, alignment, challenge rating, hit points, armor class, walking speed, ability scores and environment go across. Chronicle owns the stat block and nothing is sent back.

## Install

You need to be a site admin. Chronicle installs a package from its GitHub releases. To install it:

1. In Chronicle's admin sidebar, open **Game systems & modules** and press **Add package**.
2. Paste `https://github.com/keyxmakerx/Chronicle-DnD-5e-2014`, leave the type on **Game system** and add it. Chronicle installs the newest stable release.
3. In your campaign, open **Campaign settings > Game & features** and pick **D&D 5e (2014 rules)** in the **Game system** card.

To update, install the newer version from the same admin page. At its next start Chronicle adds any sheet fields the new version brings to the hero and creature types of campaigns using this system. It never brings back a field an owner deleted, and it does not create page types or change existing fields.

## Contributing

To add more SRD content:

1. Add entries to the matching `data/*.json` file.
2. Follow the existing entry format: `id`, `name`, `summary`, `description`, `properties`, `tags`, `source`.
3. Use only the text of the SRD 5.1, so the package stays on one ruleset and under one licence, and put `"source": "SRD 5.1"` on every entry.
4. Give every category field in `manifest.json` a plain text or number value. A property may also hold a list of `{ "name", "description" }` objects, which Chronicle draws as named sections (a monster's actions, a race's traits) when the entry also has a plain `<key>_display` line and the category field names that; leave a property out rather than empty.
5. An entry is wrong if it differs from the SRD's own text, so check it against the document.

After changing a class, race, background or spell, run `node tools/build/picks.mjs`, which writes the picks the hero builder asks.

Tests run with Node 20 or later: `node --test tools/*.mjs`.

## License

Two parts, with different sources:

- **Reference content in `data/`** comes from the System Reference Document 5.1, used under CC-BY-4.0. The one-line summaries and short introductions of the races and classes are this package's own.
- **This package's own work** (`widgets/`, `tools/`, `manifest.json`, this README) is CC-BY-4.0.

[LICENSE](LICENSE) carries the required attribution.
