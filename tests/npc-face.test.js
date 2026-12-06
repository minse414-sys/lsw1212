import assert from 'node:assert/strict'
import test from 'node:test'
import { Group } from 'three'
import { express } from '../src/npc/expression.js'
import { faceFrontAt } from '../src/npc/face.js'
import { person } from '../src/world/models.js'

test('eyes follow the recessed face surface and blink with the lids',()=>{
 const id=5
 const npc={id,...person(new Group(),id)}
 for(const {globe} of npc.face.eyes){
  const positions=globe.geometry.attributes.position
  const closed=globe.geometry.morphAttributes.position[0]
  const stride=29
  for(let i=0;i<positions.count;i++){
   const x=positions.getX(i),y=positions.getY(i)
   assert.ok(positions.getZ(i)-faceFrontAt(x,y,id)<.002)
   assert.ok(Math.abs(closed.getY(i)-closed.getY(i%stride))<1e-6)
  }
 }
 express(npc,1/60,0,false,false,null,{blink:1,gazeX:.25})
 for(const {globe,gaze} of npc.face.eyes){
  assert.equal(globe.visible,false)
  assert.equal(globe.morphTargetInfluences[0],1)
  assert.ok(gaze.x>0)
 }
})
