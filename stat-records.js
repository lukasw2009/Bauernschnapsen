/* Statistik-Korrekturen verändern weder gespielte Runden noch Spielstände. */
(function (global) {
  'use strict';
  const clone = value => JSON.parse(JSON.stringify(value));
  const idOf = value => value == null ? '' : String(value).trim();
  const number = value => value == null || typeof value === 'boolean' || String(value).trim() === '' ? NaN : Number(value);
  const correction = r => !r || r.correction || r.type === 'Korrektur' || r.modifierId === 'manual_correction';
  const strings = list => Array.isArray(list) ? list.map(idOf).filter(Boolean) : [];
  function safeRecord(record) {
    if (!record || typeof record !== 'object' || correction(record) || !idOf(record.id) || !String(record.type || '').trim()) return null;
    const first = strings(record.team1), second = strings(record.team2), ids = [...first, ...second];
    if (!first.length || !second.length || ids.length > 4 || new Set(ids).size !== ids.length || ![1, 2].includes(Number(record.winner))) return null;
    const points = number(record.points), actual = number(record.effectivePoints);
    if (!Number.isFinite(points) || points <= 0 || !Number.isFinite(actual) || actual < 0 || actual > points || !Number.isFinite(Date.parse(record.at))) return null;
    const result = { ...clone(record), id: idOf(record.id), team1: first, team2: second, winner: Number(record.winner), points, effectivePoints: actual,
      type: String(record.type).trim().slice(0, 80), profileId: idOf(record.profileId), profileName: String(record.profileName || 'Statistik'),
      players: strings(record.players).length ? strings(record.players) : ids, correction: false };
    ['declarerId', 'fleckerId', 'doubleFleckerId', 'halverId', 'resultPlayerId'].forEach(key => { result[key] = ids.includes(idOf(record[key])) ? idOf(record[key]) : null; });
    if (record.effectivePlayerPoints && typeof record.effectivePlayerPoints === 'object') {
      result.effectivePlayerPoints = {};
      ids.forEach(id => { const value = number(record.effectivePlayerPoints[id]); if (Number.isFinite(value) && value >= 0 && value <= actual) Object.defineProperty(result.effectivePlayerPoints, id, { value, enumerable: true, configurable: true, writable: true }); });
    }
    return result;
  }
  function normalize(input) {
    const state = { added: [], overrides: [], excludedRoundIds: [] }, seen = new Set();
    if (!input || typeof input !== 'object') return state;
    (Array.isArray(input.added) ? input.added : []).forEach(item => {
      const record = safeRecord(item); if (!record || seen.has(record.id)) return;
      seen.add(record.id); state.added.push({ ...record, statsManual: true });
    });
    const sources = new Set();
    (Array.isArray(input.overrides) ? input.overrides : []).forEach(item => {
      const sourceRoundId = idOf(item?.sourceRoundId), record = safeRecord(item?.record);
      if (!sourceRoundId || !record || sources.has(sourceRoundId)) return;
      sources.add(sourceRoundId); state.overrides.push({ sourceRoundId, record: { ...record, id: sourceRoundId } });
    });
    state.excludedRoundIds = [...new Set(strings(input.excludedRoundIds))];
    return state;
  }
  function rows(rounds, input, includeExcluded = false) {
    const state = normalize(input), overrides = new Map(state.overrides.map(item => [item.sourceRoundId, item.record]));
    const excluded = new Set(state.excludedRoundIds), ids = new Set();
    const output = (Array.isArray(rounds) ? rounds : []).filter(r => !correction(r)).map(original => {
      const id = idOf(original.id); ids.add(id);
      const edited = overrides.get(id), record = edited ? { ...clone(edited), id, sessionId: original.sessionId || original.id } : clone(original);
      return { ...record, sourceRoundId: id, statsManual: false,
        statsEditState: excluded.has(id) ? 'excluded' : edited ? 'edited' : 'original' };
    }).filter(record => includeExcluded || record.statsEditState !== 'excluded');
    state.added.forEach(record => { if (!ids.has(record.id)) { output.push({ ...clone(record), statsManual: true, statsEditState: 'manual' }); ids.add(record.id); } });
    return output.sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
  }
  function makeRecord(payload, context = {}) {
    const fail = error => ({ ok: false, error });
    if (!payload || typeof payload !== 'object') return fail('Der Eintrag fehlt.');
    const base = context.base || null, profiles = context.profiles || [], playerIds = new Set((context.players || []).map(p => idOf(p.id)));
    const profileId = idOf(payload.profileId), profile = profiles.find(p => idOf(p.id) === profileId);
    if (!profile && (!base || idOf(base.profileId) !== profileId)) return fail('Bitte ein vorhandenes Regelprofil auswählen.');
    const first = strings(payload.team1), second = strings(payload.team2), ids = [...first, ...second];
    if (!first.length || !second.length || new Set(ids).size !== ids.length || ids.some(id => !playerIds.has(id))) return fail('Jeden beteiligten Spieler genau einer Seite zuordnen.');
    const threePlayer = profile ? Number(profile.players) === 3 && Number(profile.teamSize) === 1 : !!base.threePlayer;
    const expected = profile ? Number(profile.players) : (base.team1.length + base.team2.length), firstSize = profile ? Number(profile.teamSize) : base.team1.length;
    if (ids.length !== expected || first.length !== firstSize) return fail(`Dieses Profil benötigt ${expected} Spieler, davon ${firstSize} auf Seite 1.`);
    const type = String(payload.type || '').trim(), modifierId = idOf(payload.modifierId) || 'base';
    if (!type || type.length > 80 || type === 'Korrektur') return fail('Bitte eine Spielart mit höchstens 80 Zeichen eintragen.');
    const customModifier = profile?.modifiers?.find(m => idOf(m.id) === modifierId);
    const standardNames = { base: 'Normal', half: 'Halbiert', fleck: 'Gefleckt', double: 'Doppelfleck' };
    if (!standardNames[modifierId] && !customModifier && modifierId !== base?.modifierId) return fail('Die gewählte Wertung existiert nicht.');
    const modifier = customModifier?.name || standardNames[modifierId] || base?.modifier || 'Normal';
    const half = modifierId === 'half' || /halb|half/i.test(modifier), doubled = modifierId === 'double' || /doppel.*fleck|double/i.test(modifier), fleck = doubled || modifierId === 'fleck' || /fleck|kontra/i.test(modifier);
    const plain = /^normal$/i.test(type) && modifierId === 'base';
    const actor = key => ids.includes(idOf(payload[key])) ? idOf(payload[key]) : null;
    const declarerId = plain ? null : actor('declarerId'), fleckerId = fleck ? actor('fleckerId') : null,
      doubleFleckerId = doubled ? actor('doubleFleckerId') : null, halverId = half ? actor('halverId') : null;
    if (!plain && !declarerId) return fail('Bitte auswählen, wer die Ansage spielt.');
    if (threePlayer && !plain && first[0] !== declarerId) return fail('Bei drei Spielern muss der Ansager allein auf Seite 1 stehen.');
    if (fleck && (!fleckerId || fleckerId === declarerId)) return fail('Ansager und erster Flecker müssen verschiedene Personen sein.');
    if (doubled && (!doubleFleckerId || [declarerId, fleckerId].includes(doubleFleckerId))) return fail('Für den Doppelfleck drei verschiedene Personen auswählen.');
    if (half && !halverId) return fail('Bitte auswählen, wer halbiert.');
    const points = number(payload.points), effectivePoints = number(payload.effectivePoints), winner = Number(payload.winner);
    if (!Number.isFinite(points) || points <= 0 || points > 1000000) return fail('Der Regelwert muss größer als 0 und höchstens 1.000.000 sein.');
    if (!Number.isFinite(effectivePoints) || effectivePoints < 0 || effectivePoints > points) return fail('Tatsächliche Punkte müssen zwischen 0 und dem Regelwert liegen.');
    if (![1, 2].includes(winner)) return fail('Bitte die Gewinnerseite auswählen.');
    if (!Number.isFinite(Date.parse(payload.at))) return fail('Bitte ein gültiges Datum mit Uhrzeit eintragen.');
    const record = { id: idOf(context.id), sessionId: base?.sessionId || 'stats:' + idOf(context.id),
      at: new Date(payload.at).toISOString(), profileId, profileName: profile?.name || base?.profileName || 'Statistik',
      type, modifierId, modifier, points, effectivePoints, basePoints: Number.isFinite(number(payload.basePoints)) ? number(payload.basePoints) : points,
      team1: first, team2: second, players: ids, threePlayer, winner, declarerId, fleckerId, doubleFleckerId, halverId,
      resultPlayerId: threePlayer && plain ? first[0] : null, roleModelVersion: 2, declarationApplicable: !plain, statsManual: !base || !!base.statsManual };
    if (threePlayer) {
      const winnerIds = winner === 1 ? first : second, map = {};
      for (const id of winnerIds) {
        const value = payload.effectivePlayerPoints && Object.hasOwn(payload.effectivePlayerPoints, id) ? number(payload.effectivePlayerPoints[id]) : effectivePoints;
        if (!Number.isFinite(value) || value < 0 || value > points) return fail('Die einzelnen Gewinnabzüge müssen zwischen 0 und dem Regelwert liegen.');
        Object.defineProperty(map, id, { value, enumerable: true, configurable: true, writable: true });
      }
      if (Math.abs(Math.max(...Object.values(map)) - effectivePoints) > 0.000001) return fail('Die tatsächlichen Rundenpunkte müssen dem höchsten einzelnen Gewinnabzug entsprechen.');
      record.effectivePlayerPoints = map;
    }
    return { ok: true, record };
  }
  global.StatRecords = { normalize, rows, makeRecord };
})(window);
