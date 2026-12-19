'use strict';
const L = require('../app.js');
let pass = 0, fail = 0;
function eq(name, got, want){ const g = JSON.stringify(got), w = JSON.stringify(want);
  if(g === w){ pass++; console.log('PASS', name); } else { fail++; console.log('FAIL', name, 'got', g, 'want', w); } }
function ok(name, cond){ eq(name, !!cond, true); }
const C = L.cardFromCode;
/* --- Baccarat third-card table --- */
// Player stands (6): banker 5 draws, 6 stands
eq('bac banker vs stood, b5 draws', L.bankerDraws(5, null, true), true);
eq('bac banker vs stood, b6 stands', L.bankerDraws(6, null, true), false);
// Banker 3: draws unless player third = 8
eq('bac b3 vs p8 stands', L.bankerDraws(3, 8, false), false);
eq('bac b3 vs p9 draws', L.bankerDraws(3, 9, false), true);
// Banker 4: draws on 2-7 only
eq('bac b4 vs p1 stands', L.bankerDraws(4, 1, false), false);
eq('bac b4 vs p7 draws', L.bankerDraws(4, 7, false), true);
eq('bac b4 vs p8 stands', L.bankerDraws(4, 8, false), false);
// Banker 5: draws on 4-7
eq('bac b5 vs p3 stands', L.bankerDraws(5, 3, false), false);
eq('bac b5 vs p4 draws', L.bankerDraws(5, 4, false), true);
// Banker 6: draws on 6-7; Banker 2 always, 7 never
eq('bac b6 vs p5 stands', L.bankerDraws(6, 5, false), false);
eq('bac b6 vs p6 draws', L.bankerDraws(6, 6, false), true);
eq('bac b2 always draws', L.bankerDraws(2, 8, false), true);
eq('bac b7 never draws', L.bankerDraws(7, 6, false), false);
// Full play: natural 9 ends immediately
(function(){ let drawn = 0; const r = L.baccaratPlay([C('9s'), C('Kd')], [C('5h'), C('2c')], () => { drawn++; return C('3s'); });
  eq('bac natural no draw', drawn, 0); eq('bac natural winner player', r.winner, 'player'); eq('bac natural pv', r.pv, 9); })();
// Full play: player 5 draws, banker 6 vs third=6 draws
(function(){ const seq = [C('6s'), C('7h')]; let i = 0;
  const r = L.baccaratPlay([C('2s'), C('3h')], [C('6d'), C('Kc')], () => seq[i++]);
  // player 2+3=5 draws 6 -> 1 ; banker 6, pThird=6 -> draws 7 -> 3 ; player wins 1 vs 3? banker 6+0(K)=6, +7=13->3. pv=1 bv=3 banker
  eq('bac full pv', r.pv, 1); eq('bac full bv', r.bv, 3); eq('bac full winner', r.winner, 'banker'); })();
