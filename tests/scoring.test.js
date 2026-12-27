'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const projectRound = require('../scoring.js');
const seats = ['A','B','C','D'];
const profile = {players:4, teamSize:2, limit:24, bommerl:2, scoreMode:'down'};
function board(points, bommerl = points.map(()=>0)){
  return {points, bommerl, dealerId:'B', over:false};
}

test('Vorschau verändert den Spielstand nicht und wechselt den Geber erst nach der Runde',()=>{
  const before = board([24,24]);
  const {reached,after} = projectRound(before,profile,seats,null,1,6);
  assert.deepEqual(before,board([24,24]));
  assert.deepEqual(reached,board([18,24]));
  assert.deepEqual(after,{...board([18,24]),dealerId:'C'});
});
test('Bommerl setzt Punkte zurück und lässt den erreichten Stand im Verlauf',()=>{
  const r = projectRound(board([13,2]),profile,seats,null,2,9);
  assert.deepEqual(r.reached.points,[13,0]);
  assert.deepEqual(r.after.points,[24,24]);
  assert.deepEqual(r.after.bommerl,[1,0]);
  assert.equal(r.after.over,false);
});
test('Doppel-Bommerl zählt nur bis zum festgelegten Ende',()=>{
  for (const previous of [0,1]){
    const r = projectRound(board([1,24],[0,previous]),profile,seats,null,1,24);
    assert.equal(r.seriesWinner,1);
    assert.equal(r.bommerlCount,2-previous);
    assert.deepEqual(r.after.bommerl,[0,2]);
    assert.deepEqual(r.after.points,[0,24]);
  }
});
test('Dreierspiel begrenzt beide Abzüge einzeln und erkennt gemeinsame Siege',()=>{
  const p={...profile,players:3,teamSize:1,bommerl:0};
  const r=projectRound(board([4,8,2]),p,seats.slice(0,3),'B',2,5);
  assert.deepEqual(r.reached.points,[0,8,0]);
  assert.deepEqual(r.seriesWinnerIds,['A','C']);
  assert.ok(r.after.over);
  assert.deepEqual(projectRound(board([4,8,2]),p,seats.slice(0,3),'A',2,5).seriesWinnerIds,['C']);
});
test('Zweierspiel zählt aufwärts bis zum Limit und wechselt den Geber',()=>{
  const p={...profile,players:2,teamSize:1,bommerl:0,limit:7,scoreMode:'up'};
  const r=projectRound(board([2,6]),p,seats.slice(0,2),null,2,3);
  assert.equal(r.seriesWinner,2);
  assert.deepEqual(r.after.points,[2,7]);
  assert.equal(r.after.dealerId,'A');
});
test('Bruchteile erzeugen keine zusätzliche Runde wegen Rundungsfehlern',()=>{
  const a=projectRound(board([0.3,18]),profile,seats,null,1,0.1);
  const b=projectRound(a.after,profile,seats,null,1,0.2);
  assert.equal(b.bommerlTo,2);
});
