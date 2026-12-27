'use strict';

// Nur gespeicherte Spielstände verwenden. Keine Berechnung aus heutigen Regelprofilen.
function buildReplay({rows, result, pname, roundPoints, isCorrection, fmt}) {
  const first = rows[0], last = rows.at(-1);
  if (!first) return null;
  const three = first.threePlayer;
  const seats = three ? first.players : [first.team1, first.team2];
  if (!seats || seats.length !== (three ? 3 : 2)) return null;
  const names = three ? seats.map(pname) : seats.map(ids => ids.map(pname).join(' + '));
  const order = row => three ? seats.map(id => row.players?.indexOf(id)) : [0,1];
  function points(row, board) {
    const values = order(row).map(i => board?.points?.[i]);
    return values.every(Number.isFinite) ? values : null;
  }
  const start = points(first, first.beforeBoard);
  const frames = [];
  if (start) frames.push({label:'Start', scores:start, title:'Ausgangsstand', detail:first.profileName});
  const runs = names.map(() => 0);
  let count = 0, best = null, streak = 0, streakFrame = 0;
  const leaders = new Set();
  for (const row of rows) {
    const scores = points(row, row.afterBoard);
    if (!scores) return null;
    const correction = isCorrection(row);
    const winners = row.winner === 1 ? row.team1 : row.winner === 2 ? row.team2 : [];
    const amount = roundPoints(row);
    const value = fmt(amount) + (amount === 1 ? ' Punkt' : ' Punkte');
    const game = [row.type, row.modifier && row.modifier !== 'Normal' ? row.modifier : ''].filter(Boolean).join(' · ');
    const winnerName = winners.map(pname).join(' + ');
    const detail = [];
    if (!correction) {
      count++;
      if (winnerName && (!best || amount > best.amount)) best = {amount, value, game, winnerName, frame:frames.length};
      names.forEach((name, i) => {
        const won = three ? winners.includes(seats[i]) : row.winner === i + 1;
        runs[i] = won ? runs[i] + 1 : 0;
        if (runs[i] > streak) {
          streak = runs[i];
          streakFrame = frames.length;
          leaders.clear();
        }
        if (runs[i] && runs[i] === streak) leaders.add(i);
      });
      if (winnerName) detail.push(winnerName);
      if (row.dealerId) detail.push('Geber ' + pname(row.dealerId));
    } else {
      const target = three ? row.correctionPlayerId && pname(row.correctionPlayerId) : names[row.correctionSide - 1];
      if (target) detail.push(target);
      if (Number.isFinite(row.correctionDelta)) detail.push((row.correctionDelta > 0 ? '+' : '') + fmt(row.correctionDelta));
    }
    const label = correction ? 'Korrektur' : 'Runde ' + count;
    if (row.bommerlTo) detail.push((row.bommerlCount > 1 ? 'Doppel-Bommerl' : 'Bommerl') + ' für ' + names[row.bommerlTo - 1]);
    const reached = points(row, row.reachedBoard);
    const reset = row.bommerlTo && reached && reached.some((n,i) => n !== scores[i]);
    frames.push({label, scores:reset ? reached : scores, title:correction ? 'Punktekorrektur' : game + ' · ' + value, detail:detail.join(' · ')});
    if (reset) frames.push({label:'Neustart', scores, title:'Neuer Durchgang', detail:'Bommerl ' + row.afterBoard.bommerl.map(fmt).join(' : ')});
  }
  const champions = names.map((_,i) => three ? !!result?.winnerPlayerIds?.includes(seats[i]) : result?.winner === i + 1);
  const winner = names.filter((_,i) => champions[i]).join(' + ');
  const bombs = !three && last.afterBoard.bommerl?.some(n=>n>0) ? last.afterBoard.bommerl.join(' : ') : '';
  return {frames, names, count, winner, champions, bombs, best, streak, streakFrame, leaders:[...leaders].map(i=>names[i]),
    profile:first.profileName, playerCount:three?3:first.team1.length+first.team2.length, date:last.at, fmt};
}

