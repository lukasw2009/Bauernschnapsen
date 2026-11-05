/* Oberfläche für Statistik-Korrekturen. Alle Änderungen gehen ausschließlich über den App-Adapter. */
(function (global) {
  'use strict';
  let api = null, snapshot = null, dialog = null, opener = null;
  let draft = null, editingId = null, dirty = false, mode = 'list', busy = false;
  let search = '', status = 'all', visibleCount = 50, notice = '', bound = false;
  const standard = { base: 'Normal', half: 'Halbiert', fleck: 'Gefleckt', double: 'Doppelfleck' };
  const labels = { original: 'Gespielte Runde', edited: 'Statistik korrigiert', excluded: 'Auswertung entfernt', manual: 'Manuell ergänzt' };
  const roleFields = ['declarerId', 'fleckerId', 'doubleFleckerId', 'halverId'];
  const roleIds = { declarerId: 'statsEditorDeclarer', fleckerId: 'statsEditorFlecker', doubleFleckerId: 'statsEditorDoubleFlecker', halverId: 'statsEditorHalver' };
  const esc = value => String(value == null ? '' : value).replace(/[&<>"']/g, value => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[value]));
  const clone = value => JSON.parse(JSON.stringify(value));
  const byId = id => global.document.getElementById(id);
  const number = value => value == null || String(value).trim() === '' ? NaN : Number(value);
  const fmt = value => new Intl.NumberFormat('de-AT', { maximumFractionDigits: 3 }).format(Number(value) || 0);
  const refresh = () => { if (api && typeof api.getState === 'function') snapshot = api.getState(); return snapshot || { rows: [], players: [], profiles: [], ui: {} }; };
  const rows = () => Array.isArray(snapshot?.rows) ? snapshot.rows : [];
  const playerName = id => snapshot?.players?.find(player => String(player.id) === String(id))?.name || 'Unbekannter Spieler';
  function actual(row) { try { return Number(api.roundPoints(row)) || 0; } catch { return Number(row.effectivePoints ?? row.points) || 0; } }
  function localDate(value) {
    const date = new Date(value || Date.now());
    return Number.isFinite(date.getTime()) ? new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 19) : '';
  }
  function profile() { return snapshot?.profiles?.find(item => String(item.id) === String(draft?.profileId)) || null; }
  function shape() {
    const selected = profile();
    const three = selected ? Number(selected.players) === 3 && Number(selected.teamSize) === 1 : !!draft?.threePlayer;
    const count = selected ? Number(selected.players) : Number(draft?.expectedPlayers || 4);
    const first = selected ? Number(selected.teamSize) : Number(draft?.firstSize || (three ? 1 : 2));
    return { three, count, first };
  }
  function modifiers() {
    const options = new Map(Object.entries(standard).map(([id, name]) => [id, { id, name }]));
    (profile()?.modifiers || []).forEach(item => options.set(String(item.id), item));
    if (draft?.modifierId && !options.has(draft.modifierId)) options.set(draft.modifierId, { id: draft.modifierId, name: draft.modifierName || 'Bisherige Wertung' });
    return Array.from(options.values());
  }
  function roleState() {
    const modifier = modifiers().find(item => String(item.id) === String(draft?.modifierId));
    const id = draft?.modifierId || 'base', name = modifier?.name || standard[id] || '';
    const half = id === 'half' || /halb|half/i.test(name);
    const doubled = id === 'double' || /doppel.*fleck|double/i.test(name);
    const fleck = doubled || id === 'fleck' || /fleck|kontra/i.test(name);
    return { plain: /^normal$/i.test(String(draft?.type || '').trim()) && id === 'base', half, doubled, fleck };
  }
  function participantIds() { return [...(draft?.team1 || []), ...(draft?.team2 || [])].filter(Boolean); }
  function winnerIds() { return Number(draft?.winner) === 1 ? (draft?.team1 || []).filter(Boolean) : (draft?.team2 || []).filter(Boolean); }
  function seedWinnerValues(row) {
    draft.playerValues = draft.playerValues || {};
    winnerIds().forEach(id => {
      if (Object.hasOwn(draft.playerValues, id)) return;
      let value = Number(draft.effectivePoints);
      if (row && typeof api.playerPoints === 'function') { try { value = api.playerPoints(row, id); } catch {} }
      draft.playerValues[id] = String(value);
    });
  }
  function newDraft(row) {
    refresh();
    editingId = row ? String(row.id) : null;
    const selected = row ? snapshot.profiles.find(item => String(item.id) === String(row.profileId)) :
      snapshot.profiles.find(item => String(item.id) === String(snapshot.activeProfileId)) || snapshot.profiles[0];
    const first = selected ? Number(selected.teamSize) : (row?.team1?.length || 2);
    const count = selected ? Number(selected.players) : ((row?.team1?.length || 0) + (row?.team2?.length || 0) || 4);
    const points = row ? Number(row.points) : Number(selected?.normalPoints?.[0] || 1);
    draft = { atInput: localDate(row?.at), originalAt: row?.at || null, originalAtInput: localDate(row?.at),
      profileId: String(row?.profileId || selected?.id || ''), profileName: row?.profileName || selected?.name || '',
      type: row?.type || 'Normal', modifierId: String(row?.modifierId || 'base'), modifierName: row?.modifier || 'Normal',
      basePoints: String(row?.basePoints ?? points), points: String(points), effectivePoints: String(row ? actual(row) : points),
      team1: row ? [...row.team1] : Array(first).fill(''), team2: row ? [...row.team2] : Array(Math.max(1, count - first)).fill(''),
      expectedPlayers: count, firstSize: first, threePlayer: selected ? count === 3 && first === 1 : !!row?.threePlayer,
      winner: String(row?.winner || 1), playerValues: {}, actualEdited: !!row, nominalEdited: false, baseEdited: false };
    roleFields.forEach(key => { draft[key] = row?.[key] ? String(row[key]) : ''; });
    if (row?.effectivePlayerPoints) draft.playerValues = clone(row.effectivePlayerPoints);
    syncThreeCaller(); seedWinnerValues(row); dirty = false;
  }
  function syncThreeCaller() { if (shape().three) draft.declarerId = roleState().plain ? '' : (draft.team1[0] || ''); }
  function createPayload(source) {
    const item = source || draft; if (!item) return null;
    const date = new Date(item.atInput), selected = snapshot?.profiles?.find(entry => String(entry.id) === String(item.profileId));
    const threePlayer = selected ? Number(selected.players) === 3 && Number(selected.teamSize) === 1 : !!item.threePlayer;
    const payload = { at: item.originalAt && item.atInput === item.originalAtInput ? item.originalAt : Number.isFinite(date.getTime()) ? date.toISOString() : '',
      profileId: item.profileId, type: String(item.type || '').trim(), modifierId: item.modifierId,
      basePoints: number(item.basePoints), points: number(item.points), effectivePoints: number(item.effectivePoints),
      team1: [...item.team1], team2: [...item.team2], threePlayer, winner: Number(item.winner) };
    roleFields.forEach(key => { payload[key] = item[key] || null; });
    if (threePlayer) {
      payload.effectivePlayerPoints = {};
      (payload.winner === 1 ? payload.team1 : payload.team2).filter(Boolean).forEach(id => {
        Object.defineProperty(payload.effectivePlayerPoints, id, { value: number(item.playerValues[id]), enumerable: true, configurable: true, writable: true });
      });
    }
    return payload;
  }
  function options(players, selected, disabledIds = []) {
    const items = players.map(player => `<option value="${esc(player.id)}" ${String(player.id) === String(selected) ? 'selected' : ''} ${disabledIds.includes(String(player.id)) && String(player.id) !== String(selected) ? 'disabled' : ''}>${esc(player.name)}${player.archived ? ' · archiviert' : ''}</option>`);
    if (selected && !players.some(player => String(player.id) === String(selected))) items.unshift(`<option value="${esc(selected)}" selected>Unbekannter Spieler – bitte zuordnen</option>`);
    return '<option value="">Bitte auswählen</option>' + items.join('');
  }
  function field(id, label, control, hint = '') {
    return `<div class="statsEditorField"><label for="${id}">${label}</label>${control}<small id="${id}Error" class="statsEditorFieldError"></small>${hint ? `<small class="statsEditorHint">${hint}</small>` : ''}</div>`;
  }
  function input(id, key, type = 'text', extra = '') {
    return `<input id="${id}" data-draft="${key}" type="${type}" value="${esc(draft[key])}" aria-describedby="${id}Error" ${extra}>`;
  }
  function setError(message, focus = false) {
    const box = byId('statsEditorError'); if (!box) return;
    box.textContent = message || ''; box.hidden = !message;
    if (focus && message) box.focus({ preventScroll: false });
  }
  function clearFieldError(element) {
    element.removeAttribute('aria-invalid');
    const error = byId(element.id + 'Error'); if (error) error.textContent = '';
  }
  function showErrors(errors) {
    dialog.querySelectorAll('[aria-invalid]').forEach(clearFieldError);
    errors.forEach(error => {
      const element = byId(error.id); if (element) { element.setAttribute('aria-invalid', 'true'); const text = byId(error.id + 'Error'); if (text) text.textContent = error.message; }
    });
    setError(errors[0].message);
    (byId(errors[0].id) || byId('statsEditorError')).focus();
  }
  function validate() {
    const errors = [], payload = createPayload(), configuration = shape(), roles = roleState();
    const add = (id, message) => errors.push({ id, message });
    if (!payload.at) add('statsEditorDate', 'Bitte Datum und Uhrzeit vollständig eintragen.');
    if (!payload.profileId) add('statsEditorProfile', 'Bitte ein Regelprofil auswählen.');
    if (!payload.type || payload.type.length > 80 || payload.type === 'Korrektur') add('statsEditorType', 'Bitte eine Spielart mit höchstens 80 Zeichen eintragen.');
    const ids = participantIds(), seen = new Set();
    ['team1', 'team2'].forEach((key, side) => draft[key].forEach((id, index) => {
      const control = `statsEditorTeam${side + 1}_${index}`;
      if (!id) add(control, 'Bitte einen Spieler auswählen.');
      else if (seen.has(id)) add(control, 'Jeden Spieler nur einmal einer Seite zuordnen.');
      else seen.add(id);
    }));
    if (ids.length !== configuration.count || draft.team1.length !== configuration.first) add('statsEditorProfile', 'Die Spieleranzahl passt nicht zum Regelprofil.');
    if (!Number.isFinite(payload.basePoints) || payload.basePoints <= 0) add('statsEditorBasePoints', 'Der Grundwert muss größer als 0 sein.');
    if (!Number.isFinite(payload.points) || payload.points <= 0 || payload.points > 1000000) add('statsEditorPoints', 'Der Regelwert muss größer als 0 und höchstens 1.000.000 sein.');
    if (!Number.isFinite(payload.effectivePoints) || payload.effectivePoints < 0 || payload.effectivePoints > payload.points) add('statsEditorEffectivePoints', 'Tatsächliche Punkte müssen zwischen 0 und dem Regelwert liegen.');
    if (!roles.plain && !ids.includes(draft.declarerId)) add('statsEditorDeclarer', 'Bitte den Ansager auswählen.');
    if (roles.fleck && (!ids.includes(draft.fleckerId) || draft.fleckerId === draft.declarerId)) add('statsEditorFlecker', 'Für den ersten Fleck eine andere beteiligte Person auswählen.');
    if (roles.doubled && (!ids.includes(draft.doubleFleckerId) || [draft.declarerId, draft.fleckerId].includes(draft.doubleFleckerId))) add('statsEditorDoubleFlecker', 'Ansager, erster Flecker und Doppelflecker müssen drei verschiedene Personen sein.');
    if (roles.half && !ids.includes(draft.halverId)) add('statsEditorHalver', 'Bitte auswählen, wer halbiert.');
    if (configuration.three) {
      winnerIds().forEach(id => {
        const value = number(draft.playerValues[id]);
        if (!Number.isFinite(value) || value < 0 || value > payload.points) add('statsEditorEffectivePoints', 'Jeden einzelnen Gewinnabzug zwischen 0 und dem Regelwert eintragen.');
      });
      const values = Object.values(payload.effectivePlayerPoints);
      if (values.length && values.every(Number.isFinite) && Math.abs(Math.max(...values) - payload.effectivePoints) > 0.000001) add('statsEditorEffectivePoints', 'Tatsächliche Rundenpunkte müssen dem höchsten einzelnen Gewinnabzug entsprechen.');
    }
    return errors;
  }
  function renderRoleFields() {
    const container = byId('statsEditorRoles'); if (!container) return;
    const roles = roleState(), ids = participantIds();
    const players = (snapshot.players || []).filter(player => ids.includes(String(player.id)));
    const definitions = [['declarerId', 'Wer spielt die Ansage?', !roles.plain], ['fleckerId', 'Wer fleckt zuerst?', roles.fleck], ['doubleFleckerId', 'Wer setzt den Doppelfleck?', roles.doubled], ['halverId', 'Wer halbiert?', roles.half]];
    container.innerHTML = definitions.map(([key, title, show]) => {
      const id = roleIds[key], disabled = key === 'declarerId' && shape().three;
      const forbidden = key === 'fleckerId' ? [draft.declarerId] : key === 'doubleFleckerId' ? [draft.declarerId, draft.fleckerId] : [];
      return `<div ${show ? '' : 'hidden'}>${field(id, title, `<select id="${id}" data-draft="${key}" aria-describedby="${id}Error" ${disabled ? 'disabled' : ''}>${options(players, draft[key], forbidden)}</select>`, disabled ? 'Ansager ist der ausgewählte Einzelspieler auf Seite 1.' : '')}</div>`;
    }).join('') + (roles.plain ? '<p class="statsEditorHint">Normales Grundspiel hat keinen Ansager und keine persönlichen Rollenpunkte.</p>' : '');
  }
  function renderWinnerFields() {
    const winner = byId('statsEditorWinner'); if (winner) {
      const first = draft.team1.filter(Boolean).map(playerName).join(' + ') || 'Seite 1';
      const second = draft.team2.filter(Boolean).map(playerName).join(' + ') || 'Seite 2';
      winner.innerHTML = `<option value="1" ${draft.winner === '1' ? 'selected' : ''}>${esc(first)} gewinnt</option><option value="2" ${draft.winner === '2' ? 'selected' : ''}>${esc(second)} gewinnt</option>`;
    }
    const container = byId('statsEditorIndividualPoints'); if (!container) return;
    container.hidden = !shape().three;
    if (!shape().three) return;
    seedWinnerValues();
    container.innerHTML = `<h3>Gewinnabzüge bei drei Spielern</h3><p class="statsEditorHint">Je Gewinner die tatsächlich abgezogenen Punkte eintragen. Der höchste Einzelwert ist der tatsächliche Rundenwert.</p><div class="statsEditorGrid">${winnerIds().map((id, index) => field('statsEditorIndividual_' + index, esc(playerName(id)), `<input id="statsEditorIndividual_${index}" type="number" inputmode="decimal" min="0" step="any" data-effective-player="${esc(id)}" value="${esc(draft.playerValues[id])}">`)).join('')}</div>`;
  }
  function preview() {
    const container = byId('statsEditorPreview'); if (!container || !draft) return;
    const payload = createPayload(), modifier = modifiers().find(item => String(item.id) === draft.modifierId);
    payload.modifier = modifier?.name || standard[draft.modifierId] || '';
    payload.players = [...payload.team1, ...payload.team2]; payload.roleModelVersion = 2;
    payload.declarationApplicable = !roleState().plain;
    const roles = [['declarations', 'declarerId', 'Ansage'], ['flecks', 'fleckerId', 'Erster Fleck'], ['doubleFlecks', 'doubleFleckerId', 'Doppelfleck'], ['halves', 'halverId', 'Halbiert']];
    const lines = [];
    if (typeof global.AnnouncementStats?.roleOutcome === 'function') roles.forEach(([role, key, title]) => {
      if (!payload[key]) return;
      try { const outcome = global.AnnouncementStats.roleOutcome(payload, role, payload[key]); if (outcome?.known) lines.push(`${title}: ${playerName(payload[key])} ${outcome.signedPoints >= 0 ? '+' : '−'}${fmt(Math.abs(outcome.signedPoints))}`); } catch {}
    });
    container.textContent = lines.length ? lines.join(' · ') : `Regelwert ${fmt(payload.points)} · tatsächlich ${fmt(payload.effectivePoints)} Punkte${roleState().plain ? ' · ohne persönliche Rollenpunkte' : ''}`;
  }
  function renderForm() {
    const content = byId('statsEditorContent'), currentProfile = profile(), configuration = shape();
    const profiles = [...(snapshot.profiles || [])];
    if (!profiles.some(item => String(item.id) === draft.profileId)) profiles.unshift({ id: draft.profileId, name: draft.profileName || 'Bisheriges Regelprofil' });
    const types = [...new Set(['Normal', ...(currentProfile?.announcements || []).map(item => item.name), ...rows().map(row => row.type)])].filter(Boolean);
    const slots = (key, side) => draft[key].map((selected, index) => {
      const id = `statsEditorTeam${side}_${index}`, others = participantIds().filter(value => value !== selected);
      const title = configuration.three ? side === 1 ? 'Einzelspieler / Ansager' : `Gegenspieler ${index + 1}` : `Seite ${side} · Spieler ${index + 1}`;
      return field(id, title, `<select id="${id}" data-team="${key}" data-slot="${index}" aria-describedby="${id}Error">${options(snapshot.players || [], selected, others)}</select>`);
    }).join('');
    content.innerHTML = `<form id="statsEditorForm" novalidate><div class="statsEditorFormBody"><h3>${editingId ? 'Statistik-Eintrag bearbeiten' : 'Historische Runde hinzufügen'}</h3><p class="statsEditorHint">Es wird nur die Statistik geändert. Aufgezeichnete Spielstände, Geber, Bommerl und Partieresultate bleiben erhalten.</p>
      <div class="statsEditorGrid">${field('statsEditorDate', 'Datum und Uhrzeit', input('statsEditorDate', 'atInput', 'datetime-local', 'step="1"'))}${field('statsEditorProfile', 'Regelprofil', `<select id="statsEditorProfile" data-draft="profileId">${profiles.map(item => `<option value="${esc(item.id)}" ${String(item.id) === draft.profileId ? 'selected' : ''}>${esc(item.name)}</option>`).join('')}</select>`)}
      ${field('statsEditorType', 'Spielart', input('statsEditorType', 'type', 'text', 'maxlength="80" list="statsEditorTypeOptions" autocomplete="off"') + `<datalist id="statsEditorTypeOptions">${types.map(type => `<option value="${esc(type)}"></option>`).join('')}</datalist>`)}
      ${field('statsEditorModifier', 'Wertung', `<select id="statsEditorModifier" data-draft="modifierId">${modifiers().map(item => `<option value="${esc(item.id)}" ${String(item.id) === draft.modifierId ? 'selected' : ''}>${esc(item.name)}</option>`).join('')}</select>`)}</div>
      <fieldset class="statsEditorSection"><legend>Beteiligte Spieler</legend><div class="statsEditorGrid">${slots('team1', 1)}${slots('team2', 2)}</div><p class="statsEditorHint">Jede Person genau einmal auswählen. Weitere Namen unter Mehr → Spieler anlegen.</p></fieldset>
      <div class="statsEditorGrid">${field('statsEditorWinner', 'Wer gewinnt die Runde?', '<select id="statsEditorWinner" data-draft="winner"></select>')}</div>
      <fieldset class="statsEditorSection"><legend>Persönliche Rollen</legend><div id="statsEditorRoles" class="statsEditorGrid"></div><p class="statsEditorHint">Halbierer wird gegen die Ansage gewertet. Ist dieselbe Person Ansager und Halbierer, hat die Ansage in der Gesamtbilanz Vorrang.</p></fieldset>
      <fieldset class="statsEditorSection"><legend>Punkte dieser Runde</legend><div class="statsEditorGrid">${field('statsEditorBasePoints', 'Grundwert vor der Wertung', input('statsEditorBasePoints', 'basePoints', 'number', 'min="0.001" step="any" inputmode="decimal"'))}${field('statsEditorPoints', 'Regelwert inklusive Wertung', input('statsEditorPoints', 'points', 'number', 'min="0.001" max="1000000" step="any" inputmode="decimal"'))}${field('statsEditorEffectivePoints', 'Tatsächlich gewertete Punkte', input('statsEditorEffectivePoints', 'effectivePoints', 'number', 'min="0" step="any" inputmode="decimal"'), 'Bei Zielbegrenzung kann dieser Betrag kleiner sein als der Regelwert.')}</div><div id="statsEditorIndividualPoints"></div></fieldset>
      <div id="statsEditorPreview" class="statsEditorPreview" aria-live="polite"></div></div>
      <div class="statsEditorFormFooter"><button id="statsEditorCancel" type="button" class="btn secondary">Zurück zur Liste</button><button id="statsEditorSave" type="submit" class="btn good">Eintrag speichern</button></div></form>`;
    renderRoleFields(); renderWinnerFields(); preview(); setError('');
  }
  function filteredRows() {
    const query = search.trim().toLocaleLowerCase('de');
    return rows().filter(row => {
      const state = row.statsEditState || (row.statsManual ? 'manual' : 'original');
      if (status === 'included' && state === 'excluded') return false;
      if (!['all', 'included'].includes(status) && state !== status) return false;
      const text = [row.type, row.modifier, row.profileName, ...(row.team1 || []).map(playerName), ...(row.team2 || []).map(playerName), new Date(row.at).toLocaleDateString('de-AT')].join(' ').toLocaleLowerCase('de');
      return !query || text.includes(query);
    });
  }
  function renderList() {
    refresh(); const list = byId('statsEditorList'); if (!list) return;
    const filtered = filteredRows();
    byId('statsEditorListCount').textContent = `${filtered.length} ${filtered.length === 1 ? 'Eintrag' : 'Einträge'}${filtered.length > visibleCount ? ` · ${visibleCount} angezeigt` : ''}`;
    list.innerHTML = filtered.slice(0, visibleCount).map(row => {
      const state = row.statsEditState || (row.statsManual ? 'manual' : 'original');
      const action = (key, label, danger = false) => `<button type="button" class="btn ${danger ? 'danger' : 'secondary'}" data-stats-action="${key}" data-id="${esc(row.id)}" aria-label="${esc(row.type)} vom ${esc(new Date(row.at).toLocaleDateString('de-AT'))}: ${label}">${label}</button>`;
      const controls = state === 'excluded' ? action('restore', 'Wiederaufnehmen') + action('reset', 'Original wiederherstellen') : action('edit', 'Bearbeiten') + (row.statsManual ? action('delete', 'Löschen', true) : action('exclude', 'Auswertung entfernen')) + (state === 'edited' ? action('reset', 'Original wiederherstellen') : '');
      const meta = [['declarerId', 'Ansage'], ['fleckerId', 'Fleck'], ['doubleFleckerId', 'Doppelfleck'], ['halverId', 'Halbiert']].filter(([key]) => row[key]).map(([key, label]) => `${label}: ${playerName(row[key])}`).join(' · ');
      return `<article class="statsEditorRow${state === 'excluded' ? ' isExcluded' : ''}" data-stats-row="${esc(row.id)}"><div class="statsEditorRowHead"><strong>${esc(row.type)} · ${esc(row.modifier || standard[row.modifierId] || 'Normal')}</strong><span class="statsEditorBadge">${labels[state] || labels.original}</span></div><p>${esc([...(row.team1 || []).map(playerName)].join(' + '))} <span class="statsEditorVs">gegen</span> ${esc([...(row.team2 || []).map(playerName)].join(' + '))}</p><p class="statsEditorHint">${esc(new Date(row.at).toLocaleString('de-AT'))} · ${esc(row.profileName || snapshot.profiles.find(item => String(item.id) === String(row.profileId))?.name || 'Bisheriges Regelprofil')}<br>${fmt(actual(row))} tatsächliche Punkte · Regelwert ${fmt(row.points)} · Seite ${row.winner} gewinnt${meta ? '<br>' + esc(meta) : ''}</p><div class="statsEditorRowActions">${controls}</div></article>`;
    }).join('') || '<div class="statsEditorEmpty">Keine Einträge gefunden. Suche oder Statusfilter anpassen oder eine historische Runde hinzufügen.</div>';
    byId('statsEditorMore').hidden = filtered.length <= visibleCount;
    const message = byId('statsEditorNotice'); message.textContent = notice; message.hidden = !notice;
  }
  function listMode() {
    mode = 'list'; draft = null; editingId = null; dirty = false; setError('');
    byId('statsEditorContent').innerHTML = `<div class="statsEditorListBody"><div class="statsEditorListToolbar"><div><h3>Statistik-Einträge</h3><p class="statsEditorHint">Alle Einträge, unabhängig vom aktuellen Statistikfilter.</p></div><button id="statsEditorAdd" type="button" class="btn good">+ Eintrag hinzufügen</button></div><div class="statsEditorGrid">${field('statsEditorSearch', 'Einträge suchen', `<input id="statsEditorSearch" type="search" value="${esc(search)}" placeholder="Spielart, Spieler oder Datum">`)}${field('statsEditorStatus', 'Status', `<select id="statsEditorStatus">${[['all', 'Alle Einträge'], ['included', 'In Auswertung'], ['excluded', 'Auswertung entfernt'], ['edited', 'Korrigierte Einträge'], ['manual', 'Manuell ergänzt']].map(([value, label]) => `<option value="${value}" ${status === value ? 'selected' : ''}>${label}</option>`).join('')}</select>`)}</div><p id="statsEditorNotice" class="statsEditorNotice" role="status" aria-live="polite" hidden></p><p id="statsEditorListCount" class="statsEditorHint" aria-live="polite"></p><div id="statsEditorList"></div><button id="statsEditorMore" class="btn secondary" type="button" hidden>Weitere 50 Einträge anzeigen</button></div>`;
    renderList();
  }
  function discard() { return !dirty || global.confirm('Ungespeicherte Eingaben verwerfen?'); }
  function close() { if (!discard()) return false; dirty = false; dialog?.close(); return true; }
  function ensureDialog() {
    if (dialog) return dialog;
    dialog = global.document.createElement('dialog'); dialog.id = 'statsEditorDialog'; dialog.className = 'statsEditorDialog'; dialog.setAttribute('aria-labelledby', 'statsEditorTitle');
    dialog.innerHTML = `<div class="statsEditorDialogHead"><div><span class="statsEditorEyebrow">DATEN PFLEGEN</span><h2 id="statsEditorTitle">Statistik bearbeiten</h2></div><button id="statsEditorClose" type="button" class="statsEditorClose" aria-label="Statistikbearbeitung schließen">×</button></div><div class="statsEditorScopeNote">Nur Statistik: Spielstände und Partieresultate bleiben erhalten. Entfernte gespielte Runden lassen sich wiederaufnehmen.</div><div id="statsEditorError" class="statsEditorError" role="alert" aria-live="assertive" tabindex="-1" hidden></div><div id="statsEditorContent"></div>`;
    dialog.addEventListener('cancel', event => { event.preventDefault(); close(); });
    dialog.addEventListener('keydown', event => {
      if (event.key !== 'Tab' || event.ctrlKey || event.metaKey || event.altKey || !dialog.open) return;
      const controls = Array.from(dialog.querySelectorAll('button,input,select,textarea,a[href],summary,[tabindex]')).filter(element =>
        !element.disabled && element.tabIndex >= 0 && element.type !== 'hidden' &&
        !element.closest('[hidden],.hidden,[inert]') && element.getClientRects().length > 0 &&
        global.getComputedStyle(element).visibility !== 'hidden');
      if (!controls.length) { event.preventDefault(); return; }
      const first = controls[0], last = controls[controls.length - 1], current = global.document.activeElement;
      if (event.shiftKey && (current === first || !controls.includes(current))) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && (current === last || !controls.includes(current))) { event.preventDefault(); first.focus(); }
    }, true);
    dialog.addEventListener('close', () => { dirty = false; mode = 'list'; draft = null; const target = opener?.isConnected ? opener : byId('statsEditorOpen'); target?.focus({ preventScroll: true }); opener = null; });
    dialog.addEventListener('click', click);
    dialog.addEventListener('input', inputEvent);
    dialog.addEventListener('change', changeEvent);
    dialog.addEventListener('submit', saveForm);
    global.document.body.appendChild(dialog); return dialog;
  }
  function open(id) {
    refresh(); ensureDialog();
    if (dialog.open && mode === 'form' && !discard()) return false;
    if (!dialog.open) opener = global.document.activeElement;
    if (id) {
      const row = rows().find(item => String(item.id) === String(id));
      if (!row || row.statsEditState === 'excluded') return false;
      mode = 'form'; newDraft(row); renderForm();
    } else listMode();
    if (!dialog.open) dialog.showModal();
    (byId(id ? 'statsEditorDate' : 'statsEditorAdd') || byId('statsEditorClose')).focus({ preventScroll: true }); return true;
  }
  function add() { if (!discard()) return; mode = 'form'; newDraft(null); renderForm(); byId('statsEditorDate').focus({ preventScroll: true }); }
  function adjustedActual(value) {
    const old = number(draft.effectivePoints); draft.effectivePoints = String(value);
    Object.keys(draft.playerValues).forEach(id => { if (number(draft.playerValues[id]) === old) draft.playerValues[id] = String(value); });
    dialog?.querySelectorAll('[data-effective-player]').forEach(input => { input.value = draft.playerValues[input.getAttribute('data-effective-player')]; });
  }
  function recalculate() {
    if (draft.nominalEdited) return;
    const base = number(draft.basePoints), modifier = modifiers().find(item => String(item.id) === draft.modifierId);
    let value = base;
    if (draft.modifierId !== 'base') {
      const factor = modifier?.value ?? ({ half: 0.5, fleck: 2, double: 4 }[draft.modifierId] ?? 1);
      value = modifier?.operation === 'add' ? base + Number(factor) : base * Number(factor);
      const rounding = modifier?.rounding || (draft.modifierId === 'half' ? 'ceil' : 'none');
      value = rounding === 'ceil' ? Math.ceil(value) : rounding === 'floor' ? Math.floor(value) : rounding === 'round' ? Math.round(value) : Math.round(value * 1000) / 1000;
    }
    if (!Number.isFinite(value)) return;
    draft.points = String(value); if (!draft.actualEdited) adjustedActual(value);
    if (byId('statsEditorPoints')) byId('statsEditorPoints').value = draft.points;
    if (byId('statsEditorEffectivePoints')) byId('statsEditorEffectivePoints').value = draft.effectivePoints;
  }
  function applyKnownTypeValue() {
    const announcement = (profile()?.announcements || []).find(item => String(item.name).toLocaleLowerCase('de') === String(draft.type).trim().toLocaleLowerCase('de'));
    const base = /^normal$/i.test(String(draft.type).trim()) ? profile()?.normalPoints?.[0] : announcement?.points;
    if (!Number.isFinite(Number(base)) || Number(base) <= 0) return false;
    draft.basePoints = String(base); draft.baseEdited = false; draft.nominalEdited = false;
    if (byId('statsEditorBasePoints')) byId('statsEditorBasePoints').value = draft.basePoints;
    recalculate(); return true;
  }
  function inputEvent(event) {
    const element = event.target;
    if (element.id === 'statsEditorSearch') { search = element.value; visibleCount = 50; renderList(); return; }
    if (mode !== 'form') return;
    clearFieldError(element);
    if (element.hasAttribute('data-effective-player')) {
      draft.playerValues[element.getAttribute('data-effective-player')] = element.value;
      const values = winnerIds().map(id => number(draft.playerValues[id]));
      if (values.length && values.every(Number.isFinite)) { draft.effectivePoints = String(Math.max(...values)); byId('statsEditorEffectivePoints').value = draft.effectivePoints; }
      draft.actualEdited = true; dirty = true; preview(); return;
    }
    const key = element.dataset.draft; if (!key) return;
    if (element.tagName === 'SELECT') return;
    if (key === 'effectivePoints') { adjustedActual(element.value); draft.actualEdited = true; }
    else draft[key] = element.value;
    if (key === 'points') {
      draft.nominalEdited = true;
      if (!draft.actualEdited && Number.isFinite(number(element.value)) && number(element.value) > 0) { adjustedActual(element.value); byId('statsEditorEffectivePoints').value = draft.effectivePoints; }
    }
    if (key === 'basePoints') { draft.baseEdited = true; recalculate(); }
    if (key === 'type') { syncThreeCaller(); renderRoleFields(); }
    dirty = true; preview();
  }
  function changeEvent(event) {
    const element = event.target;
    if (element.id === 'statsEditorStatus') { status = element.value; visibleCount = 50; renderList(); return; }
    if (mode !== 'form') return;
    if (element.id === 'statsEditorType') {
      draft.type = element.value;
      applyKnownTypeValue();
      renderWinnerFields(); preview(); return;
    }
    if (element.dataset.team) {
      draft[element.dataset.team][Number(element.dataset.slot)] = element.value; dirty = true; syncThreeCaller();
      dialog.querySelectorAll('[data-team]').forEach(select => { const current = draft[select.dataset.team][Number(select.dataset.slot)]; select.innerHTML = options(snapshot.players || [], current, participantIds().filter(id => id !== current)); });
      renderRoleFields(); renderWinnerFields(); preview(); return;
    }
    const key = element.dataset.draft; if (!key || element.tagName !== 'SELECT') return;
    draft[key] = element.value; dirty = true;
    if (key === 'profileId') {
      const configuration = shape(), selected = participantIds();
      draft.team1 = Array.from({ length: configuration.first }, (_, index) => selected[index] || '');
      draft.team2 = Array.from({ length: configuration.count - configuration.first }, (_, index) => selected[index + configuration.first] || '');
      draft.threePlayer = configuration.three; draft.expectedPlayers = configuration.count; draft.firstSize = configuration.first;
      applyKnownTypeValue(); syncThreeCaller(); renderForm(); byId('statsEditorProfile').focus({ preventScroll: true }); return;
    }
    if (key === 'modifierId') { draft.nominalEdited = false; recalculate(); syncThreeCaller(); renderRoleFields(); renderWinnerFields(); }
    else if (key === 'winner') renderWinnerFields();
    else if (roleFields.includes(key)) { const focusId = element.id; renderRoleFields(); byId(focusId)?.focus({ preventScroll: true }); }
    preview();
  }
  function commit(action) {
    if (busy) return { ok: false, error: 'Bitte den laufenden Speichervorgang abwarten.' };
    busy = true;
    try { const result = api.commit(action); return result && typeof result === 'object' ? result : { ok: false, error: 'Speichern wurde nicht bestätigt.' }; }
    catch { return { ok: false, error: 'Speichern fehlgeschlagen. Deine Eingabe bleibt erhalten.' }; }
    finally { busy = false; }
  }
  function saveForm(event) {
    if (event.target.id !== 'statsEditorForm') return;
    event.preventDefault(); if (busy) return;
    const errors = validate(); if (errors.length) { showErrors(errors); return; }
    const result = commit({ type: 'save', id: editingId, record: createPayload() });
    if (!result.ok) { setError(result.error || 'Die Änderung konnte nicht gespeichert werden.', true); return; }
    notice = 'Eintrag gespeichert. Deine Statistikfilter bleiben erhalten; manuelle Einträge gehören zu keiner laufenden Partie.';
    listMode(); byId('statsEditorAdd').focus({ preventScroll: true }); render();
  }
  function action(type, id) {
    const row = rows().find(item => String(item.id) === String(id)); if (!row) { setError('Dieser Eintrag existiert nicht mehr.', true); return; }
    if (type === 'edit') { open(id); return; }
    if (type === 'delete' && !global.confirm('Diesen manuell ergänzten Statistik-Eintrag endgültig löschen?')) return;
    if (type === 'reset' && !global.confirm('Originalrunde in der Statistik wiederherstellen? Statistik-Korrekturen werden verworfen und die Runde wird wieder ausgewertet.')) return;
    const result = commit({ type, id });
    if (!result.ok) { setError(result.error || 'Die Änderung konnte nicht gespeichert werden.', true); return; }
    notice = { exclude: 'Eintrag aus der Auswertung entfernt. Unter Status → Auswertung entfernt lässt er sich wiederaufnehmen.', restore: 'Eintrag wieder in die Auswertung aufgenommen.', reset: 'Originalrunde wiederhergestellt und in die Auswertung aufgenommen.', delete: 'Manueller Eintrag gelöscht.' }[type] || 'Gespeichert.';
    setError(''); renderList();
    const card = Array.from(dialog.querySelectorAll('[data-stats-row]')).find(item => item.dataset.statsRow === String(id));
    (card?.querySelector('button') || byId('statsEditorAdd')).focus({ preventScroll: true }); render();
  }
  function click(event) {
    if (event.target.closest('#statsEditorClose')) { close(); return; }
    if (event.target.closest('#statsEditorCancel')) { if (discard()) { listMode(); byId('statsEditorAdd').focus(); } return; }
    if (event.target.closest('#statsEditorAdd')) { add(); return; }
    if (event.target.closest('#statsEditorMore')) { visibleCount += 50; renderList(); return; }
    const button = event.target.closest('[data-stats-action]'); if (button) action(button.dataset.statsAction, button.dataset.id);
  }
  function bind() {
    if (bound) return; bound = true;
    global.document.addEventListener('click', event => {
      if (event.target.closest('#statsEditorOpen')) open();
      if (event.target.closest('#applyUpdate') && dirty && dialog?.open) { event.preventDefault(); event.stopImmediatePropagation(); setError('Bitte deinen Entwurf zuerst speichern oder verwerfen. Danach kannst du die App aktualisieren.', true); }
    }, true);
    global.addEventListener('beforeunload', event => { if (dirty && dialog?.open) { event.preventDefault(); event.returnValue = ''; } });
  }
  function render(input) {
    if (!api) return; if (input) snapshot = input; refresh(); bind();
    const mount = byId('statsEditor'); if (!mount) return;
    const excluded = rows().filter(row => row.statsEditState === 'excluded').length;
    const summary = `${rows().length} Einträge · ${excluded} aus der Auswertung entfernt`;
    if (!byId('statsEditorOpen')) mount.innerHTML = `<div class="statsEditorEntry"><div><strong>Statistik-Einträge pflegen</strong><p id="statsEditorSummary" class="small"></p></div><button id="statsEditorOpen" class="btn secondary" type="button" aria-haspopup="dialog" aria-controls="statsEditorDialog">Einträge bearbeiten</button></div>`;
    byId('statsEditorSummary').textContent = summary;
    if (dialog?.open && mode === 'list') renderList();
  }
  function init(adapter) { api = adapter; render(); }
  global.StatsEditor = { init, render, open, createPayload };
})(window);
