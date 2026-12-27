'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const totals=require('../player-totals.js');
const {dealerIndex}=require('../highlights.js');
const names=['Lukas','Anna','Max',' ROBIN '];

test('Sonderregel nur für exakten Namen am Tisch und aktivierten Modus',()=>{
  for (const draw of [false,true]) {
    for(let i=0;i<4;i++) {
      assert.equal(dealerIndex(names,'off',i,draw),i);
      assert.equal(dealerIndex(names,'always',i,draw),3);
      assert.notEqual(dealerIndex(names,'never',i,draw),3);
      assert.equal(dealerIndex(['Robinson','Lukas'],'always',1,draw),1);
    }
    assert.equal(dealerIndex(['Robin','Lukas'],'never',0,draw),1);
  }
  assert.equal(dealerIndex(names,'never',3),0);
  assert.equal(dealerIndex(names,'never',2),2);
});

const team={team1:['A','B'],team2:['C','D'],winner:1};
const three={threePlayer:true,players:['A','B','C'],winnerPlayerIds:['A','C']};
function player(id,changes=[],series=[team,three]) {
  const person={id,participations:4,teamOutcomes:4,roundWins:3,roundLosses:1,pointsWon:6,pointsLost:5};
  totals.summarize(series,[{...team,bommerlTo:2,bommerlCount:2}],changes)(person);
  return person;
}
test('Doppel-Bommerl und gemeinsame Dreiersiege nach Spieler',()=>{
  const a=player('A'), c=player('C');
  assert.equal(a.given,2);
  assert.equal(c.taken,2);
  assert.equal(a.seriesWins,2);
  assert.equal(c.seriesWins,1);
  assert.equal(c.seriesLosses,1);
});
test('Persönliche Änderungen wirken nur auf diese Bilanz und weitere Siege zählen weiter',()=>{
  const raw=player('A').originalTotals;
  const delta=totals.difference(raw,{...raw,seriesWins:0,roundLosses:5,taken:3,pointsLost:7.5});
  const changes=[{id:'A',delta}];
  const a=player('A',changes);
  assert.equal(a.participations,8);
  assert.equal(a.taken,3);
  assert.equal(a.pointsLost,7.5);
  assert.equal(a.seriesWins,0);
  assert.equal(player('A',changes,[team,three,team]).seriesWins,1);
  assert.deepEqual(player('B',changes),player('B'));
  assert.deepEqual(a.originalTotals,raw);
  assert.deepEqual(totals.difference(raw,raw),{});
  assert.equal(player('A',changes,[]).seriesWins,0);
});
test('Ungültige Eingaben und unbekannte Spieler aus Backups abfangen',()=>{
  const raw=player('B').originalTotals;
  for (const change of [{taken:1.5},{seriesLosses:-1},{pointsWon:NaN}]) {
    assert.throws(()=>totals.difference(raw,{...raw,...change}));
  }
  const row={id:'A',delta:{seriesWins:-1,taken:1.2,pointsLost:2.5,given:'2',other:4}};
  assert.deepEqual(totals.normalize([row,row,{...row,id:'B'}],[{id:'A'}]),
    [{id:'A',delta:{seriesWins:-1,pointsLost:2.5}}]);
});
