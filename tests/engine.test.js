'use strict';
// Pruebas de lógica pura (motor de entrenos, acumuladores, zonas, formatos).
// Se ejecutan sobre el script inline de index.html cargado en un contexto de Node.
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadApp } = require('./helpers/load-app');

test('motor de entrenos, acumuladores y formatos', () => {
  const app = loadApp();
  const names = ['expandConstant','workoutTotals','makeRunner','makeAcc','accStroke','accHr','accSummary','hrZone','zonesFromHist','chartWindow','windowAverages','parseDur','fmtInt','fmtDec','fmtDur'];
  const F = app.ev('({' + names.join(',') + '})');
  const { expandConstant,workoutTotals,makeRunner,makeAcc,accStroke,accHr,accSummary,hrZone,zonesFromHist,chartWindow,windowAverages,parseDur,fmtInt,fmtDec,fmtDur } = F;

  const eq = (a, b, m) => assert.deepEqual(JSON.parse(JSON.stringify(a)), JSON.parse(JSON.stringify(b)), m);
  const near = (a, b, tol, m) => assert.ok(Math.abs(a - b) <= tol, m + ': ' + a + ' vs ' + b);

// expandConstant
let st=expandConstant({warm:300,cool:300,work:{by:'dist',v:500},rest:60,reps:4,pace:125});
eq(st.map(s=>s.k).join(','),'warm,work,rest,work,rest,work,rest,work,cool','const: orden de pasos (sin descanso tras la última)');
let tt=workoutTotals(st,125);eq([tt.n,tt.nWork,tt.workDist],[9,4,2000],'totales const dist');
near(tt.time,300+4*(500/500*125)+3*60+300,0,'tiempo total const');
let st2=expandConstant({warm:0,cool:0,work:{by:'time',v:240},rest:0,reps:1,pace:0});eq(st2.length,1,'una sola pieza');
// runner por tiempo con deriva cero y pausas
let r=makeRunner([{k:'work',by:'time',v:10,pace:0},{k:'rest',by:'time',v:5,pace:0},{k:'work',by:'dist',v:100,pace:0}]);
r.start(1000,50);
eq(r.update(5000,60),[], 'a los 4 s no hay eventos');
let p=r.progress(5000,60);near(p.left,6,1e-9,'quedan 6 s');
r.pause(5000);eq(r.update(30000,70),[], 'en pausa no avanza');
r.resume(30000); p=r.progress(30000,70);near(p.elapsed,4,1e-9,'tras 25 s de pausa siguen 4 s');
let ev=r.update(36000,80);eq(ev.map(e=>e.type+e.idx).join(','),'end0','fin del paso 0 a los 10 s de trabajo efectivo');
// el paso 1 (descanso) empezó exactamente en el instante teórico: t0 = 1000+10000+25000 de pausa
p=r.progress(36000,80);near(p.elapsed,0,1e-9,'descanso empieza sin deriva');
ev=r.update(41000,85);eq(ev.map(e=>e.type+e.idx).join(','),'end1','fin del descanso');
// paso de distancia: arranca con la distancia en ese momento y acumula
p=r.progress(41000,85);eq([p.unit,p.total,p.done],['m',100,0],'paso por distancia desde 0');
eq(r.update(60000,150),[], '65 m: sin evento');
ev=r.update(70000,190);eq(ev.map(e=>e.type).join(','),'end,done','completado por distancia y fin del entreno');
near(ev[0].distDone,100,0,'el evento informa 100 m');
// varios pasos de golpe (app en segundo plano)
r=makeRunner([{k:'work',by:'time',v:10},{k:'rest',by:'time',v:10},{k:'work',by:'time',v:10}]);r.start(0,0);
ev=r.update(25000,0);eq(ev.map(e=>e.type+(e.idx??'')).join(','),'end0,end1','dos pasos de golpe');
p=r.progress(25000,0);near(p.elapsed,5,1e-9,'sigue en el 3.º con 5 s');
// acumuladores
const cnt={dist:0,strokes:0};let a=makeAcc(cnt,0,0);
cnt.dist=500;cnt.strokes=60;accStroke(a,200);accStroke(a,100);accStroke(a,0);accHr(a,140);accHr(a,150);
let s=accSummary(a,cnt,125,130000);near(s.pace,125,1e-9,'ritmo = tiempo remando/distancia·500');near(s.power,150,1e-9,'potencia media ignora 0');eq(s.powerMax,200,'pot máx');near(s.spm,28.8,1e-9,'spm = palas/tiempo remando');near(s.hr,145,1e-9,'FC media');eq(s.hrMax,150,'FC máx');
eq(accSummary(makeAcc(cnt,125,0),cnt,125,1000).pace,null,'sin movimiento → ritmo null');
// zonas
eq([hrZone(100,185),hrZone(111,185),hrZone(130,185),hrZone(148,185),hrZone(167,185),hrZone(185,185),hrZone(0,185),hrZone(120,0)],[1,2,3,4,5,5,0,0],'zonas FC');
// parseDur / fmt
eq([parseDur('4:30'),parseDur('4'),parseDur('4,5'),parseDur('1:02:03'),isNaN(parseDur('x')),isNaN(parseDur(''))],[270,240,270,3723,true,true],'parseDur');
eq([fmtInt(1290),fmtInt(12480),fmtInt(500),fmtDec(26.54,1),fmtDec(null,1)],['1 290','12 480','500','26,5','--'],'formatos');
// ventana de la gráfica y medias
const pts=[];for(let i=0;i<40;i++)pts.push({ts:i*2500,pace:120,power:150+i%3,spm:24,hr:130+i,dist:i*10});
eq(chartWindow(pts,60000).length,25,'ventana de 60 s = 25 puntos');eq(chartWindow(pts,0).length,40,'ventana todo');
let w=windowAverages(chartWindow(pts,60000));near(w.pace,2.5/10*500,1e-9,'ritmo ventana 125');near(w.hr,157,1e-9,'FC ventana');
// pausa larga no cuenta
const q=[{ts:0,dist:0,power:100},{ts:2500,dist:10,power:100},{ts:62500,dist:10,power:100},{ts:65000,dist:20,power:100}];
near(windowAverages(q).pace,125,1e-9,'la pausa de 60 s no entra en el ritmo medio');
eq(zonesFromHist({100:10,120:20,150:30,180:5,0:99},185),[10,20,0,30,5],'zonesFromHist');eq(zonesFromHist({150:10},0),[0,0,0,0,0],'zonas sin FC máx');eq([fmtDur(75),fmtDur(0),fmtDur(3600)],['1:15','0:00','60:00'],'fmtDur');

});