// Die Regel wird nur beim Ziehen und beim Fortsetzen aufgerufen.
function dealerIndex(names, mode, candidate, draw = false) {
  const robin = names.findIndex(name => name.trim().toLowerCase() === 'robin');
  if (robin < 0 || names.length < 2) return candidate;
  if (mode === 'always') return robin;
  if (mode !== 'never' || candidate !== robin) return candidate;
  if (!draw) return (robin + 1) % names.length;
  const other = Math.floor(Math.random() * (names.length - 1));
  return other < robin ? other : other + 1;
}

if (typeof module !== 'undefined') { module.exports = buildReplay; module.exports.dealerIndex = dealerIndex; }
if (typeof window !== 'undefined') window.Highlights = (() => {
  const $ = id => document.getElementById(id);
  const colors = ['#ffcf24','#b4d2ff','#ff9687'];
  const ink = '#19171a', cream = '#fffaf0';
  const dialog = $('replayDialog');
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  let replay, step, interval, posterUrl, generation = 0;
  document.querySelectorAll('[data-dismiss]').forEach(button => {
    button.onclick = () => button.closest('dialog').close();
  });

  function bindRule(read, save) {
    let taps=0, lastTap=0, mode;
    const modal=$('dealerRule');
    const choices=[...$('dealerModes').children];
    function select(value) {
      mode=value;
      choices.forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.mode===mode)));
      $('ruleHint').textContent=mode==='never' ? 'Wäre Robin nach der Pause dran, übernimmt der nächste Sitzplatz.' :
        mode==='always' ? 'Robin übernimmt bei jeder Ziehung und nach jeder Pause.' :
        'Freie Ziehung und gespeicherter Geber nach der Pause.';
    }
    $('brandMark').onclick=()=>{
      const now=performance.now();
      taps=now-lastTap<750 ? taps+1 : 1;
      lastTap=now;
      if(taps!==5)return;
      taps=0;
      select(read());
      modal.showModal();
    };
    choices.forEach(button=>button.onclick=()=>select(button.dataset.mode));
    $('saveDealerRule').onclick=()=>{
      if(save(mode))modal.close();
      else $('ruleHint').textContent='Speichern fehlgeschlagen. Die vorige Einstellung bleibt aktiv.';
    };
  }
  function draw(names, apply, mode='off') {
    const drawDialog = $('drawDialog'), cards = $('drawCards');
    let pick = null;
    const deck = names.map((_,i) => i);
    for (let i=deck.length-1;i>0;i--) {
      const j = Math.floor(Math.random()*(i+1));
      [deck[i],deck[j]]=[deck[j],deck[i]];
    }
    $('drawStatus').textContent = 'Zieh eine verdeckte Karte.';
    $('useDealer').classList.add('hidden');
    cards.replaceChildren(...deck.map((id,i) => {
      const button = document.createElement('button');
      button.type='button';
      button.setAttribute('aria-label','Karte ' + (i+1));
      button.onclick=()=>{
        if (pick !== null) return;
        pick = dealerIndex(names,mode,id,true);
        const other = deck.indexOf(pick);
        [deck[i],deck[other]]=[deck[other],deck[i]];
        [...cards.children].forEach((card,j)=>{
          card.disabled=true;
          card.textContent=names[deck[j]];
          card.removeAttribute('aria-label');
          card.classList.toggle('picked',i===j);
        });
        $('drawStatus').textContent = names[pick] + ' gibt zuerst!';
        $('useDealer').classList.remove('hidden');
        $('useDealer').focus({preventScroll:true});
      };
      return button;
    }));
    $('useDealer').onclick=()=>{
      if (pick === null) return;
      drawDialog.close();
      apply(pick);
    };
    drawDialog.showModal();
  }

  // Kartenfarben und Papierstreifen werden nur nach einem bestätigten Sieg ausgelöst.
  function celebrate() {
    if (reduced()) return;
    document.getElementById('victoryRain')?.remove();
    const canvas = document.createElement('canvas');
    canvas.id = 'victoryRain';
    canvas.setAttribute('aria-hidden','true');
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const width=canvas.width=innerWidth, height=canvas.height=innerHeight;
    document.body.append(canvas);
    const pieces = Array.from({length:80},(_,i) => ({
      side:i%2, dx:width*(.12+Math.random()*.54), dy:height*(.45+Math.random()*.92),
      spin:Math.random()*12-6, delay:Math.random()*.23, size:6+Math.random()*8,
      color:[colors[0],'#ec322b','#4275ef','#ff9ecb',cream][i%5]
    }));
    const start=performance.now();
    function paint(now) {
      const elapsed=(now-start)/1000;
      if (elapsed>2.25 || !canvas.isConnected || reduced()) {canvas.remove();return}
      ctx.clearRect(0,0,width,height);
      ctx.globalAlpha=Math.min(1,(2.25-elapsed)*2);
      pieces.forEach((p,i)=>{
        const t=elapsed-p.delay;
        if(t<0)return;
        ctx.save();
        ctx.translate(p.side ? width-p.dx*t : p.dx*t, height*.46-p.dy*t+height*.81*t*t);
        ctx.rotate(t*p.spin);
        ctx.fillStyle=p.color;
        if (i%4===0) {
          ctx.font='bold 22px serif';
          ctx.fillText(i%8===0?'♥':'♠',0,0);
        } else ctx.fillRect(0,0,p.size,p.size*.55*Math.cos(t*9));
        ctx.restore();
      });
      requestAnimationFrame(paint);
    }
    requestAnimationFrame(paint);
  }

  function buildChart() {
    const {frames,names}=replay;
    const top=frames.reduce((max,f)=>Math.max(max,...f.scores),1);
    const x=i=>12+326*i/Math.max(1,frames.length-1);
    const y=n=>96-82*Math.max(0,n)/top;
    // Nur Zahlen und feste Farben kommen ins SVG, Namen bleiben Textknoten.
    const paths=names.map((_,i)=>{
      const coords=frames.map((f,j)=>x(j)+','+y(f.scores[i])).join(' ');
      return '<polyline points="'+coords+'" stroke="'+colors[i]+'" fill="none" stroke-width="3.5" stroke-linejoin="round"/>';
    });
    $('trend').innerHTML='<path d="M12 14H338 M12 55H338 M12 96H338" stroke="#fff4" stroke-dasharray="4 5"/>'+paths.join('')+
      '<line id="playhead" y1="4" y2="106" stroke="white" stroke-width="2"/>'+
      names.map((_,i)=>'<circle r="5" stroke="#19171a" stroke-width="2" fill="'+colors[i]+'"/>').join('');
    $('frameScores').replaceChildren(...names.map((name,i)=>{
      const column=document.createElement('div'), label=document.createElement('span');
      label.textContent=name;
      column.style.background=colors[i];
      column.append(label,document.createElement('strong'));
      return column;
    }));
    replay.position = i=>{
      const head=$('playhead');
      head.setAttribute('x1',x(i));head.setAttribute('x2',x(i));
      $('trend').querySelectorAll('circle').forEach((dot,j)=>{
        dot.setAttribute('cx',x(i));dot.setAttribute('cy',y(frames[i].scores[j]));
      });
    };
  }
  function line(parent,title,detail) {
    const label=document.createElement('strong'), text=document.createElement('span');
    label.textContent=title;text.textContent=detail||'';
    parent.replaceChildren(label,text);
  }
  function showFrame(i) {
    step=i;
    const frame=replay.frames[i];
    $('frameLabel').textContent=frame.label;
    $('frameSlider').value=i;
    $('frameSlider').setAttribute('aria-valuetext',frame.label);
    $('frameScores').querySelectorAll('strong').forEach((node,j)=>node.textContent=replay.fmt(frame.scores[j]));
    replay.position(i);
    line($('frameInfo'),frame.title,frame.detail);
    $('prevFrame').disabled=i===0;
    $('nextFrame').disabled=i===replay.frames.length-1;
    if ($('nextFrame').disabled) pause();
  }
  function pause() {
    clearInterval(interval);interval=null;
    $('playFrames').textContent='Abspielen';
  }
  $('playFrames').onclick=()=>{
    if (interval) return pause();
    if (step===replay.frames.length-1) showFrame(0);
    $('playFrames').textContent='Pause';
    interval=setInterval(()=>showFrame(step+1),1500);
  };
  $('prevFrame').onclick=()=>{pause();showFrame(step-1)};
  $('nextFrame').onclick=()=>{pause();showFrame(step+1)};
  $('frameSlider').oninput=e=>{pause();showFrame(Number(e.target.value))};
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
  function resetPoster() {
    generation++;
    if (posterUrl) URL.revokeObjectURL(posterUrl);
    posterUrl=null;
    $('posterPreview').removeAttribute('src');
    $('sharePoster').onclick=null;
    $('sharePoster').classList.add('hidden');
    $('downloadPoster').disabled=true;
  }
  dialog.onclose=()=>{pause();resetPoster();replay=null};
  function showPosterView(visible) {
    $('posterView').classList.toggle('hidden',!visible);
    $('replayView').classList.toggle('hidden',visible);
    $('replayTitle').textContent=visible ? (replay.winner?'Siegerkarte':'Spielstand') : 'Partie-Replay';
    dialog.scrollTop=0;
  }
  function open(input) {
    replay=buildReplay(input);
    if (!replay) return alert('Für diese Partie fehlen gespeicherte Punktestände.');
    const {best,streak,leaders,frames}=replay;
    const plays=$('bestPlays');
    plays.replaceChildren();
    function highlight(title,text,index) {
      const card=document.createElement('button');
      card.type='button';
      line(card,title,text);
      const jump=document.createElement('strong');
      jump.textContent=frames[index].label+' →';
      card.append(jump);
      card.onclick=()=>{
        pause();
        showFrame(index);
        dialog.scrollTop=0;
        $('frameSlider').focus({preventScroll:true});
      };
      plays.append(card);
    }
    if (best) highlight('Höchster Wert',best.winnerName+' · '+best.game+' · '+best.value,best.frame);
    if (streak>=2) highlight('Längste Serie',leaders.join(' / ')+' · '+streak+' Siege in Folge',replay.streakFrame);
    $('frameSlider').max=frames.length-1;
    $('playFrames').disabled=frames.length===1;
    $('makePoster').textContent=replay.winner?'Siegerkarte erstellen':'Aktuellen Stand als Bild';
    buildChart();showFrame(frames.length-1);
    showPosterView(false);
    dialog.showModal();
    if (input.poster) makePoster();
  }

  // Die Karte zeigt immer den letzten gespeicherten Stand, auch während eines Replays.
  function renderPoster(game) {
    const {winner,names,frames,champions,bombs,count,best,date,profile,fmt,streak}=game;
    const canvas=document.createElement('canvas');
    canvas.width=1080;canvas.height=1350;
    const c=canvas.getContext('2d');
    const red='#ff483a', gold=colors[0];
    function block(x,y,w,h,fill,r=0,border=false) {
      c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=fill;c.fill();
      if(border){c.lineWidth=6;c.strokeStyle=ink;c.stroke()}
    }
    function text(t,x,y,size,max,color=ink,display=false,align='left') {
      c.font=display ? size+'px Anton, sans-serif' : '850 '+size+'px DM, sans-serif';
      c.fillStyle=color;c.textAlign=align;c.textBaseline='middle';
      c.fillText(String(t),x,y,max);
    }
    block(0,0,1080,1350,cream);
    block(0,0,1080,115,ink);
    text('BAUERNSCHNAPSEN',55,59,57,700,cream,true);
    const stamp=new Date(date);
    if (Number.isFinite(+stamp)) text(stamp.toLocaleDateString('de-AT'),1025,60,35,300,gold,false,'right');
    c.save();
    c.beginPath();c.rect(0,115,1080,496);c.clip();
    block(0,115,1080,496,gold);
    c.fillStyle='#ffe66d';
    for(let i=0;i<20;i++){
      const a=i*Math.PI/10;
      c.beginPath();c.moveTo(820,460);
      for(const theta of [a,a+.15]) c.lineTo(820+1100*Math.cos(theta),460+1100*Math.sin(theta));
      c.fill();
    }
    c.save();c.translate(65,235);c.rotate(-.07);c.transform(1,0,-.16,1,0,0);
    c.font='155px Anton, sans-serif';c.textAlign='left';c.lineJoin='round';
    const headlines=winner?['PARTIE','GEWONNEN!']:['SPIEL','STAND'];
    headlines.forEach((word,i)=>{
      const y=30+168*i;
      c.strokeStyle=ink;c.lineWidth=20;
      c.strokeText(word,9,y+12,568);c.strokeText(word,0,y,568);
      c.fillStyle=i?red:cream;c.fillText(word,0,y,568);
    });
    c.restore();
    c.drawImage(document.querySelector('.king'),610,132,516,516);
    c.restore();
    block(0,604,1080,7,ink);
    text(profile||'Spielzettel',54,664,35,680);
    text(count+(count===1?' Runde':' Runden'),1026,664,36,275,ink,false,'right');
    const scores=frames.at(-1).scores;
    const rowHeight=names.length===2?164:106;
    names.forEach((name,i)=>{
      const y=712+i*(rowHeight+15);
      block(62,y+8,966,rowHeight,ink,23);
      block(54,y,966,rowHeight,colors[i],23,true);
      if (champions[i]) {
        c.save();c.translate(80,y+rowHeight/2-34);
        const crown=new Path2D('M0 10 23 30 42 0 61 30 84 10 74 53 10 53Z M10 59H74V68H10Z');
        c.fillStyle=ink;c.fill(crown);c.restore();
      }
      const x=champions[i]?191:88;
      text(name,x,y+rowHeight/2,53,800-x);
      text(fmt(scores[i]),982,y+rowHeight/2,77,165,ink,true,'right');
    });
    block(0,1115,1080,235,ink);
    text(bombs?'BOMMERL':streak>1?'LÄNGSTE SERIE':'SPIELER',52,1178,32,390,gold);
    text(bombs||(streak>1?streak+' in Folge':game.playerCount),52,1260,62,356,cream,true);
    block(439,1162,3,140,'#fffaf055');
    text(best?'HÖCHSTER WERT':'PARTIE',480,1178,32,550,gold);
    text(best ? best.game+' · '+best.value : 'Ohne Wertung',480,1258,47,545,cream,true);
    return canvas;
  }

  async function makePoster() {
    pause();resetPoster();showPosterView(true);
    const token=generation;
    const status=$('posterStatus'), preview=$('posterPreview');
    preview.hidden=true;
    status.textContent='Karte wird gezeichnet …';
    try {
      await Promise.all([document.fonts.load('48px Anton'),document.fonts.load('850 36px DM'),document.querySelector('.king').decode()]);
      if (generation!==token) return;
      const canvas=renderPoster(replay);
      const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
      if (generation!==token) return;
      if (!blob) throw Error();
      preview.src=posterUrl=URL.createObjectURL(blob);
      preview.hidden=false;
      preview.alt=(replay.winner?'Gewonnen · '+replay.winner+'. ':'')+
        replay.names.map((name,i)=>name+' '+replay.fmt(replay.frames.at(-1).scores[i])).join(', ');
      $('downloadPoster').disabled=false;
      status.textContent='Die Karte enthält die Namen am Tisch.';
      const file=new File([blob],'Bauernschnapsen.png',{type:'image/png'});
      if (navigator.share && navigator.canShare?.({files:[file]})) {
        $('sharePoster').classList.remove('hidden');
        $('sharePoster').onclick=async()=>{
          try {await navigator.share({files:[file]})}
          catch(error) {
            if(error.name!=='AbortError'&&generation===token)status.textContent='Teilen nicht möglich. Sichere die Karte als PNG.';
          }
        };
      }
    } catch {
      if(generation===token) status.textContent=posterUrl ? 'Du kannst die Karte als PNG sichern.' : 'Bild konnte nicht erstellt werden. Öffne das Replay und versuche es erneut.';
    }
  }
  $('posterBack').onclick=()=>{resetPoster();showPosterView(false)};
  $('makePoster').onclick=makePoster;
  $('downloadPoster').onclick=()=>{
    if(!posterUrl)return;
    const link=document.createElement('a');
    link.href=posterUrl;link.download='Bauernschnapsen.png';
    document.body.append(link);link.click();link.remove();
  };
  return {draw,open,celebrate,bindRule,dealerIndex};
})();
