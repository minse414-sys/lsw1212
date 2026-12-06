import assert from 'node:assert/strict'
import test from 'node:test'
import { Group, Vector3 } from 'three'
import { customers } from '../src/data/customers.js'
import { appearancePresets } from '../src/npc/appearancePresets.js'
import { hairStyleFor, hairStyles } from '../src/npc/hairStyles.js'
import { posePerson, walkStyles } from '../src/npc/locomotion.js'
import { person } from '../src/world/models.js'

test('customer IDs keep the same hairstyle and the full roster includes all ten cuts',()=>{
 const first=customers.map(({id})=>hairStyleFor(id).name)
 const reversed=customers.slice().reverse().map(({id})=>hairStyleFor(id).name)
 assert.deepEqual(reversed.reverse(),first)
 assert.deepEqual(new Set(first),new Set(hairStyles.map(style=>style.name)))
})

test('a planted foot stays in place during a straight walk',()=>{
 const npc={id:1,...person(new Group(),1)}
 npc.setLook(appearancePresets[7])
 const ankle=new Vector3()
 const samples=[]
 const pace=1.12,dt=1/120
 for(let frame=0;frame<500;frame++){
  const time=frame*dt
  npc.group.position.z=time*pace
  posePerson(npc,pace,dt,time,walkStyles[0])
  if(time<2||npc.stride<.16||npc.stride>.42)continue
  npc.feet[0].getWorldPosition(ankle)
  samples.push({frame,z:ankle.z})
 }
 assert.ok(samples.length>30)
 for(const [i,current] of samples.entries()){
  const previous=samples[i-1]
  if(previous?.frame===current.frame-1)assert.ok(Math.abs(current.z-previous.z)<.001)
 }
})

test('the loose fist bends both finger joints more than the relaxed walk',()=>{
 const npc={id:8,...person(new Group(),8)}
 const animate=style=>{
  for(let i=0;i<150;i++)posePerson(npc,1.1,1/60,i/60,style)
  const {base,tip}=npc.fingers[0][2]
  return Math.abs(base.rotation.x)+Math.abs(tip.rotation.x)
 }
 const relaxed=animate(walkStyles[0])
 assert.ok(animate(walkStyles[1])-relaxed>.55)
})

test('the trouser crotch stays closed when the thighs rotate apart',()=>{
 const actor={id:2,...person(new Group(),2)}
 const trousers=actor.body.getObjectByName('trousers')
 const positions=trousers.geometry.attributes.position
 const seam=[]
 for(let i=0;i<positions.count;i++){
  if(Math.abs(positions.getX(i))<1e-7&&Math.abs(positions.getY(i)-.813)<1e-6&&Math.abs(positions.getZ(i))<1e-7)seam.push(i)
 }
 assert.equal(seam.length,2)
 actor.setLook(appearancePresets[7])
 actor.legs[0].rotation.x=-.65
 actor.legs[1].rotation.x=.42
 actor.group.updateWorldMatrix(true,true)
 const a=trousers.getVertexPosition(seam[0],new Vector3())
 const b=trousers.getVertexPosition(seam[1],new Vector3())
 assert.ok(a.distanceTo(b)<1e-6)
})
