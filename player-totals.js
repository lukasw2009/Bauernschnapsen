'use strict';

const PlayerTotals = (() => {
  const fields = {
    seriesWins:'Partiesiege', seriesLosses:'Niederlagen',
    roundWins:'Rundensiege', roundLosses:'Runden verloren',
    given:'Bommerl verteilt', taken:'Bommerl erhalten',
    pointsWon:'Pluspunkte', pointsLost:'Minuspunkte'
  };
  const keys = Object.keys(fields);
  const decimal = key => key === 'pointsWon' || key === 'pointsLost';
  const rounded = value => Number(value.toFixed(9));
  const valid = (key,n) => Number.isFinite(n) && Math.abs(n)<=Number.MAX_SAFE_INTEGER && (decimal(key) || Number.isInteger(n));
  function normalize(rows,players) {
    const ids = new Set(players.map(p=>p.id));
    const result = [];
    for (const row of Array.isArray(rows) ? rows : []) {
      if (!ids.delete(row?.id)) continue;
      const delta = {};
      for (const key of keys) {
        const n = row.delta?.[key];
        if (n && valid(key,n)) delta[key] = n;
      }
      if (Object.keys(delta).length) result.push({id:row.id,delta});
    }
    return result;
  }

  // Speichere die Abweichung, damit jede weitere Runde ganz normal dazuzählt.
  function difference(base,values) {
    const delta = {};
    for (const key of keys) {
      const n = values[key];
      if (!valid(key,n) || n<0) throw new Error(fields[key]+' prüfen');
      const diff = rounded(n-base[key]);
      if (diff) delta[key]=diff;
    }
    return delta;
  }

  function summarize(series,events,changes) {
    const outcomes = new Map(), offsets = new Map(changes.map(item=>[item.id,item.delta]));
    function entry(id) {
      if (!outcomes.has(id)) outcomes.set(id,{seriesWins:0,seriesLosses:0,given:0,taken:0});
      return outcomes.get(id);
    }
    for (const s of series) {
      const players = s.threePlayer ? s.players : [...s.team1,...s.team2];
      const winners = s.threePlayer ? s.winnerPlayerIds : s.winner===1 ? s.team1 : s.winner===2 ? s.team2 : [];
      if (!winners?.length) continue;
      for (const id of players) entry(id)[winners.includes(id)?'seriesWins':'seriesLosses']++;
    }
    for (const r of events) {
      if (!r.bommerlTo) continue;
      const count = Math.max(1,Number(r.bommerlCount)||1);
      [r.team1,r.team2].forEach((side,i)=>{
        for (const id of side) entry(id)[Number(r.bommerlTo)===i+1?'taken':'given']+=count;
      });
    }
    return person=>{
      const raw = {...entry(person.id),roundWins:person.roundWins,roundLosses:person.roundLosses,
        pointsWon:rounded(person.pointsWon),pointsLost:rounded(person.pointsLost)};
      const delta = offsets.get(person.id);
      const unknown = person.participations-person.teamOutcomes;
      for(const key of keys) person[key]=Math.max(0,rounded(raw[key]+(delta?.[key]||0)));
      person.originalTotals=raw;
      person.adjusted=!!delta;
      person.adjustedPoints=!!(delta?.pointsWon || delta?.pointsLost);
      person.teamOutcomes=person.roundWins+person.roundLosses;
      person.participations=person.teamOutcomes+unknown;
    };
  }

  function bind(getPlayers,save) {
    const $ = id=>document.getElementById(id);
    const modal=$('balanceDialog'), selector=$('balancePlayer'), form=$('balanceForm');
    const inputs = new Map();
    const format = new Intl.NumberFormat('de-AT',{maximumFractionDigits:9});
    let players,person,dirty=false;
    for (const key of keys) {
      const label=document.createElement('label'), input=document.createElement('input');
      input.name=key;
      input.type='text';
      input.inputMode=decimal(key)?'decimal':'numeric';
      input.autocomplete='off';
      input.required=true;
      input.addEventListener('focus',()=>input.select());
      label.append(fields[key],input,document.createElement('small'));
      $('balanceFields').append(label);
      inputs.set(key,input);
    }
    function preview() {
      const values={};
      let firstError;
      for (const [key,input] of inputs) {
        const text=input.value.trim().replace(',','.');
        const n=Number(text);
        const ok=/^\d+(?:\.\d{1,9})?$/.test(text)&&valid(key,n);
        input.setAttribute('aria-invalid',String(!ok));
        if(!ok) firstError??=key;
        values[key]=n;
      }
      const games=values.seriesWins+values.seriesLosses;
      $('balanceRate').textContent=!firstError&&games ? Math.round(values.seriesWins/games*100)+' %':'—';
      $('balanceNet').textContent=firstError?'—':format.format(values.pointsWon-values.pointsLost);
      $('balanceError').textContent=firstError?fields[firstError]+' – '+(decimal(firstError)?'positive Zahl oder 0 eingeben.':'ganze Zahl ab 0 eingeben.'):'';
      return {firstError,values};
    }
    function load(id) {
      person=players.find(p=>p.id===id)||players[0];
      selector.value=person.id;
      dirty=false;
      for (const [key,input] of inputs) {
        input.value=String(person[key]).replace('.',',');
        input.nextElementSibling.textContent='Erfasst '+format.format(person.originalTotals[key]);
      }
      $('balanceReset').disabled=!person.adjusted;
      preview();
    }
    function open(id) {
      players=getPlayers();
      if (!players.length) return alert('Lege zuerst unter „Mehr“ einen Spieler an.');
      selector.replaceChildren(...players.map(p=>new Option(p.name+(p.archived?' (archiviert)':''),p.id)));
      load(id);
      modal.showModal();
      modal.scrollTop=0;
    }
    const discard=()=>!dirty||confirm('Ungespeicherte Änderungen verwerfen?');
    selector.onchange=()=>{if(discard())load(selector.value);else selector.value=person.id};
    $('balanceFields').oninput=()=>{dirty=true;preview()};
    $('balanceCancel').onclick=()=>{if(discard())modal.close()};
    modal.oncancel=e=>{if(!discard())e.preventDefault()};
    window.addEventListener('beforeunload',event=>{
      if(modal.open&&dirty){event.preventDefault();event.returnValue=''}
    });
    function commit(delta) {
      if (!save(person.id,delta)) {
        $('balanceError').textContent='Speichern fehlgeschlagen. Deine Eingaben bleiben offen.';
        return;
      }
      dirty=false;
      modal.close();
    }
    form.onsubmit=e=>{
      e.preventDefault();
      const {firstError,values}=preview();
      if (firstError) return inputs.get(firstError).focus();
      commit(difference(person.originalTotals,values));
    };
    $('balanceReset').onclick=()=>{
      if(confirm('Die persönliche Korrektur von '+person.name+' entfernen und wieder die erfassten Werte verwenden?'))commit({});
    };
    document.addEventListener('click',event=>{
      const button=event.target.closest('[data-edit-balance]');
      if(button)open(button.dataset.editBalance);
    });
  }
  return {normalize,difference,summarize,bind};
})();
if (typeof module!=='undefined') module.exports=PlayerTotals;
