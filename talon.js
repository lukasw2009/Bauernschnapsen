'use strict';
// Die Regeln dieser Variante gelten nur für das eigene Dreierprofil.
const Talon = (() => {
  const games = [
    ['Normal', 0, 'rufer', 'Die Gegner zählen zusammen. Wer zuerst 66 Augen meldet, gewinnt. Sonst entscheidet der letzte Stich.'],
    ['Bettler', 4, 'alle', 'Keinen einzigen Stich machen. Es gibt keinen Trumpf.'],
    ['Schnapser', 6, 'rufer', 'Erreiche 66 Augen in höchstens vier Stichen. Bis dahin musst du jeden Stich selbst machen.'],
    ['Gang', 9, 'alle', 'Mach alle sechs Stiche ohne Trumpf.'],
    ['Zehnerloch', 10, 'alle', 'Mach alle sechs Stiche ohne Trumpf. Rangfolge von oben nach unten: Zehner, König, Ober, Unter, Sau.'],
    ['Bauernschnapser', 12, 'rufer', 'Mach alle sechs Stiche mit Trumpf.'],
    ['Kontra-Schnapser', 12, 'gegner', 'Der Rufer spielt aus. Du musst ab dem ersten Stich alles stechen und spätestens im vierten Stich 66 Augen erreichen.'],
    ['Farbringerl', 18, 'alle', 'Mit allen fünf Karten einer Nicht-Trumpffarbe alle Stiche ohne Trumpf machen. Eine zusätzliche Sau nach dem Tausch bedeutet sofortigen Sieg.'],
    ['Kontra-Bauernschnapser', 24, 'gegner', 'Der Rufer spielt aus. Du musst mit Trumpf alle sechs Stiche machen.'],
    ['Trumpffarbringerl', 24, 'rufer', 'Mit allen fünf Trümpfen alle Stiche machen. Eine zusätzliche Sau nach dem Tausch bedeutet sofortigen Sieg.']
  ];
  const enabled = p => p.talon === true && p.players === 3 && p.teamSize === 1;
  function preset(id) {
    return {id, name:'Talonschnapsen 3er', talon:true, players:3, teamSize:1,
      scoreMode:'down', limit:24, bommerl:0, normalPoints:[1,2,3],
      modifiers:[
        {id:'fleck',name:'Kontra ×2',operation:'multiply',value:2,rounding:'none'},
        {id:'talonRe',name:'Kontra + Re ×4',operation:'multiply',value:4,rounding:'none'}
      ],
      announcements:games.slice(1).map(([name,points]) => ({name,points,
        allowedModifierIds:points >= 18 ? [] : points === 12 ? ['fleck'] : ['fleck','talonRe']}))};
  }
  function rule(name) {
    const [, , role, text] = games.find(g => g[0] === name) || [];
    return {role, text:text || 'Für diese eigene Ansage gelten eure Hausregeln.'};
  }
  function eligible(name, seats, rufer) {
    const {role} = rule(name);
    return seats.filter(id => role === 'rufer' ? id === rufer : role !== 'gegner' || id !== rufer);
  }
  const get = id => document.getElementById(id);
  function open(p, focus) {
    const dialog = get('talonGuide');
    get('talonGames').replaceChildren(...p.announcements.map(a => {
      const row = document.createElement('div'), title = document.createElement('strong');
      const {role,text} = rule(a.name);
      const who = {rufer:'Nur Rufer',gegner:'Gegen den Rufer',alle:'Alle'}[role];
      title.textContent = [a.name, a.points + ' P.', who].filter(Boolean).join(' · ');
      row.append(title, text);
      return row;
    }));
    get('talonTarget').textContent = p.scoreMode === 'down' ? p.limit+' auf 0' : '0 auf '+p.limit;
    get('talonNormal').hidden = p.normalPoints.join() !== '1,2,3';
    dialog.querySelectorAll('details').forEach(section => section.open = section.id === focus);
    dialog.showModal();
    dialog.scrollTop = 0;
  }
  function setup(p) {
    const button = get('talonSetup');
    button.hidden = !enabled(p);
    button.onclick = () => open(p, 'talonDeal');
  }
  function round(p, name, rufer, solo, modifier) {
    const box = get('talonRound');
    box.hidden = !enabled(p);
    if (box.hidden) return;
    const schnaps = ['Schnapser','Kontra-Schnapser'].includes(name);
    const {role,text} = rule(name);
    const lead = role === 'gegner' ? rufer : solo;
    get('talonLead').textContent = 'Rufer · '+rufer+'   /   Ausspiel · '+lead;
    let hint = text;
    if (name === 'Normal' && p.normalPoints.join() === '1,2,3')
      hint += ' Verlierer mit 33+ Augen → 1 P. Unter 33 → 2 P. Kein Stich → 3 P.';
    if (schnaps) hint += ' 20er und 40er erst ab Stich 2. Beim 4. nur ein 20er, der sofort auf 66 bringt.';
    if (modifier === 'talonRe') hint += ' '+solo+' gibt Re.';
    get('talonHint').textContent = hint;
    get('talonHelp').onclick = () => open(p, schnaps ? 'talonPairs' : name === 'Normal' ? 'talonScore' : 'talonBids');
  }
  return {enabled,preset,eligible,setup,round};
})();
