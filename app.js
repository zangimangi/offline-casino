'use strict';
/* OFFLINE CASINO v1.1.1 / assets v4 */
/* ============ PURE LOGIC (testable) ============ */
var INITIAL = 100000;
function fmt(n){ return Math.round(n).toLocaleString('ja-JP'); }
function scoreCalc(maxBalance){ return Math.max(0, maxBalance - INITIAL); }
function dailyAmount(dayNum){ if(dayNum < 2) return 0; return (dayNum % 5 === 0) ? 25000 : 10000; }
function dateStr(d){ return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); }
function dayNumber(startDateStr, todayStr){
  var a = startDateStr.split('-').map(Number), b = todayStr.split('-').map(Number);
  var da = Date.UTC(a[0],a[1]-1,a[2]), db = Date.UTC(b[0],b[1]-1,b[2]);
  return Math.floor((db-da)/86400000) + 1;
}
/* cards: {r:2..14 (11=J,12=Q,13=K,14=A), s:0..3} */
function cardFromCode(code){ // e.g. "As","Td","7c"
  var rm = {'2':2,'3':3,'4':4,'5':5,'6':6,'7':7,'8':8,'9':9,'T':10,'J':11,'Q':12,'K':13,'A':14};
  var sm = {'s':0,'h':1,'d':2,'c':3};
  return { r: rm[code[0]], s: sm[code[1]] };
}
function bjValues(cards){
  var total = 0, aces = 0;
  cards.forEach(function(c){ var v = c.r === 14 ? 11 : Math.min(c.r,10); if(c.r===14) aces++; total += v; });
  var soft = false;
  while(total > 21 && aces > 0){ total -= 10; aces--; }
  soft = aces > 0; // an ace still counted as 11
  return { total: total, soft: soft, bust: total > 21, blackjack: cards.length === 2 && total === 21 };
}
/* baccarat */
function bacVal(cards){ var t=0; cards.forEach(function(c){ t += (c.r>=10?0:c.r); }); return t % 10; }
function bankerDraws(bankerTotal, playerThirdVal, playerStood){
  if(playerStood){
    return bankerTotal <= 5;
  }
  if(bankerTotal <= 2) return true;
  if(bankerTotal === 3) return playerThirdVal !== 8;
  if(bankerTotal === 4) return playerThirdVal >= 2 && playerThirdVal <= 7;
  if(bankerTotal === 5) return playerThirdVal >= 4 && playerThirdVal <= 7;
  if(bankerTotal === 6) return playerThirdVal === 6 || playerThirdVal === 7;
  return false; // 7 stands
}
function baccaratPlay(pCards, bCards, drawCard){
  // drawCard: function returning next card; returns full resolution using copies
  var p = pCards.slice(), b = bCards.slice();
  var pv = bacVal(p), bv = bacVal(b);
  var natural = pv >= 8 || bv >= 8;
  var pThird = null;
  if(!natural){
    if(pv <= 5){ var c = drawCard(); p.push(c); pThird = (c.r>=10?0:c.r); pv = bacVal(p); }
    var stood = (pThird === null);
    if(bankerDraws(bacVal(b), pThird, stood)){ b.push(drawCard()); }
    bv = bacVal(b); pv = bacVal(p);
  }
  return { player: p, banker: b, pv: pv, bv: bv, natural: natural,
           winner: pv > bv ? 'player' : (bv > pv ? 'banker' : 'tie') };
}
function baccaratPayout(betType, bet, winner){
  if(winner === 'tie' && betType !== 'tie') return bet; // push: stake back
  if(betType === winner){
    if(betType === 'player') return bet * 2;
    if(betType === 'banker') return bet + bet * 0.95;
    if(betType === 'tie') return bet * 9; // 8:1 profit
  }
  return 0;
}
/* roulette */
var REDS = [1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36];
var EURO_ORDER = [0,32,15,19,4,21,2,25,17,34,6,27,13,36,11,30,8,23,10,5,24,16,33,1,20,14,31,9,22,18,29,7,28,12,35,3,26];
function rouletteColor(n){ if(n===0) return 'green'; return REDS.indexOf(n)>=0 ? 'red' : 'black'; }
function rouletteBetWin(bet, n){ // bet:{type,value}
  switch(bet.type){
    case 'straight': return n === bet.value;
    case 'red': return rouletteColor(n)==='red';
    case 'black': return rouletteColor(n)==='black';
    case 'even': return n!==0 && n%2===0;
    case 'odd': return n%2===1;
    case 'low': return n>=1 && n<=18;
    case 'high': return n>=19 && n<=36;
    case 'dozen': return n>=1 && Math.ceil(n/12)===bet.value;
    case 'column': return n>=1 && (n%3)===(bet.value%3);
  }
  return false;
}
var ROULETTE_ODDS = { straight:35, red:1, black:1, even:1, odd:1, low:1, high:1, dozen:2, column:2 };
function roulettePayout(bets, n){ // returns total returned amount (stake+profit) for winning bets
  var ret = 0;
  bets.forEach(function(b){ if(rouletteBetWin(b,n)) ret += b.amount * (ROULETTE_ODDS[b.type]+1); });
  return ret;
}
/* poker evaluator */
function eval5(cards){
  var ranks = cards.map(function(c){return c.r;}).sort(function(a,b){return b-a;});
  var flush = cards.every(function(c){return c.s===cards[0].s;});
  var uniq = ranks.filter(function(v,i){return i===0||v!==ranks[i-1];});
  var straightHigh = 0;
  if(uniq.length===5){
    if(uniq[0]-uniq[4]===4) straightHigh = uniq[0];
    else if(uniq.join(',')==='14,5,4,3,2') straightHigh = 5;
  }
  var counts = {};
  ranks.forEach(function(r){ counts[r]=(counts[r]||0)+1; });
  var groups = Object.keys(counts).map(function(k){return {r:+k,c:counts[k]};})
    .sort(function(a,b){ return b.c-a.c || b.r-a.r; });
  var kickers = groups.map(function(g){return g.r;});
  if(straightHigh && flush) return [8, straightHigh];
  if(groups[0].c===4) return [7, groups[0].r, groups[1].r];
  if(groups[0].c===3 && groups[1].c===2) return [6, groups[0].r, groups[1].r];
  if(flush) return [5].concat(ranks);
  if(straightHigh) return [4, straightHigh];
  if(groups[0].c===3) return [3].concat(kickers);
  if(groups[0].c===2 && groups[1].c===2) return [2].concat(kickers);
  if(groups[0].c===2) return [1].concat(kickers);
  return [0].concat(ranks);
}
function cmpScore(a,b){
  var len = Math.max(a.length,b.length);
  for(var i=0;i<len;i++){ var x=a[i]||0, y=b[i]||0; if(x!==y) return x>y?1:-1; }
  return 0;
}
function evalBest(cards){ // 5..7 cards
  var best = null, n = cards.length;
  function comb(start, chosen){
    if(chosen.length===5){ var s = eval5(chosen); if(!best || cmpScore(s,best)>0) best = s; return; }
    for(var i=start;i<n;i++){ chosen.push(cards[i]); comb(i+1, chosen); chosen.pop(); }
  }
  comb(0, []); return best;
}
var HAND_NAMES = ['ハイカード','ワンペア','ツーペア','スリーカード','ストレート','フラッシュ','フルハウス','フォーカード','ストレートフラッシュ'];
/* slot */
var SLOT_SYMBOLS = ['7','BAR','DIA','BEL','STA','CIR','TRI','SQU'];
var SLOT_WEIGHTS = [2,4,6,8,10,12,13,15];
var SLOT_PAY = { // multiplier of line bet for 3/4/5 of a kind (left to right)
  '7':   {3:50,4:200,5:1000},
  'BAR': {3:25,4:100,5:400},
  'DIA': {3:15,4:50,5:200},
  'BEL': {3:10,4:30,5:120},
  'STA': {3:8,4:20,5:80},
  'CIR': {3:5,4:15,5:50},
  'TRI': {3:4,4:10,5:40},
  'SQU': {3:3,4:8,5:30}
};
var SLOT_LINES = [ [1,1,1,1,1], [0,0,0,0,0], [2,2,2,2,2], [0,1,2,1,0], [2,1,0,1,2] ]; // middle, top, bottom, V, inv-V
function slotEval(grid, totalBet){ // grid[row][col]
  var lineBet = totalBet / SLOT_LINES.length, wins = [], total = 0;
  SLOT_LINES.forEach(function(line, li){
    var sym = grid[line[0]][0], count = 1;
    for(var col=1; col<5; col++){ if(grid[line[col]][col]===sym) count++; else break; }
    if(count>=3 && SLOT_PAY[sym] && SLOT_PAY[sym][count]){
      var amt = SLOT_PAY[sym][count] * lineBet;
      wins.push({line: li+1, symbol: sym, count: count, amount: amt});
      total += amt;
    }
  });
  return { total: total, wins: wins };
}
var OCLogic = { INITIAL:INITIAL, fmt:fmt, scoreCalc:scoreCalc, dailyAmount:dailyAmount, dateStr:dateStr, dayNumber:dayNumber,
  cardFromCode:cardFromCode, bjValues:bjValues, bacVal:bacVal, bankerDraws:bankerDraws, baccaratPlay:baccaratPlay, baccaratPayout:baccaratPayout,
  REDS:REDS, EURO_ORDER:EURO_ORDER, rouletteColor:rouletteColor, rouletteBetWin:rouletteBetWin, roulettePayout:roulettePayout, ROULETTE_ODDS:ROULETTE_ODDS,
  eval5:eval5, evalBest:evalBest, cmpScore:cmpScore, HAND_NAMES:HAND_NAMES,
  SLOT_SYMBOLS:SLOT_SYMBOLS, SLOT_PAY:SLOT_PAY, SLOT_LINES:SLOT_LINES, slotEval:slotEval };
