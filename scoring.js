'use strict';

// Ein gemeinsamer Rechenweg für Vorschau, Spielstand und Verlauf.
// Die Punkte im Dreierspiel folgen der Sitzreihenfolge, sonst der Teamnummer.
function projectRound(board, profile, seats, declarer, winner, points) {
  const {limit, scoreMode, bommerl} = profile;
  const down = scoreMode === 'down';
  const three = profile.players === 3 && profile.teamSize === 1;
  const next = {...board, points: [...board.points], bommerl: [...board.bommerl]};
  const credited = three
    ? seats.map(id => (id === declarer) === (winner === 1))
    : [winner === 1, winner === 2];
  next.points = next.points.map((value, i) => {
    if (!credited[i]) return value;
    const updated = down ? Math.max(0, value - points) : Math.min(limit, value + points);
    return Number(updated.toFixed(9));
  });
  const reached = {...next, points: [...next.points], bommerl: [...next.bommerl]};
  const result = {reached, after: next, seriesWinner: null, seriesWinnerIds: [],
    bommerlTo: null, bommerlCount: 0, doubleBommerl: false};
  const atGoal = i => next.points[i] === (down ? 0 : limit);
  if (three) {
    result.seriesWinnerIds = seats.filter((_, i) => credited[i] && atGoal(i));
    next.over = result.seriesWinnerIds.length > 0;
  } else if (atGoal(winner - 1)) {
    const loser = 2 - winner;
    if (bommerl > 0) {
      result.bommerlTo = loser + 1;
      result.doubleBommerl = down && board.points[loser] === limit;
      result.bommerlCount = Math.min(result.doubleBommerl ? 2 : 1, bommerl - next.bommerl[loser]);
      next.bommerl[loser] += result.bommerlCount;
    }
    if (!bommerl || next.bommerl[loser] >= bommerl) {
      result.seriesWinner = winner;
      next.over = true;
    } else {
      next.points.fill(down ? limit : 0);
    }
  }
  next.dealerId = seats[(seats.indexOf(board.dealerId) + 1) % seats.length];
  return result;
}

if (typeof module !== 'undefined') module.exports = projectRound;
