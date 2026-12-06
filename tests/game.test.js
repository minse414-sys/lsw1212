import test from 'node:test'
import assert from 'node:assert/strict'
import { Scene } from 'three'
import { benefits, stages } from '../src/data/content.js'
import { customers } from '../src/data/customers.js'
import { reactions } from '../src/data/reactions.js'
import { reactionVariants, situationalLines } from '../src/data/reactionVariants.js'
import { makeTemper, mouthCue, replyDelay, updateTemper } from '../src/npc/behavior.js'
import { detour } from '../src/npc/navigation.js'
import { createDialogue, evaluate } from '../src/dialogue/session.js'
import { createDirector } from '../src/events/director.js'
import { defaults, erase, load, save, statsDefaults } from '../src/systems/save.js'
import { createStation } from '../src/world/station.js'
import { createCrowd } from '../src/npc/crowd.js'

function talk(record,stage=0,finished=()=>{}) {
 const npc={...record,trust:Math.max(24,record.trust-stage),patience:Math.max(50,record.patience-stage),cards:Math.min(8,record.cards+Math.floor(stage/2))}
 const stats=statsDefaults()
 if(stage>=7){stats.talk=55;stats.product=55}
 return createDialogue(npc,{stage,stats,onLine(){},finish:finished,close(){}})
}
function informed(session) {
 const keyIndex=Object.keys(benefits).indexOf(session.state.npc.preference)
 const page=keyIndex<3?[keyIndex]:keyIndex<6?[3,keyIndex-3]:[3,3,0]
 for(const index of [[1,3,8].includes(session.state.npc.type)?1:0,0,0,...page,0,1,0,0])session.choose(index)
}
test('content contains ten targets, 34 customers, 18 personality traits and at least 300 distinct reactions',()=>{
 assert.deepEqual(stages.map(s=>s.goal),[3,5,7,8,10,12,13,15,17,20])
 assert.equal(new Set(customers.map(n=>n.name)).size,34)
 assert.equal(new Set(customers.map(n=>n.type)).size,12)
 assert.equal(new Set(customers.map(n=>n.secondary)).size,6)
 assert.ok(new Set([reactions,reactionVariants,situationalLines].flatMap(table=>Object.values(table).flat()).filter(Boolean)).size>=300)
})
test('busy work changes availability, and previous visits change the greeting',()=>{
 const npc={...customers[4],activity:'컴퓨터 사용'}
 npc.temper=makeTemper(npc);npc.temper.busy=83
 const busy=talk(npc)
 busy.choose(0)
 assert.equal(busy.state.outcome,'deferred')
 npc.memory={visits:1,revealed:{drive:'자동차'},seen:[]}
 npc.activity='휴식'
 const returned=talk(npc)
 assert.match(returned.state.line,/아까|지난번|다시/)
 assert.equal(returned.state.revealed.drive,'자동차')
 updateTemper(npc,10,.7)
 assert.ok(npc.temper.busy<83)
 assert.ok(replyDelay(npc,'thinking',2)<replyDelay(npc,'thinking',1))
 assert.ok(replyDelay(npc,'thinking')>replyDelay(npc,'amused'))
 assert.ok(mouthCue('오',0).round>mouthCue('아',0).round)
 assert.equal(mouthCue(' ',0).open,0)
})
test('local navigation detours around a blocked direct path',()=>{
 const blocked=(x,z)=>x>.2&&x<1.1&&Math.abs(z)<.24
 const route=detour({x:0,z:0},{x:1.84,z:0},blocked)
 assert.ok(route.some(point=>Math.abs(point.z)>.24))
 assert.ok(route.every(point=>!blocked(point.x,point.z)))
 assert.ok(Math.abs(route.at(-1).x-1.84)<.5)
})
test('matching benefits and exact terms allow deterministic consent at every stage',()=>{
 for(const [stage,config] of stages.entries()){
  const ready=customers.slice(0,config.count).reduce((sum,npc)=>{
   const dialogue=talk(npc,stage)
   informed(dialogue)
   return sum+Number(dialogue.state.consent)
  },0)
  assert.ok(ready>=config.goal+5,'stage '+(stage+1)+' has '+ready+' customers who consent')
 }
})
test('clear refusal ends dialogue without any card or debit authorization',()=>{
 const dialogue=talk(customers[11])
 dialogue.choose(0)
 assert.equal(dialogue.state.outcome,'refused')
 assert.equal(dialogue.state.consent,false)
 assert.equal(dialogue.state.rent,undefined)
})
test('some first-day customers refuse both greetings while busy customers accept a short intro',()=>{
 for(const greeting of [0,1]){
  const unavailable=talk(customers[5])
  unavailable.choose(greeting)
  assert.equal(unavailable.state.outcome,'refused')
 }
 const busy=talk(customers[3])
 busy.choose(0)
 assert.equal(busy.state.outcome,'refused')
 const brief=talk(customers[3])
 brief.choose(1)
 assert.equal(brief.state.page,'discover')
})
test('a card can only be issued after explaining terms and receiving consent',()=>{
 const dialogue=talk(customers[2])
 dialogue.choose(0);dialogue.choose(1);dialogue.choose(1)
 for(let i=0;i<4;i++)dialogue.choose(1)
 assert.equal(dialogue.state.conditions,false)
 assert.equal(dialogue.state.consent,false)
 dialogue.end()
 assert.equal(dialogue.state.outcome,'withdrawn')
})
test('explicit debit refusal still allows issuing the previously accepted card',()=>{
 let results=0
 const dialogue=talk(customers[2],0,()=>results++)
 informed(dialogue)
 assert.equal(dialogue.state.consent,true)
 dialogue.choose(2)
 assert.equal(dialogue.state.gas,undefined)
 assert.equal(dialogue.state.outcome,undefined)
 dialogue.choose(0)
 assert.equal(dialogue.state.outcome,'issued')
 assert.equal(results,1)
 assert.equal(evaluate(dialogue.state).grade,'S')
})
test('cashback appears in terms and interests cash-preferring customers without enrolling them',()=>{
 const fan=talk(customers[7])
 fan.choose(0);fan.choose(0);fan.choose(0)
 assert.ok(fan.options().every(option=>!option.label.includes('캐시백')&&!option.label.includes('주거비')))
 fan.choose(3)
 assert.ok(fan.options().every(option=>!option.label.includes('캐시백')&&!option.label.includes('주거비')))
 for(const step of [2,0,1,0])fan.choose(step)
 assert.match(fan.state.player,/이번 달에 40만원.*현금 7만원.*총 11만원/)
 assert.equal(fan.state.revealed.cashback,true)
 assert.equal(fan.state.consent,false)
 assert.equal(fan.state.rent,undefined)
 assert.equal(fan.state.gas,undefined)
 fan.choose(0)
 fan.choose(1)
 assert.equal(fan.state.rent,true)
 assert.equal(fan.state.gas,undefined)
 fan.choose(1)
 assert.equal(fan.state.gas,true)
})
test('event markers are persisted and do not replay',()=>{
 const called=[]
 const handlers=Object.fromEntries(['lunch','afternoon','shift','message','dispatch','rival'].map(name=>[name,()=>called.push(name)]))
 const day={eventAt:.23,marks:[]}
 createDirector(day,5,handlers).update(.95)
 assert.equal(called.length,8)
 createDirector(day,5,handlers).update(.95)
 assert.equal(called.length,8)
})
test('versioned save restores the prior valid copy after damaged primary data',()=>{
 const storage=new Map()
 globalThis.localStorage={getItem:key=>storage.get(key)||null,setItem:(key,value)=>storage.set(key,value),removeItem:key=>storage.delete(key)}
 const profile=defaults()
 profile.cash=42;save(profile)
 profile.cash=80;save(profile)
 assert.equal(load().cash,80)
 storage.set('sales-simulator-save','invalid JSON')
 const warn=console.warn
 try{console.warn=()=>{};assert.equal(load().cash,42)}finally{console.warn=warn}
 erase()
 assert.equal(load().cash,0)
})
test('station has both floors, open and closed doors, collision, and a traversable stair route',()=>{
 const before=globalThis.document
 globalThis.document={createElement:()=>({getContext:()=>({fillRect(){},strokeRect(){},fillText(){}})})}
 try {
  const scene=new Scene()
  const station=createStation(scene)
  assert.equal(station.rooms.length,12)
  assert.equal(station.blocked(-30,0,0),true)
  assert.equal(station.blocked(5,2.2,0),true)
  const front=station.doors.find(door=>door.label==='정문')
  assert.equal(station.blocked(0,12.5,0),false)
  front.angle=0
  assert.equal(station.blocked(0,12.5,0),true)
  const shutter=station.doors.find(door=>door.label==='차량 출입구')
  assert.equal(station.blocked(-12,-12.5,0),false)
  shutter.angle=0;shutter.updatePose()
  assert.equal(station.blocked(-12,-12.5,0),true)
  assert.equal(shutter.pivot.scale.y,1)
  shutter.angle=-Math.PI/2;shutter.updatePose()
  assert.equal(station.blocked(-12,-12.5,0),false)
  let floor=0
  for(let x=17.6;x<22.5;x+=.05){
   assert.equal(station.blocked(x,0,floor),false)
   floor=station.floorAt(x,0,floor)
  }
  assert.equal(floor,3.7)
  const crowd=createCrowd(scene,station,()=>{})
  crowd.reset(14,{},0,0,1024)
  assert.equal(crowd.npcs.filter(npc=>npc.group.visible).length,14)
  assert.equal(typeof crowd.npcs[2].phone,'number')
  assert.equal(typeof crowd.npcs[2].phoneProp.visible,'boolean')
  assert.equal(crowd.npcs[2].fingers.flat().length,10)
  assert.notEqual(crowd.npcs[2].head.userData.look.children[0].geometry,crowd.npcs[3].head.userData.look.children[0].geometry)
  const opening=crowd.npcs.slice(0,14).map(npc=>[npc.lookPreset.visualId,...npc.group.position.toArray()])
  crowd.reset(14,{},0,0,1024)
  assert.deepEqual(crowd.npcs.slice(0,14).map(npc=>[npc.lookPreset.visualId,...npc.group.position.toArray()]),opening)
  crowd.reset(32,{},9,0,2048)
  assert.notDeepEqual(crowd.npcs.slice(0,14).map(npc=>npc.lookPreset.visualId),opening.map(([id])=>id))
  assert.notDeepEqual(crowd.npcs.slice(0,14).map(npc=>npc.group.position.toArray()),opening.map(([, ...position])=>position))
  assert.equal(new Set(crowd.npcs.slice(0,32).map(npc=>npc.lookPreset.visualId)).size,20)
  assert.ok(Math.max(...crowd.npcs.map(npc=>npc.arms[1].position.x))-Math.min(...crowd.npcs.map(npc=>npc.arms[1].position.x))>.06)
  const oldRooms=crowd.npcs.slice(-2).map(npc=>npc.room)
  for(const npc of crowd.npcs.slice(-2))assert.equal(crowd.arrive(npc),true)
  assert.ok(crowd.npcs.slice(-2).every((npc,index)=>npc.room!==oldRooms[index]))
  const active=crowd.npcs.filter(npc=>npc.group.visible)
  assert.equal(active.length,34)
  for(const [index,npc] of active.entries()){
   assert.ok(!station.blocked(npc.group.position.x,npc.group.position.z,npc.group.position.y,.32))
   for(const other of active.slice(index+1))assert.ok(npc.group.position.distanceTo(other.group.position)>=.82)
  }
  for(let x=22.49;x>17.5;x-=.05){
   assert.equal(station.blocked(x,1.7,floor),false)
   floor=station.floorAt(x,1.7,floor)
  }
  assert.equal(floor,3.7)
 }finally{globalThis.document=before}
})