if(typeof module !== 'undefined' && module.exports){ module.exports = OCLogic; }

/* ============ APP (browser only) ============ */
if(typeof document !== 'undefined'){
(function(){
var KEY='offline-casino-v1', BEST_KEY='offline-casino-best-v1';
var $=function(id){return document.getElementById(id);};
var state=null, best=0;
try{ best = JSON.parse(localStorage.getItem(BEST_KEY)||'{"v":0}').v||0; }catch(e){}
function saveBest(){ try{ localStorage.setItem(BEST_KEY, JSON.stringify({v:best})); }catch(e){} }
function save(){ if(state) try{ localStorage.setItem(KEY, JSON.stringify(state)); }catch(e){} }
function load(){ try{ var s=JSON.parse(localStorage.getItem(KEY)||'null'); if(s && typeof s.balance==='number') state=s; }catch(e){} }
function today(){ return dateStr(new Date()); }
function dayNum(){ return state ? Math.max(1, dayNumber(state.startDate, today())) : 1; }
function curIncrease(){ return state ? state.balance - INITIAL : 0; }
/* sound: 8bit (Web Audio, square wave) */
var actx=null, bgmTimer=null, bgmStep=0, bgmOn=false;
function ensureCtx(){ try{
  if(!actx) actx=new (window.AudioContext||window.webkitAudioContext)();
  if(actx.state==='suspended') actx.resume();
  return actx;
}catch(e){ return null; } }
document.addEventListener('pointerdown', function(){ if(state && !state.muted) ensureCtx(); }, {passive:true});
function tone(f, delay, dur, type, vol, slideTo){ if(!state || state.muted) return; var ctx=ensureCtx(); if(!ctx) return;
  var t=ctx.currentTime+(delay||0); var o=ctx.createOscillator(), g=ctx.createGain();
  o.type=type||'square'; o.frequency.setValueAtTime(f, t);
  if(slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t+(dur||0.08));
  g.gain.setValueAtTime(vol||0.04, t); g.gain.exponentialRampToValueAtTime(0.0001, t+(dur||0.08));
  o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t+(dur||0.08)+0.02); }
function arp(notes, step, dur, type, vol){ notes.forEach(function(f,i){ tone(f, i*(step||0.07), dur||0.1, type||'square', vol||0.045); }); }
function sClick(){ tone(660,0,0.05,'square',0.03); }
function sChip(){ tone(1320,0,0.04,'square',0.05); tone(1760,0.04,0.06,'square',0.04); }
function sDeal(){ tone(880,0,0.03,'square',0.03); tone(1174,0.035,0.03,'square',0.025); }
function sFlip(){ tone(520,0,0.04,'square',0.03, 940); }
function sSlotSpin(){ for(var i=0;i<9;i++) tone(300+ (i%3)*120, i*0.07, 0.03,'square',0.025); }
function sSlotStop(i){ tone(220,0,0.07,'square',0.06,110); tone(440,(i||0)*0.01,0.05,'square',0.03); }
function sTick(){ tone(1560,0,0.02,'square',0.018); }
function sWin(){ arp([523,659,784,1046],0.07,0.11,'square',0.05); }
function sBigWin(){ arp([523,659,784,1046,784,1046,1318,1568],0.08,0.14,'square',0.055); setTimeout(function(){ arp([1046,1318,1568,2093],0.08,0.16,'square',0.05); }, 680); }
function sLose(){ tone(392,0,0.12,'square',0.04); tone(330,0.11,0.12,'square',0.04); tone(262,0.22,0.2,'square',0.04,196); }
/* BGM: short 8bit loop (lobby only, starts after user gesture, follows mute) */
var BGM_MELODY=[523,0,659,0,784,0,659,0, 587,0,698,0,880,0,698,0, 523,0,659,0,784,0,1046,0, 988,0,880,0,784,0,0,0];
var BGM_BASS  =[131,0,0,0,196,0,0,0, 147,0,0,0,220,0,0,0, 131,0,0,0,196,0,0,0, 165,0,0,0,196,0,0,0];
function bgmStart(){ if(bgmOn || !state || state.muted) return; if(!ensureCtx()) return; bgmOn=true; bgmStep=0;
  bgmTimer=setInterval(function(){ if(!state || state.muted){ bgmStop(); return; }
    var i=bgmStep % 32;
    if(BGM_MELODY[i]) tone(BGM_MELODY[i],0,0.11,'square',0.016);
    if(BGM_BASS[i]) tone(BGM_BASS[i],0,0.14,'triangle',0.035);
    bgmStep++; }, 150); }
function bgmStop(){ bgmOn=false; if(bgmTimer){ clearInterval(bgmTimer); bgmTimer=null; } }
/* screens */
var GAME_IDS=['slot','roulette','blackjack','poker','baccarat'];
function show(id){ ['screen-start','screen-lobby','screen-game','screen-over'].forEach(function(x){ $(x).hidden = x!==id; });
  if(id!=='screen-game'){ GAME_IDS.forEach(function(x){ $('game-'+x).hidden=true; }); currentGame=null; }
  window.scrollTo(0,0); }
function hud(el){ if(!state) return; el.innerHTML =
 '<div class="cell"><div class="k">BALANCE</div><div class="v gold">'+fmt(state.balance)+'</div></div>'+
 '<div class="cell"><div class="k">DAY</div><div class="v">'+dayNum()+'</div></div>'+
 '<div class="cell"><div class="k">INCREASE</div><div class="v">'+(curIncrease()>=0?'+':'')+fmt(curIncrease())+'</div></div>'+
 '<div class="cell"><div class="k">BEST</div><div class="v">'+fmt(best)+'</div></div>'; }
function refreshHud(){ hud($('hud-lobby')); hud($('hud-game')); $('btn-mute').textContent = 'SOUND: '+(state && state.muted ? 'OFF':'ON'); }
function notice(html){ $('notice-body').innerHTML=html; $('modal-notice').hidden=false; }
$('btn-notice-ok').onclick=function(){ sClick(); $('modal-notice').hidden=true; };
/* state transitions */
function updateBest(){ var s=scoreCalc(state.maxBalance); if(s>best){ best=s; saveBest(); } }
function addBalance(delta){ state.balance += delta; if(state.balance>state.maxBalance) state.maxBalance=state.balance; updateBest(); save(); refreshHud(); }
function checkGameOver(){ if(state && state.balance<=0 && !state.gameOver){ state.gameOver=true; updateBest(); save();
  $('over-score').textContent=fmt(scoreCalc(state.maxBalance)); $('over-max').textContent=fmt(state.maxBalance); $('over-best').textContent=fmt(best);
  bgmStop(); setTimeout(function(){ show('screen-over'); }, 600); return true; } return false; }
function checkDaily(){ if(!state || state.gameOver) return; var d=dayNum();
  if(d>=2 && state.lastDailyDay < d){ var amt=dailyAmount(d); state.lastDailyDay=d; state.balance+=amt; if(state.balance>state.maxBalance)state.maxBalance=state.balance; updateBest(); save(); refreshHud();
    notice('DAY '+d+' デイリーボーナス<br><strong style="color:var(--yellow);font-size:22px">+'+fmt(amt)+'</strong>'); sWin(); } }
function newRun(){ state={ balance:INITIAL, maxBalance:INITIAL, startDate:today(), lastDailyDay:1, muted: state?!!state.muted:false, lastBet: state? (state.lastBet||1000):1000, bet:1000, gameOver:false };
  save(); refreshHud(); show('screen-lobby'); }
function enterLobby(){ refreshHud(); show('screen-lobby'); bgmStart(); checkDaily(); }
/* start screen */
function renderStart(){ $('best-score').textContent=fmt(best);
  var canContinue = state && !state.gameOver;
  $('btn-continue').hidden = !canContinue;
  $('btn-newrun').textContent = canContinue ? '新規ラン開始（リセット）' : '新規ラン開始'; }
$('btn-continue').onclick=function(){ sClick(); enterLobby(); };
$('btn-newrun').onclick=function(){ sClick(); if(state && !state.gameOver){ if(!confirm('現在のランを破棄して完全にリセットしますか？')) return; } newRun(); };
$('btn-restart').onclick=function(){ sClick(); newRun(); };
$('btn-over-title').onclick=function(){ sClick(); state=null; try{localStorage.removeItem(KEY);}catch(e){} renderStart(); show('screen-start'); };
$('btn-to-start').onclick=function(){ sClick(); bgmStop(); renderStart(); show('screen-start'); };
$('btn-mute').onclick=function(){ if(state){ state.muted=!state.muted; save(); if(state.muted) bgmStop(); } sClick(); refreshHud(); if(state && !state.muted && !$('screen-lobby').hidden) bgmStart(); };
/* bet bar (shared) */
var betAmount = 1000;
function renderBetBars(){ document.querySelectorAll('[data-betbar]').forEach(function(bar){
  bar.innerHTML='<div class="bet-total"><span>BET</span><strong>'+fmt(betAmount)+'</strong></div><div class="chips">'+
   [100,500,1000,5000,10000,50000].map(function(c){return '<button class="chip c'+c+'" data-chip="'+c+'">'+(c>=1000?(c/1000)+'K':c)+'</button>';}).join('')+
   '</div><button class="btn btn-mini bet-clear">クリア</button>';
  bar.querySelectorAll('[data-chip]').forEach(function(b){ b.onclick=function(){ var c=+b.getAttribute('data-chip');
    if(betAmount + c > (state?state.balance:0) && currentGame!=='roulette'){ notice('所持金を超える賭けはできません'); return; }
    betAmount += c; sChip(); renderBetBars(); }; });
  bar.querySelector('.bet-clear').onclick=function(){ betAmount=0; sClick(); renderBetBars(); };
 }); }
function takeBet(){ // validate & deduct single bet; returns amount or 0
  if(betAmount<=0){ notice('チップをタップして賭け額を設定してください'); return 0; }
  if(betAmount>state.balance){ notice('所持金を超える賭けはできません'); return 0; }
  state.lastBet=betAmount; addBalance(-betAmount); return betAmount; }
function restoreLastBet(){ betAmount = (state && state.lastBet) || 1000; if(betAmount>state.balance && state.balance>0) betAmount=state.balance; renderBetBars(); }
/* navigation */
var currentGame=null;
var TITLES={slot:'SLOT',roulette:'ROULETTE',blackjack:'BLACKJACK',poker:'POKER - TEXAS HOLDEM',baccarat:'BACCARAT'};
document.querySelectorAll('[data-goto]').forEach(function(b){ b.onclick=function(){ sClick(); openGame(b.getAttribute('data-goto')); }; });
function openGame(g){ bgmStop(); currentGame=g; $('game-title').textContent=TITLES[g];
  GAME_IDS.forEach(function(x){ $('game-'+x).hidden = x!==g; });
  restoreLastBet(); refreshHud(); show('screen-game'); }
$('btn-back').onclick=function(){ sClick(); enterLobby(); };
/* floor map: top-down pixel art of a dilapidated basement casino, drawn on canvas (no images) */
var FC=$('floor-canvas'), FX=FC?FC.getContext('2d'):null;
var PF={'C':['011','100','100','100','011'],'A':['010','101','111','101','101'],'S':['011','100','010','001','110'],'I':['111','010','010','010','111'],'N':['101','111','111','101','101'],'O':['010','101','101','101','010'],'P':['110','101','110','100','100'],'K':['101','101','110','101','101'],'E':['111','100','110','100','111'],'R':['110','101','110','101','101']};
function R(x,y,w,h,c){ FX.fillStyle=c; FX.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h)); }
function pText(s,x,y,sc,cols){ for(var i=0;i<s.length;i++){ var g=PF[s[i]]; if(!g) continue; FX.fillStyle=Array.isArray(cols)?cols[i]:cols; for(var r=0;r<5;r++) for(var c=0;c<3;c++) if(g[r].charAt(c)==='1') FX.fillRect(x+i*4*sc+c*sc, y+r*sc, sc, sc); } }
function sRand(seed){ var s=seed|0; return function(){ s=s+0x6D2B79F5|0; var t=Math.imul(s^s>>>15,1|s); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; }
function disc(cx,cy,r,c){ for(var dy=-r;dy<=r;dy+=2){ var w=Math.floor(Math.sqrt(r*r-dy*dy)); R(cx-w,cy+dy,w*2,2,c); } }
function oval(cx,cy,w,h,c){ for(var y=-h/2;y<h/2;y+=4){ var t=Math.abs(y+2)/(h/2); var inset=t*t*w*0.16; R(cx-w/2+inset,cy+y,w-2*inset,4,c); } }
function worn(x,y,w,h,c,n,seed){ var rnd=sRand(seed); for(var i=0;i<n;i++){ R(x+Math.floor(rnd()*w), y+Math.floor(rnd()*h), 2,2, c); } }
function slotCab(x,y,broken){
  R(x,y+2,38,44,'#0a0a0b'); R(x,y,38,44,'#33343a'); R(x,y,38,4,'#45464e');
  R(x+3,y+6,32,8, broken?'#1d1d20':'#57451a'); if(!broken){ R(x+6,y+8,4,3,'#ffe600'); R(x+17,y+8,4,3,'#ff3355'); R(x+28,y+8,4,3,'#2ee66b'); }
  R(x+4,y+17,30,15, broken?'#0b0d0b':'#12241a');
  if(broken){ R(x+8,y+19,2,2,'#6d6d72'); R(x+12,y+23,2,2,'#6d6d72'); R(x+17,y+26,2,2,'#6d6d72'); R(x+23,y+21,2,2,'#56565c'); }
  else { for(var i=0;i<3;i++){ R(x+7+i*9,y+19,7,11,'#cfd2cc'); R(x+9+i*9,y+22,3,3, i===1?'#ff3355':'#22242a'); } }
  R(x+4,y+35,30,8,'#26262b'); R(x+28,y+37,3,4,'#ff3355'); R(x+7,y+38,10,2,'#17171a');
  R(x+42,y+15,11,13,'#0a0a0b'); R(x+43,y+14,9,12,'#4a1620'); R(x+45,y+17,5,5,'#2c0d13');
}
function drawFloor(){
  if(!FX) return;
  var i,x,y,rnd;
  /* old tile floor */
  R(0,0,256,320,'#101012');
  for(y=26;y<306;y+=16) for(x=10;x<246;x+=16){
    var alt=((x/16)+(y/16))%2===0; R(x,y,16,16, alt?'#26262a':'#202024'); R(x,y,16,1,'#141416'); R(x,y,1,16,'#141416');
    rnd=sRand(x*7+y*13);
    if(rnd()<0.30){ var cx=x+2+Math.floor(rnd()*10), cy=y+2+Math.floor(rnd()*10); R(cx,cy,5,1,'#101013'); R(cx+4,cy+1,1,4,'#101013'); }
    if(rnd()<0.18){ R(x+3+Math.floor(rnd()*8), y+3+Math.floor(rnd()*8), 4,3,'#17171a'); }
  }
  /* cheap carpet patches (worn, offset) */
  R(134,38,110,78,'#43141d'); R(134,38,110,3,'#5e1d29'); R(134,113,110,3,'#5e1d29'); worn(136,40,106,74,'#26262a',26,41);
  R(88,224,108,66,'#14331f'); R(88,224,108,3,'#1f5231'); R(88,287,108,3,'#1f5231'); worn(90,226,104,62,'#202024',22,97);
  /* walls: patchwork, peeling wallpaper */
  R(0,0,256,26,'#2c2a2a'); R(0,22,256,4,'#17171a');
  R(6,3,20,15,'#3a3436'); R(120,2,16,10,'#38312b'); R(238,4,14,16,'#33302c'); R(44,16,12,8,'#55504a'); R(150,16,10,7,'#4c463f'); R(96,3,9,7,'#55504a');
  R(0,306,256,14,'#252325'); R(0,306,256,3,'#17171a'); R(30,310,18,7,'#38312b'); R(150,309,14,8,'#33302c'); R(226,310,16,7,'#3a3436');
  R(0,26,10,280,'#292727'); R(2,60,6,26,'#38312b'); R(2,180,6,20,'#33302c'); R(246,26,10,280,'#292727'); R(248,90,6,24,'#38312b'); R(248,230,6,20,'#33302c');
  /* torn poster (illegible) */
  R(28,4,26,16,'#6b6250'); R(28,4,26,4,'#8f2436'); R(31,11,18,2,'#3d382e'); R(31,15,13,2,'#3d382e'); R(48,14,6,6,'#101012');
  /* CASINO neon sign (flickers, the O is faulty) + red neon logo mark */
  R(68,2,92,21,'#0c0c0e'); R(68,2,92,2,'#1d3a26');
  var cols=[]; for(i=0;i<6;i++) cols.push(FL.casino[i] ? '#39ff6a' : '#123f22');
  pText('CASINO',80,5,3,cols);
  if(FL.logo){ R(172,4,3,3,'#ff3355'); R(178,4,3,3,'#ff3355'); R(169,10,3,3,'#ff3355'); R(181,10,3,3,'#ff3355'); R(172,16,3,3,'#ff3355'); R(178,16,3,3,'#ff3355'); R(175,10,4,4,'#ff3355'); }
  else { R(175,10,4,4,'#57101d'); }
  /* electrical panel + exposed wiring */
  R(202,3,32,20,'#3a3d42'); R(202,3,32,2,'#101012'); R(205,7,8,6,'#17181c'); R(216,7,4,4,'#ff3355'); R(223,7,4,4,'#ffe600'); R(205,16,26,3,'#c9a227'); R(207,16,4,3,'#17171a'); R(215,16,4,3,'#17171a'); R(223,16,4,3,'#17171a');
  R(217,23,3,10,'#0b0b0c'); R(217,31,22,3,'#0b0b0c'); R(238,31,3,80,'#0b0b0c'); R(236,60,2,14,'#ffe600');
  /* security camera (top-left corner), LED blinks */
  R(12,29,11,7,'#3c3c40'); R(21,33,5,4,'#0a0a0c'); R(26,34,3,2,'#2ee66b'); if(FL.led) R(14,30,2,2,'#ff3355');
  /* slot cabinets along the left wall (middle one broken) + stools */
  slotCab(14,38,false); slotCab(18,94,true); slotCab(13,148,false);
  /* floor cable with tape, running to the baccarat table */
  R(34,194,52,3,'#0b0b0c'); R(84,196,4,3,'#0b0b0c'); R(86,198,14,3,'#0b0b0c'); R(98,200,4,30,'#0b0b0c');
  R(48,194,5,3,'#c9a227'); R(70,194,5,3,'#c9a227'); R(90,198,5,3,'#c9a227');
  /* roulette table on worn carpet */
  oval(190,77,100,62,'#0a0a0b'); oval(190,77,96,58,'#4a3421'); oval(190,77,84,46,'#0d5c36'); worn(152,58,76,38,'#0a4527',16,7);
  disc(168,77,13,'#26262c'); disc(168,77,9,'#15151a');
  R(160,68,5,5,'#8f0000'); R(172,68,5,5,'#101018'); R(160,80,5,5,'#101018'); R(172,80,5,5,'#8f0000'); R(166,75,4,4,'#ffe600'); R(178,64,3,3,'#f2f2f2');
  R(206,62,5,5,'#f2f2f2'); R(213,62,5,5,'#8f2436'); R(206,70,5,5,'#2255cc'); R(220,86,7,9,'#e8e8e8'); R(228,84,7,9,'#e8e8e8');
  /* POKER hanging sign */
  R(186,116,56,16,'#0c0c0e'); R(186,116,56,2,'#3a3410');
  pText('POKER',195,119,2, FL.poker ? '#ffe600' : '#4d430d');
  /* poker table */
  oval(205,168,86,60,'#0a0a0b'); oval(205,168,82,56,'#4a3421'); oval(205,168,70,44,'#0b4f2e'); worn(176,150,58,36,'#083d22',14,23);
  for(i=0;i<5;i++){ R(186+i*8,163,6,9,'#dcdcdc'); }
  R(176,182,5,5,'#f2f2f2'); R(226,150,5,5,'#8f2436'); R(233,150,5,5,'#f2f2f2'); R(205,182,5,5,'#2255cc');
  /* blackjack table (stepped half-oval) */
  R(82,118,72,8,'#4a3421'); R(78,126,80,8,'#4a3421'); R(78,134,80,8,'#4a3421'); R(82,142,72,8,'#4a3421'); R(88,150,60,8,'#4a3421'); R(96,158,44,6,'#4a3421');
  R(88,121,60,5,'#0d5c36'); R(84,129,68,5,'#0d5c36'); R(84,137,68,5,'#0d5c36'); R(88,145,60,5,'#0d5c36'); R(94,152,48,5,'#0d5c36');
  R(104,128,7,9,'#e8e8e8'); R(113,128,7,9,'#7d1220'); R(98,146,5,5,'#f2f2f2'); R(132,146,5,5,'#2255cc');
  /* baccarat table on worn green carpet */
  R(96,232,92,50,'#0a0a0b'); R(98,234,88,46,'#4a3421'); R(104,239,76,36,'#0d5c36'); worn(106,241,72,32,'#0a4527',10,59);
  R(104,239,76,2,'#2c1e10'); R(110,246,20,13,'#0a4527'); R(154,246,20,13,'#0a4527');
  R(113,249,7,9,'#e8e8e8'); R(122,249,7,9,'#e8e8e8'); R(157,249,7,9,'#7d1220'); R(166,249,7,9,'#e8e8e8');
  R(136,262,5,5,'#f2f2f2'); R(146,262,5,5,'#8f2436'); R(118,266,5,5,'#2255cc');
  /* bar counter (bottom-left): bottles, glasses, ashtray */
  R(14,238,18,62,'#26211c'); R(14,238,18,10,'#3a2c20');
  var bc=['#2ee66b','#ffe600','#ff3355','#c9a227','#2ee66b','#ff3355'];
  for(i=0;i<6;i++){ var bx=16+(i%3)*6, by=241+Math.floor(i/3)*5; R(bx,by,3,5,bc[i]); R(bx+1,by-2,1,2,bc[i]); }
  R(17,256,3,6,'#9fb7a8'); R(24,256,3,6,'#9fb7a8'); R(17,270,12,2,'#3a2c20'); R(20,276,3,3,'#d8d8d8'); R(26,282,3,3,'#d8d8d8');
  R(36,248,10,10,'#4a1620'); R(36,268,10,10,'#4a1620'); R(38,284,14,11,'#2c2620'); disc(45,289,4,'#55565c'); R(44,287,3,1,'#e8e8e8');
  /* leaning panel + crates (clutter, asymmetric) */
  R(58,204,26,9,'#2c2c30'); R(58,204,26,2,'#45464e'); R(62,209,16,2,'#17171a');
  R(210,284,30,20,'#3a3128'); R(210,284,30,3,'#57493a'); R(214,288,22,2,'#241d16'); R(196,292,14,12,'#33291f'); R(196,292,14,3,'#4c3f30');
}
var FL={casino:[1,1,1,1,1,1],poker:1,logo:1,led:1};
function floorTick(){ if(!FX || $('screen-lobby').hidden) return;
  FL.led=FL.led?0:1; FL.poker=Math.random()<0.12?0:1; FL.logo=Math.random()<0.28?0:1;
  var blackout=Math.random()<0.06;
  for(var i=0;i<6;i++) FL.casino[i]= blackout?0:(Math.random()<0.15?0:1);
  FL.casino[5]=Math.random()<0.45?0:1;
  drawFloor(); }
drawFloor();
setInterval(floorTick,160);
/* rules */
var RULES={
slot:'<b>ビデオスロット</b>\n5リール×3行、5ペイライン（中段／上段／下段／V字／逆V字）。\n賭け額は総賭け額。1ライン賭け額＝総賭け額÷5。\n左端から同じシンボルが3つ以上連続すると、ライン賭け額×下表で配当。複数ライン同時成立あり。\n\n配当（3/4/5個）\n7: 50/200/1000\nBAR: 25/100/400\nDIA: 15/50/200\nBEL: 10/30/120\nSTA: 8/20/80\nCIR: 5/15/50\nTRI: 4/10/40\nSQU: 3/8/30\n（シンボル出現率は 7 が最も低く SQU が最も高い加重抽選）',
roulette:'<b>ルーレット（ヨーロピアン）</b>\n数字は0〜36、0は緑1つだけ。ホイール配列はヨーロピアン順。\n賭け種と配当（利益倍率）:\nストレート(1点) 35倍 / 赤・黒 1倍 / 偶数・奇数 1倍 / 1-18・19-36 1倍 / ダースン(12点) 2倍 / コラム(12点) 2倍\n当選時は賭け金＋配当が戻ります。複数箇所への同時賭け可。\n盤面の数字タップ＝ストレート、その他はボタンで配置します。',
blackjack:'<b>ブラックジャック</b>\n無限デッキ（毎回ランダム抽選、カウンティング不可）。\nディーラーは17でスタンド（ソフト17でもスタンド）。\nブラックジャック配当 3:2。その他勝利 1:1、引き分けは返金。\n操作: HIT / STAND / DOUBLE（同額追加して1枚だけ引く）/ SPLIT（同ランク2枚を同額追加で2ハンドに分割、分割後も基本操作可）/ SURRENDER（最初の判断時のみ、賭けの半分を返却して降参）。\nディーラーのホールカードはプレイヤー終了後に公開。',
poker:'<b>テキサスホールデム（ヘッズアップ対CPU）</b>\nブラインド: あなたSB 500 / CPU BB 1,000（毎ハンド固定）。\n進行: プリフロップ→フロップ(3枚)→ターン→リバー→ショーダウン。\n操作: FOLD / CHECKまたはCALL / RAISE（相手の賭け額＋1,000へ。最低レイズ刻み1,000）。所持金が不足する場合は持っている分まで（オールイン相当）。\n役は7枚（手札2＋ボード5）から最良の5枚で判定。勝てばポット全額、引き分けは半分返却（チョップ）。',
baccarat:'<b>バカラ</b>\n賭け先: PLAYER（1:1）/ BANKER（1:1からコミッション5%差引＝利益0.95倍）/ TIE（8:1）。タイ時はPLAYER/BANKER賭けは返金。\nカードはA=1、2-9=数字通り、10/J/Q/K=0。合計の下1桁で勝負。\nナチュラル: 最初の2枚で8か9なら即終了。\nPLAYER 3枚目: 合計0-5で引く、6-7で止まる。\nBANKER 3枚目（PLAYERが止まった場合）: 0-5で引く、6-7で止まる。\nBANKER 3枚目（PLAYERが3枚目を引いた場合、その値v）:\n0-2: 引く / 3: v=8以外引く / 4: v=2-7で引く / 5: v=4-7で引く / 6: v=6-7で引く / 7: 止まる'
};
$('btn-rules').onclick=function(){ if(!currentGame) return; sClick(); $('rules-title').textContent=TITLES[currentGame]+' ルール'; $('rules-body').innerHTML=RULES[currentGame]; $('modal-rules').hidden=false; };
$('btn-rules-close').onclick=function(){ sClick(); $('modal-rules').hidden=true; };
/* card rendering */
var SUITS=['♠','♥','♦','♣'], RANKS={11:'J',12:'Q',13:'K',14:'A'};
function rankLabel(r){ return RANKS[r]||String(r); }
function cardEl(c, back){ var d=document.createElement('div'); d.className='card'+(back?' back':((c.s===1||c.s===2)?' red':''));
  d.innerHTML = back ? 'OC' : rankLabel(c.r)+'<small>'+SUITS[c.s]+'</small>'; return d; }
function renderCards(el, cards, hideFirst){ el.innerHTML=''; cards.forEach(function(c,i){ el.appendChild(cardEl(c, hideFirst && i===0)); }); }
function rndCard(){ return { r: 2+Math.floor(Math.random()*13), s: Math.floor(Math.random()*4) }; }
function newDeck(){ var d=[]; for(var s=0;s<4;s++) for(var r=2;r<=14;r++) d.push({r:r,s:s});
  for(var i=d.length-1;i>0;i--){ var j=Math.floor(Math.random()*(i+1)); var t=d[i];d[i]=d[j];d[j]=t; } return d; }
function settle(delta){ // credit amount back to balance, announce handled by caller
  if(delta>0) addBalance(delta); refreshHud(); }
/* ===== SLOT ===== */
var slotBusy=false;
(function(){ var g=$('slot-grid'); for(var i=0;i<15;i++){ var d=document.createElement('div'); d.className='reel-cell'; d.textContent='-'; g.appendChild(d);} })();
function slotSymbol(){ var tot=SLOT_WEIGHTS.reduce(function(a,b){return a+b;},0), x=Math.random()*tot;
  for(var i=0;i<SLOT_SYMBOLS.length;i++){ x-=SLOT_WEIGHTS[i]; if(x<0) return SLOT_SYMBOLS[i]; } return 'SQU'; }
$('slot-spin').onclick=function(){ if(slotBusy) return; var bet=takeBet(); if(!bet) return; slotBusy=true; sChip();
  var cells=$('slot-grid').children, grid=[[],[],[]], finalGrid=[[],[],[]];
  for(var col=0;col<5;col++) for(var row=0;row<3;row++) finalGrid[row][col]=slotSymbol();
  sSlotSpin(); var iv=setInterval(function(){ for(var i=0;i<15;i++) cells[i].textContent=slotSymbol(); },60);
  setTimeout(function(){ clearInterval(iv);
    for(var c2=0;c2<5;c2++) for(var r2=0;r2<3;r2++){ cells[r2*5+c2].textContent=finalGrid[r2][c2]; cells[r2*5+c2].classList.remove('win'); } sSlotStop(1);
    var res=slotEval(finalGrid, bet);
    res.wins.forEach(function(w){ var line=SLOT_LINES[w.line-1]; for(var k=0;k<w.count;k++){ cells[line[k]*5+k].classList.add('win'); } });
    $('slot-lines').textContent = res.wins.length ? res.wins.map(function(w){return 'LINE'+w.line+': '+w.symbol+' x'+w.count+'  +'+fmt(w.amount);}).join('\n') : '';
    if(res.total>0){ settle(res.total); $('slot-result').textContent='WIN +'+fmt(res.total); if(res.total>=bet*10) sBigWin(); else sWin(); } else { $('slot-result').textContent='LOSE'; sLose(); }
    slotBusy=false; if(!checkGameOver()){ /* 再戦はSPINをそのまま押せる（賭け額保持） */ }
  },650); };
/* ===== ROULETTE ===== */
var rBets=[];
function rBetLabel(b){ if(b.type==='straight') return '一点 '+b.value; if(b.type==='dozen') return 'ダースン'+b.value; if(b.type==='column') return 'コラム'+b.value;
  return {red:'赤',black:'黒',even:'偶数',odd:'奇数',low:'1-18',high:'19-36'}[b.type]; }
function renderRBets(){ $('r-bets').textContent = rBets.length ? rBets.map(function(b){return rBetLabel(b)+': '+fmt(b.amount);}).join('\n')+'\n合計 '+fmt(rBets.reduce(function(a,b){return a+b.amount;},0)) : '未配置'; }
(function(){ var w=$('wheel'); EURO_ORDER.forEach(function(n){ var d=document.createElement('div'); d.className='wnum '+(n===0?'g':(rouletteColor(n)==='red'?'r':'b')); d.textContent=n; d.dataset.n=n; w.appendChild(d); });
  var board=$('r-board'); for(var n=0;n<=36;n++){ var b=document.createElement('button'); b.className='rnum '+(n===0?'g':(rouletteColor(n)==='red'?'r':'b')); b.textContent=n;
    b.onclick=function(){ addRBet({type:'straight', value:+this.textContent}); }.bind({}); // placeholder replaced below
    board.appendChild(b); }
  // rebind correctly (closure per number)
  Array.prototype.forEach.call(board.children, function(btn, idx){ btn.onclick=function(){ addRBet({type:'straight', value:idx}); }; });
  var outs=[['red','赤'],['black','黒'],['even','偶数'],['odd','奇数'],['low','1-18'],['high','19-36'],['dozen1','ダースン1 (1-12)'],['dozen2','ダースン2 (13-24)'],['dozen3','ダースン3 (25-36)'],['column1','コラム1'],['column2','コラム2'],['column3','コラム3']];
  var oc=$('r-outside'); outs.forEach(function(o){ var b=document.createElement('button'); b.className='rout'; b.textContent=o[1];
    b.onclick=function(){ var t=o[0]; if(t.indexOf('dozen')===0) addRBet({type:'dozen', value:+t.slice(5)}); else if(t.indexOf('column')===0) addRBet({type:'column', value:+t.slice(6)}); else addRBet({type:t}); }; oc.appendChild(b); });
  renderRBets(); })();
function addRBet(bet){ if(betAmount<=0){ notice('チップをタップして賭け額を設定してください'); return; }
  var total=rBets.reduce(function(a,b){return a+b.amount;},0);
  if(total+betAmount>state.balance){ notice('所持金を超える賭けはできません'); return; }
  bet.amount=betAmount; rBets.push(bet); sChip(); renderRBets(); }
$('r-clear').onclick=function(){ rBets=[]; sClick(); renderRBets(); };
var rBusy=false;
$('r-spin').onclick=function(){ if(rBusy) return; if(!rBets.length){ notice('盤面かボタンで賭けてください'); return; }
  var total=rBets.reduce(function(a,b){return a+b.amount;},0); state.lastBet=betAmount; addBalance(-total); rBusy=true; sChip();
  var win=EURO_ORDER[Math.floor(Math.random()*37)];
  var cells=$('wheel').children, idx=EURO_ORDER.indexOf(win), steps=37*2+idx, i=0;
  var iv=setInterval(function(){ sTick(); for(var k=0;k<cells.length;k++) cells[k].classList.remove('hot'); cells[EURO_ORDER[i%37]].classList.add('hot'); i++;
    if(i>steps){ clearInterval(iv); var ret=roulettePayout(rBets, win);
      $('roulette-result').textContent='結果: '+win+' ('+(win===0?'緑':(rouletteColor(win)==='red'?'赤':'黒'))+')';
      if(ret>0){ settle(ret); $('roulette-result').textContent+='  WIN 払戻 '+fmt(ret); if(ret>=total*10) sBigWin(); else sWin(); } else sLose();
      rBets=[]; renderRBets(); rBusy=false; checkGameOver(); } },45); };
/* ===== BLACKJACK ===== */
var bj=null;
function bjRender(hideDealer){ renderCards($('bj-dealer'), bj.dealer, hideDealer);
  $('bj-dscore').textContent = hideDealer ? '' : bjValues(bj.dealer).total;
  var cur=bj.hands[bj.idx]; $('bj-player').innerHTML='';
  bj.hands.forEach(function(h,hi){ h.cards.forEach(function(c){ var el=cardEl(c,false); if(hi===bj.idx) el.style.outline='2px solid var(--yellow)'; $('bj-player').appendChild(el); }); });
  $('bj-pscore').textContent = bj.hands.map(function(h){return bjValues(h.cards).total;}).join(' / '); }
function bjStart(){ var bet=takeBet(); if(!bet) return; sChip(); sDeal(); sDeal();
  bj={ hands:[{cards:[rndCard(),rndCard()], bet:bet, done:false, surrendered:false}], dealer:[rndCard(),rndCard()], idx:0, acted:false };
  $('bj-betrow').hidden=true; $('bj-actions').hidden=false; bjRender(true);
  var v=bjValues(bj.hands[0].cards);
  $('bj-result').textContent = v.blackjack ? 'BLACKJACK! ディーラーの手を確認中…' : '';
  if(v.blackjack || bjValues(bj.dealer).blackjack) setTimeout(bjFinish, 500); }
function bjCur(){ return bj.hands[bj.idx]; }
function bjNext(){ bj.acted=false; while(bj.idx<bj.hands.length && bj.hands[bj.idx].done) bj.idx++;
  if(bj.idx>=bj.hands.length){ bjFinish(); return; } bjRender(true); }
function bjFinish(){ // dealer plays, settle all
  $('bj-actions').hidden=true;
  var dv=bjValues(bj.dealer);
  var anyLive=bj.hands.some(function(h){ return !h.surrendered && !bjValues(h.cards).bust; });
  if(anyLive && !dv.blackjack){ while(bjValues(bj.dealer).total<17){ bj.dealer.push(rndCard()); } }
  dv=bjValues(bj.dealer); var msgs=[], credit=0;
  bj.hands.forEach(function(h){ var v=bjValues(h.cards);
    if(h.surrendered){ msgs.push('サレンダー（半分返却）'); return; }
    if(v.bust){ msgs.push('バスト'); return; }
    if(v.blackjack && !h.split && dv.blackjack!==true && bj.dealer.length===2 && dv.total!==21){}
    if(v.blackjack && !h.fromSplit){ if(dv.blackjack){ credit+=h.bet; msgs.push('両者BJ プッシュ'); } else { credit+=h.bet + h.bet*1.5; msgs.push('BLACKJACK 3:2'); } return; }
    if(dv.blackjack){ msgs.push('ディーラーBJ'); return; }
    if(dv.bust){ credit+=h.bet*2; msgs.push('ディーラーバスト 勝ち'); return; }
    if(v.total>dv.total){ credit+=h.bet*2; msgs.push(v.total+' vs '+dv.total+' 勝ち'); }
    else if(v.total===dv.total){ credit+=h.bet; msgs.push(v.total+' プッシュ'); }
    else msgs.push(v.total+' vs '+dv.total+' 負け'); });
  bjRender(false); settle(credit);
  $('bj-result').textContent=msgs.join(' / ')+(credit>0?'\n払戻 '+fmt(credit):'');
  if(credit>0) sWin(); else sLose();
  $('bj-betrow').hidden=false; $('bj-deal').textContent='再戦 DEAL';
  bj=null; checkGameOver(); }
document.querySelectorAll('[data-bj]').forEach(function(b){ b.onclick=function(){ if(!bj) return; var a=b.getAttribute('data-bj'), h=bjCur(); sClick();
  if(a==='hit'){ sFlip(); h.cards.push(rndCard()); bj.acted=true; if(bjValues(h.cards).total>=21){ h.done=true; bjNext(); return; } bjRender(true); }
  else if(a==='stand'){ h.done=true; bjNext(); }
  else if(a==='double'){ if(state.balance<h.bet){ notice('ダブル分の所持金がありません'); return; } addBalance(-h.bet); h.bet*=2; h.cards.push(rndCard()); h.done=true; bjNext(); }
  else if(a==='split'){ if(h.cards.length!==2 || h.cards[0].r!==h.cards[1].r){ notice('スプリットは同ランク2枚の時のみ'); return; }
    if(state.balance<h.bet){ notice('スプリット分の所持金がありません'); return; } addBalance(-h.bet);
    var c2=h.cards.pop(); bj.hands.splice(bj.idx+1,0,{cards:[c2,rndCard()], bet:h.bet, done:false, fromSplit:true}); h.cards.push(rndCard()); h.fromSplit=true; bjRender(true); }
  else if(a==='surrender'){ if(bj.acted || bj.hands.length!==1 || h.cards.length!==2){ notice('サレンダーは最初の判断時のみ'); return; }
    h.surrendered=true; h.done=true; settle(Math.floor(h.bet/2)); $('bj-actions').hidden=true; $('bj-result').textContent='サレンダー: '+fmt(Math.floor(h.bet/2))+' 返却';
    $('bj-betrow').hidden=false; $('bj-deal').textContent='再戦 DEAL'; bjRender(false); bj=null; checkGameOver(); }
 }; });
$('bj-deal').onclick=bjStart;
/* ===== BACCARAT ===== */
var bacChoice='player';
document.querySelectorAll('[data-bac]').forEach(function(b){ b.onclick=function(){ bacChoice=b.getAttribute('data-bac'); sClick();
  document.querySelectorAll('[data-bac]').forEach(function(x){x.classList.toggle('sel', x===b);}); }; });
document.querySelector('[data-bac="player"]').classList.add('sel');
$('bac-deal').onclick=function(){ var bet=takeBet(); if(!bet) return; sChip(); sDeal();
  var deck=newDeck(); var di=0; function draw(){ return deck[di++]; }
  var p=[draw(),draw()], bk=[draw(),draw()];
  renderCards($('bac-player'), p); renderCards($('bac-banker'), bk);
  $('bac-pscore').textContent=bacVal(p); $('bac-bscore').textContent=bacVal(bk);
  setTimeout(function(){ var res=baccaratPlay(p, bk, draw);
    renderCards($('bac-player'), res.player); renderCards($('bac-banker'), res.banker);
    $('bac-pscore').textContent=res.pv; $('bac-bscore').textContent=res.bv;
    var ret=baccaratPayout(bacChoice, bet, res.winner);
    var name={player:'PLAYER',banker:'BANKER',tie:'TIE'}[res.winner];
    if(ret>0){ settle(ret); $('bac-result').textContent=name+' の勝ち 払戻 '+fmt(ret); if(ret>bet) sWin(); } else { $('bac-result').textContent=name+' の勝ち'; sLose(); }
    checkGameOver(); }, 550); };
/* ===== POKER (Heads-up Hold'em) ===== */
var pk=null;
function pkRender(showCpu){ renderCards($('pk-cpu'), pk.cpu, !showCpu); renderCards($('pk-board'), pk.board); renderCards($('pk-player'), pk.player);
  $('pk-pot').textContent='POT '+fmt(pk.pot)+' / あなたの投入 '+fmt(pk.pTotal);
  $('pk-cpu-info').textContent='投入 '+fmt(pk.cTotal); $('pk-you-info').textContent='';
  var toCall=Math.max(0, pk.cBet-pk.pBet);
  $('pk-checkcall').textContent = toCall>0 ? 'CALL '+fmt(toCall) : 'CHECK'; }
function pkCpuStrength(){ // 0..1 rough
  var cards=pk.cpu.concat(pk.board);
  if(pk.board.length===0){ var r1=pk.cpu[0].r, r2=pk.cpu[1].r; var pair=r1===r2?0.35:0; var high=Math.max(r1,r2)/14*0.4; var suited=pk.cpu[0].s===pk.cpu[1].s?0.08:0; return Math.min(1, pair+high+suited+Math.random()*0.15); }
  var sc=evalBest(cards); return Math.min(1, 0.15 + sc[0]*0.11 + Math.random()*0.12); }
function pkEndHand(msg, credit){ settle(credit||0); $('pk-result').textContent=msg+(credit?'\n払戻 '+fmt(credit):'');
  pkRender(true); $('pk-actions').hidden=true; $('pk-betrow').hidden=false; $('pk-deal').textContent='再戦 ハンド開始'; pk=null; checkGameOver(); }
function pkAdvance(){ pk.pBet=0; pk.cBet=0; pk.pActed=false; pk.cActed=false;
  if(pk.street===0){ pk.street=1; pk.board.push(pk.deck.pop(),pk.deck.pop(),pk.deck.pop()); }
  else if(pk.street===1){ pk.street=2; pk.board.push(pk.deck.pop()); }
  else if(pk.street===2){ pk.street=3; pk.board.push(pk.deck.pop()); }
  else { pkShowdown(); return; }
  $('pk-result').textContent=['プリフロップ','フロップ','ターン','リバー'][pk.street];
  pkRender(false);
  // postflop: CPU acts first (player is button)
  pkCpuTurn(); }
function pkShowdown(){ var ps=evalBest(pk.player.concat(pk.board)), cs=evalBest(pk.cpu.concat(pk.board)); var cmp=cmpScore(ps,cs);
  var pn=HAND_NAMES[ps[0]], cn=HAND_NAMES[cs[0]];
  if(cmp>0) pkEndHand('あなたの '+pn+' vs CPU '+cn+' — 勝ち', pk.pot);
  else if(cmp<0) pkEndHand('あなたの '+pn+' vs CPU '+cn+' — 負け', 0);
  else pkEndHand('引き分け（'+pn+'）チョップ', Math.floor(pk.pot/2)); }
function pkCheckStreetEnd(){ if(pk.pBet===pk.cBet && pk.pActed && pk.cActed){ pkAdvance(); return true; } return false; }
function pkCpuTurn(){ if(!pk) return; var toCall=pk.pBet-pk.cBet; var str=pkCpuStrength();
  setTimeout(function(){ if(!pk) return;
    if(toCall>0 && str<0.28){ pkEndHand('CPUがフォールド。あなたの勝ち', pk.pot); return; }
    if(str>0.78 && Math.random()<0.6){ // raise by 1000 over player's bet
      var target=pk.pBet+1000; var add=target-pk.cBet; pk.cBet=target; pk.pot+=add; pk.cTotal+=add; pk.cActed=true; pk.pActed=false;
      $('pk-result').textContent='CPU RAISE'; pkRender(false); return; }
    if(toCall>0){ pk.pot+=toCall; pk.cTotal+=toCall; pk.cBet+=toCall; }
    pk.cActed=true; pkRender(false); pkCheckStreetEnd(); }, 350); }
$('pk-deal').onclick=function(){ if(state.balance<500){ notice('ブラインド分の所持金がありません'); return; } sChip();
  var deck=newDeck();
  sDeal(); pk={ deck:deck, player:[deck.pop(),deck.pop()], cpu:[deck.pop(),deck.pop()], board:[], street:0,
       pot:0, pBet:0, cBet:0, pTotal:0, cTotal:0, pActed:false, cActed:false };
  var sb=Math.min(500, state.balance); addBalance(-sb); pk.pBet=sb; pk.pTotal=sb; pk.pot+=sb;
  pk.cBet=1000; pk.cTotal=1000; pk.pot+=1000; // CPU blind is house money
  $('pk-betrow').hidden=true; $('pk-actions').hidden=false; $('pk-result').textContent='プリフロップ: あなたSB 500 / CPU BB 1,000';
  pkRender(false); };
document.querySelectorAll('[data-pk]').forEach(function(b){ b.onclick=function(){ if(!pk) return; var a=b.getAttribute('data-pk'); sClick();
  if(a==='fold'){ pkEndHand('フォールドしました', 0); return; }
  if(a==='checkcall'){ var toCall=Math.max(0, pk.cBet-pk.pBet); var pay=Math.min(toCall, state.balance);
    if(pay>0) addBalance(-pay); pk.pBet+=pay; pk.pTotal+=pay; pk.pot+=pay; pk.pActed=true; pkRender(false);
    if(!pkCheckStreetEnd()) pkCpuTurn(); return; }
  if(a==='raise'){ var target=pk.cBet+1000; var need=target-pk.pBet; var pay2=Math.min(need, state.balance);
    if(pay2<=0){ notice('レイズ分の所持金がありません'); return; }
    addBalance(-pay2); pk.pBet+=pay2; pk.pTotal+=pay2; pk.pot+=pay2; pk.pActed=true; pk.cActed=false; pkRender(false); pkCpuTurn(); return; }
 }; });
/* init */
load(); if(state && state.gameOver) state=null;
betAmount = (state && state.lastBet) || 1000;
renderBetBars(); renderStart(); refreshHud(); show('screen-start');
if(state && !state.gameOver){ /* 開始画面で「つづきから」を表示。デイリーはロビー入場時に判定 */ }
if('serviceWorker' in navigator){ navigator.serviceWorker.register('sw.js?v=4').catch(function(){}); }
})();
}
