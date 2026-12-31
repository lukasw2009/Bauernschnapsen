'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const projectRound = require('../scoring.js');
const rules = vm.runInNewContext(fs.readFileSync(require.resolve('../talon.js'), 'utf8') + '\nTalon');
const profile = rules.preset('test');
const seats = ['A','B','C'];
const start = {points:[24,24,24],bommerl:[0,0,0],dealerId:'A'};

test('Ansagen, Rollen und Wertungen', () => {
  assert.deepEqual([...profile.announcements.map(a=>a.points)], [4,6,9,10,12,12,18,24,24]);
  assert.deepEqual(rules.eligible('Normal',seats,'B'), ['B']);
  for (const a of profile.announcements) {
    const allowed = a.name.startsWith('Kontra-') ? ['A','C'] :
      ['Schnapser','Bauernschnapser','Trumpffarbringerl'].includes(a.name) ? ['B'] : seats;
    assert.deepEqual(rules.eligible(a.name,seats,'B'), allowed);
    assert.deepEqual([...a.allowedModifierIds], a.points >= 18 ? [] : a.points === 12 ? ['fleck'] : ['fleck','talonRe']);
  }
});

test('Gang, Geberwechsel und getrennter Punkteabzug', () => {
  const result = projectRound(start,profile,seats,'B',2,9);
  assert.deepEqual(result.after.points,[15,24,15]);
  assert.equal(result.after.dealerId,'B');
  assert.deepEqual(projectRound(start,profile,seats,'B',1,9).after.points,[24,15,24]);
  assert.deepEqual(start.points,[24,24,24]);
});

test('Nur wer selbst das Ziel erreicht gewinnt die Partie', () => {
  const board = {...start,points:[5,24,10]};
  assert.deepEqual(projectRound(board,profile,seats,'B',2,6).seriesWinnerIds,['A']);
  assert.deepEqual(projectRound(board,profile,seats,'B',2,12).seriesWinnerIds,['A','C']);
});
