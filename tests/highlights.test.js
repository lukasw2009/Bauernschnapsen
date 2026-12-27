'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const buildReplay=require('../highlights.js');
const board=(points,bommerl=[0,0])=>({points,bommerl});
const base={team1:['A','C'],team2:['B','D'],winner:1,type:'Land',points:9,
  beforeBoard:board([2,4]),reachedBoard:board([0,4]),afterBoard:board([24,24],[0,1]),
  effectivePoints:2,bommerlTo:2,bommerlCount:1};
const replay=(rows,result)=>buildReplay({
  rows,result,fmt:String,pname:id=>id,roundPoints:r=>r.effectivePoints,isCorrection:r=>r.correction
});
test('Neustart und Korrekturen bleiben eigene Schritte und zählen nicht als Runden',()=>{
  const game=replay([base,{...base,correction:true,bommerlTo:null,afterBoard:board([23,24],[0,1])}]);
  assert.deepEqual(game.frames.map(f=>f.label),['Start','Runde 1','Neustart','Korrektur']);
  assert.deepEqual(game.frames[1].scores,[0,4]);
  assert.deepEqual(game.frames[2].scores,[24,24]);
  assert.equal(game.count,1);
  assert.equal(game.best.amount,2);
  assert.equal(game.streak,1);
  assert.equal(game.winner,'');
});
test('Siege zu dritt werden nach Sitzplatz und unabhängig von der Ansagerrolle gezählt',()=>{
  const r={threePlayer:true,players:['A','B','C'],team1:['A'],team2:['B','C'],winner:1,
    beforeBoard:board([4,8,2]),afterBoard:board([2,8,2]),type:'Normal',effectivePoints:2};
  const next={...r,team1:['B'],team2:['A','C'],winner:2,afterBoard:board([0,8,0])};
  const game=replay([r,next],{winnerPlayerIds:['A','C']});
  assert.equal(game.winner,'A + C');
  assert.deepEqual(game.leaders,['A']);
  assert.equal(game.streak,2);
  assert.deepEqual(game.frames.at(-1).scores,[0,8,0]);
});
test('Fehlende Punktestände werden nicht ergänzt',()=>{
  assert.equal(replay([]),null);
  assert.equal(replay([{...base,afterBoard:null}]),null);
});

test('Sprünge zu Rekorden berücksichtigen Neustart, Korrektur und Gleichstand',()=>{
  const correction={...base,correction:true,winner:0,bommerlTo:null,afterBoard:board([23,24],[0,1])};
  const next={...base,bommerlTo:null,afterBoard:board([21,24],[0,1])};
  const game=replay([base,correction,next]);
  assert.equal(game.frames[game.best.frame].label,'Runde 1');
  assert.equal(game.frames[game.streakFrame].label,'Runde 2');
  assert.equal(game.streak,2);
});