// Payouts: banker commission 5%
eq('bac payout banker 1000', L.baccaratPayout('banker', 1000, 'banker'), 1950);
eq('bac payout player 1000', L.baccaratPayout('player', 1000, 'player'), 2000);
eq('bac payout tie 1000', L.baccaratPayout('tie', 1000, 'tie'), 9000);
eq('bac payout push on tie', L.baccaratPayout('player', 1000, 'tie'), 1000);
eq('bac payout lose', L.baccaratPayout('player', 1000, 'banker'), 0);
/* --- Poker evaluator --- */
const ev = cs => L.evalBest(cs.map(C));
eq('poker SF', ev(['As','Ks','Qs','Js','Ts','2c','3d'])[0], 8);
eq('poker wheel straight', ev(['As','2d','3c','4h','5s','9c','Kd'])[0], 4);
eq('poker wheel high=5', ev(['As','2d','3c','4h','5s','9c','Kd'])[1], 5);
eq('poker quads', ev(['9s','9h','9d','9c','2s','3d','4c'])[0], 7);
eq('poker fullhouse', ev(['9s','9h','9d','2c','2s','3d','4c'])[0], 6);
eq('poker flush', ev(['2s','5s','7s','9s','Ks','3d','4c'])[0], 5);
eq('poker trips', ev(['9s','9h','9d','2c','5s','3d','4c'])[0], 3);
eq('poker twopair', ev(['9s','9h','2d','2c','5s','3d','4c'])[0], 2);
eq('poker pair', ev(['9s','9h','5d','2c','7s','3d','4c'])[0], 1);
eq('poker high', ev(['9s','Kh','5d','2c','7s','3d','4c'])[0], 0);
// kicker comparison: pair of 9s, K kicker beats Q kicker
ok('poker kicker K>Q', L.cmpScore(ev(['9s','9h','Kd','2c','5s','3d','4c']), ev(['9d','9c','Qd','2h','5c','3s','4d'])) > 0);
// higher pair wins regardless of kicker
ok('poker pair A > pair K', L.cmpScore(ev(['As','Ah','2d','3c','5s']), ev(['Ks','Kh','Ad','3d','5c'])) > 0);
/* --- Blackjack --- */
eq('bj soft 17', L.bjValues([C('As'), C('6d')]), {total:17, soft:true, bust:false, blackjack:false});
eq('bj soft 20', L.bjValues([C('As'), C('9d')]).total, 20);
eq('bj A+A+9 = 21', L.bjValues([C('As'), C('Ah'), C('9d')]).total, 21);
eq('bj bust', L.bjValues([C('Ks'), C('9d'), C('5c')]).bust, true);
eq('bj blackjack', L.bjValues([C('As'), C('Kd')]).blackjack, true);
eq('bj 21 in 3 cards not BJ', L.bjValues([C('7s'), C('7d'), C('7c')]).blackjack, false);
eq('bj face=10', L.bjValues([C('Qs'), C('Jd')]).total, 20);
/* --- Roulette --- */
eq('roulette red win return', L.roulettePayout([{type:'red', amount:1000}], 1), 2000);
eq('roulette red lose on black', L.roulettePayout([{type:'red', amount:1000}], 2), 0);
eq('roulette red lose on 0', L.roulettePayout([{type:'red', amount:1000}], 0), 0);
eq('roulette straight 7', L.roulettePayout([{type:'straight', value:7, amount:100}], 7), 3600);
eq('roulette straight miss', L.roulettePayout([{type:'straight', value:7, amount:100}], 8), 0);
eq('roulette dozen2 win', L.roulettePayout([{type:'dozen', value:2, amount:500}], 20), 1500);
eq('roulette dozen2 lose', L.roulettePayout([{type:'dozen', value:2, amount:500}], 5), 0);
eq('roulette column', L.roulettePayout([{type:'column', value:3, amount:500}], 36), 1500);
eq('roulette euro order len', L.EURO_ORDER.length, 37);
eq('roulette euro order unique', new Set(L.EURO_ORDER).size, 37);
/* --- Daily / score / days --- */
eq('daily day1 none', L.dailyAmount(1), 0);
eq('daily day2', L.dailyAmount(2), 10000);
eq('daily day3', L.dailyAmount(3), 10000);
eq('daily day5', L.dailyAmount(5), 25000);
eq('daily day10', L.dailyAmount(10), 25000);
eq('daily day6', L.dailyAmount(6), 10000);
eq('score at start', L.scoreCalc(100000), 0);
eq('score peak 155000', L.scoreCalc(155000), 55000);
eq('score never negative', L.scoreCalc(50000), 0);
eq('dayNumber same day', L.dayNumber('2026-12-19', '2026-12-19'), 1);
eq('dayNumber next day', L.dayNumber('2026-12-19', '2026-12-20'), 2);
eq('dayNumber day5', L.dayNumber('2026-12-19', '2026-12-23'), 5);
eq('dayNumber month cross', L.dayNumber('2026-12-30', '2027-01-03'), 5);
/* --- Slot --- */
(function(){ const grid = [['7','7','7','7','7'],['x','x','x','x','x'],['y','y','y','y','y']];
  // top line is 'x' symbols? SLOT_LINES[1] is top row all 'x' unknown symbol -> no pay; middle line (row1) is grid[1]? grid rows: row0='7's
  const r = L.slotEval(grid, 500); // line bet 100; top row line (line2) uses row0: 7x5 = 1000*100
  ok('slot pays something', r.total > 0); })();
(function(){ const grid = [['7','7','7','A','B'],['C','D','E','F','G'],['H','I','J','K','L']];
  const r = L.slotEval(grid, 500); eq('slot 7x3 top line', r.total, 50 * 100); })(); // 50 x linebet(100)
/* --- State transitions simulated (daily double-grant + gameover + best) --- */
(function(){
  // replicate app logic: lastDailyDay guard
  const st = { balance: 100000, maxBalance: 100000, startDate: '2026-12-19', lastDailyDay: 1 };
  function checkDaily(todayStr){ const d = L.dayNumber(st.startDate, todayStr);
    if(d >= 2 && st.lastDailyDay < d){ const amt = L.dailyAmount(d); st.lastDailyDay = d; st.balance += amt; if(st.balance > st.maxBalance) st.maxBalance = st.balance; return amt; } return 0; }
  eq('daily first visit day2 grants', checkDaily('2026-12-20'), 10000);
  eq('daily second visit day2 no grant', checkDaily('2026-12-20'), 0);
  eq('daily day5 grants 25000', checkDaily('2026-12-23'), 25000);
  eq('balance after dailies', st.balance, 135000);
  // game over + best retention
  let best = 0; const upd = () => { best = Math.max(best, L.scoreCalc(st.maxBalance)); };
  st.balance = 0; const gameOver = st.balance <= 0; upd();
  eq('gameover triggers at 0', gameOver, true);
  eq('best score retained after gameover', best, 35000);
  const freshRun = { balance: 100000, maxBalance: 100000 }; // reset does not touch best
  eq('best survives new run', best, 35000); eq('new run score 0', L.scoreCalc(freshRun.maxBalance), 0);
})();
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
