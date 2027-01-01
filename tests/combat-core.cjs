const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../app/src/main/assets/game/game.js'),'utf8');
const ids=new Map();
function element(){return {style:{},dataset:{},children:[],classList:{add(){},remove(){},toggle(){}},addEventListener(){},setAttribute(){},removeAttribute(){},querySelectorAll(){return[]},getContext(){return {}},append(){},appendChild(){},remove(){},replaceChildren(){},focus(){},hidden:false}}
const document={getElementById(id){if(!ids.has(id))ids.set(id,element());return ids.get(id)},querySelectorAll(){return[]},addEventListener(){},createElement:element};
const context=vm.createContext({document,Image:class{},console:{info(){}},setTimeout(){},clearTimeout(){},cancelAnimationFrame(){},requestAnimationFrame(){},Math});
vm.runInContext(src.replace(/\}\)\(\);\s*$/, `globalThis.__test={
 COMBAT_STATS, ENEMY_STATS, PARTY_VITALS, calcularVidaMaxima, calcularDanioBasePorEstadistica,
 calcularDanioBaseAtaque, calcularDanio, calcularProbabilidadImpacto, calcularResistenciaMagica,
 prepararAccionesAdicionales, buildRoundQueue, registrarAccionCompletada, iniciativaAcumulada,
 speedOf, getPlayerCombatants, getEnemyCombatants,
 join(){joinActive=true;}, round(){return roundNumber}, queue(){return extraActionQueue.map(x=>x.id)}, consume(id){iniciativaAcumulada[id]-=UMBRAL_INICIATIVA_ADICIONAL;registrarAccionCompletada(id)},
 records(){return roundActionRecords}, opening(){return chooseOpeningPlayer()?.id}
};})();`),context);
const t=context.__test;
assert.equal(t.calcularVidaMaxima(0),500);assert.equal(t.calcularVidaMaxima(11),1000);assert.equal(t.calcularVidaMaxima(20),2500);
assert.equal(t.PARTY_VITALS.phantom.currentHp,950);assert.equal(t.PARTY_VITALS.jenna.currentHp,850);assert.equal(t.PARTY_VITALS.karen.currentHp,1000);
assert.equal(t.calcularDanioBaseAtaque(t.COMBAT_STATS.phantom,'fisico'),197);assert.equal(t.calcularDanioBaseAtaque(t.COMBAT_STATS.jenna,'fisico'),217);assert.equal(t.calcularDanioBaseAtaque(t.COMBAT_STATS.phantom,'magico'),230);
assert.equal(t.calcularDanio(200,100,'fisico',{defensa:10,magia:0},()=>.5).danio,225);
const guard=t.calcularDanio(200,100,'fisico',{defensa:10,magia:0},()=>.5,true);assert.equal(guard.danio,53);assert.equal(guard.esCritico,false);
assert.equal(t.calcularProbabilidadImpacto(50,99),33.333333);assert.equal(t.calcularResistenciaMagica(20,1),.5);
t.join();assert.equal(t.opening(),'jenna');assert.equal(t.ENEMY_STATS.trainingDummy.speed,2);
let counts=[];
for(let i=1;i<=6;i++){
 t.buildRoundQueue();
 for(const c of [...t.getPlayerCombatants(),...t.getEnemyCombatants()]) t.registrarAccionCompletada(c.id);
 t.prepararAccionesAdicionales();
 const extra=Array.from(t.queue());
 assert(!extra.includes('trainingDummy'));
 if(extra.includes('jenna')){counts.push(i);t.consume('jenna')}
 if(extra.includes('phantom'))t.consume('phantom');
 assert(t.records().jenna.accionesEjecutadas<=2);
}
assert.deepEqual(counts,[3,6]);assert.equal(t.iniciativaAcumulada.jenna,2);
console.log('PASS: curvas, perfiles, daño físico/mágico, crítico, bloqueo, impacto mínimo, iniciativa de Jenna (rondas 3 y 6), límite de Dummy.');
