import * as T from 'three'
import { box, mesh, person, sign } from '../world/models.js'
import { customers } from '../data/customers.js'
import { activityFor, chooseRoom, makeTemper, updateTemper } from './behavior.js'
import { express } from './expression.js'
import { detour } from './navigation.js'
import { characterSkin } from './face.js'
const uniforms=[0x344b58,0x425949,0x514453,0x455c63,0x4c586f,0x576359]
const cupShape=new T.CylinderGeometry(.064,.05,.15,7)
const distantHead=new T.SphereGeometry(.113,9,6)
const chats=['교대 전에 장비 인수인계만 하고 갈게요.','오늘 점심은 국밥 어때요?','구급차 장비표 확인했어요?','아까 온 영업사원, 인턴이라던데요.','커피 한 잔 더 하실 분 있어요?','출동 기록은 제가 올려둘게요.']
function pose(npc,pace,dt,phase){
 const blend=1-Math.exp(-dt*12)
 npc.gaitWeight=T.MathUtils.lerp(npc.gaitWeight,Math.min(1,pace/.9),blend)
 if(pace>0)npc.stride+=dt*pace*(npc.dispatch?5.7:7.6)
 const gait=npc.gaitWeight
 const running=npc.dispatch?1.3:1
 const breath=Math.sin(phase*(1.7+npc.id%5*.07)+npc.id)
 npc.seated=T.MathUtils.lerp(npc.seated,npc.seatReady&&!npc.customer?1:0,1-Math.exp(-dt*5))
 npc.body.position.y=gait*(.016+.022*(1-Math.cos(npc.stride*2)))+breath*.0026*(1-gait)-npc.seated*.414
 npc.body.rotation.z=Math.sin(npc.stride)*.034*gait+Math.sin(phase*.39+npc.id)*.017*(1-gait)
 npc.body.rotation.x=.067*gait*running
 for(let i=0;i<2;i++){
  const step=npc.stride+i*Math.PI
  const forward=Math.sin(step)
  const lifting=Math.max(0,Math.cos(step))
  const hip=-forward*.34*gait*running-npc.seated*1.50
  const knee=(.045+.81*lifting**1.5)*gait*running+npc.seated*1.48
  npc.legs[i].rotation.x=T.MathUtils.lerp(npc.legs[i].rotation.x,hip,blend)
  npc.shins[i].rotation.x=T.MathUtils.lerp(npc.shins[i].rotation.x,knee,blend)
  npc.feet[i].rotation.x=T.MathUtils.lerp(npc.feet[i].rotation.x,-hip-knee*(npc.seated>.5?1:.63)-lifting*.10*gait,blend)
  const holding=/휴대폰|커피|물 마시기|전화|서류|무전기/.test(npc.activity)&&i===1&&!npc.customer
  const greeting=npc.handshake>0&&i===1
  const sip=holding&&/커피|물 마시기/.test(npc.activity)&&Math.sin(phase*.84+npc.id)>.61
  const gesturing=i===1&&(npc.chatTime>0||npc.customer&&['reject','amused','doubt'].includes(npc.expression))
  const idle=(1-gait)*Math.sin(phase*.79+npc.id+i)*.034
  const typing=npc.activity==='컴퓨터 사용'&&npc.seated>.62
  const stretch=npc.activity==='스트레칭'&&gait<.2&&!npc.customer
  const arm=greeting?-.88+Math.sin(phase*21)*.08:sip?-.72:typing?-.72:stretch?-1.5-Math.sin(phase*.7)*.7:holding&&gait<.3?-.35:gesturing?-.38+Math.sin(phase*3)*.10:forward*.28*gait+idle
  const forearm=greeting?-.38:sip?-1.82:typing?-.55+Math.sin(phase*15+i)*.038:holding&&gait<.3?-1.07:gesturing?-.75:-.10-.20*lifting*gait
  npc.arms[i].rotation.x=T.MathUtils.lerp(npc.arms[i].rotation.x,arm,blend)
  npc.forearms[i].rotation.x=T.MathUtils.lerp(npc.forearms[i].rotation.x,forearm,blend)
  npc.hands[i].rotation.x=T.MathUtils.lerp(npc.hands[i].rotation.x,holding?-.22:idle,blend)
  if(npc.head.visible)for(const [finger,digit] of npc.fingers[i].entries()){
   const grip=holding||greeting?-.63:typing?-.25+Math.sin(phase*17+finger)*.16:-.19+idle
   digit.rotation.x=T.MathUtils.lerp(digit.rotation.x,grip,blend)
  }
 }
}
export function createCrowd(scene,world,onAmbient){
 const npcs=customers.map(record=>{
  const model=person(scene,record.id,uniforms[record.id%uniforms.length],record.job,record.age)
  const hand=model.hands[1]
  const cup=mesh(hand,cupShape,0xe4d3a4,0,-.034,.053)
  const phoneProp=box(hand,0,-.042,.048,.067,.115,.025,0x647a7e)
  const folder=box(hand,0,-.079,.050,.15,.205,.025,0x9b8160)
  const proxyHead=new T.Mesh(distantHead,characterSkin(record.id,record.age))
  proxyHead.visible=false;proxyHead.position.y=1.58;proxyHead.scale.set(.95,1.24,.92);model.body.add(proxyHead)
  const done=sign(model.group,'✓ 발급 완료',0,2.13,0,1.22,.23,'#385844')
  done.visible=false
  return {...record,...model,cup,phoneProp,folder,proxyHead,done}
 })
 const rival=person(scene,99,0x685047)
 rival.group.visible=false
 const marker=sign(scene,'E  대화',0,0,0,.86,.22,'#b39248','#171a16');marker.visible=false
 const potential=new T.Vector3()
 let lastChat=-20
 function clearOfPeople(x,y,z,ignore,distance=.82){
  const actors=rival.group.visible?[...npcs,rival]:npcs
  return actors.every(other=>{
   if(other===ignore||!other.group.visible)return true
   const p=other.group.position
   return Math.abs(y-p.y)>.5||(x-p.x)**2+(z-p.z)**2>=distance**2
  })
 }
 function spawn(npc,room){
  const lane=room.kind==='garage'?-2.55:0
  for(const dz of [0,.95,-.95,1.9,-1.9,2.85,-2.85]){
   for(const dx of [0,-1.1,1.1,-2.2,2.2,-3.3,3.3]){
    const x=room.x+lane+dx,z=room.z+dz
    if(world.blocked(x,z,room.y,.32)||!clearOfPeople(x,room.y,z,npc))continue
    npc.room=room;npc.destination=room;npc.route=[];npc.wait=3+npc.id%13
    npc.group.position.set(x,room.y,z);npc.group.visible=true
    return true
   }
  }
  return false
 }
 const route=(npc,room)=>{
  const old=npc.room
  if(!old)return
  const z=room.z
  const seats=world.seats.filter(seat=>Math.abs(seat.y-room.y)<.1&&Math.abs(seat.x-room.x)<5.7&&Math.abs(seat.z-z)<4&&clearOfPeople(seat.x,seat.y,seat.z,npc))
  npc.targetSeat=!npc.dispatch&&/식사|컴퓨터|회의|서류/.test(npc.activity)&&npc.id%2===0?seats[npc.id%Math.max(1,seats.length)]:null
  npc.seatReady=false
  const target=npc.targetSeat||{x:room.x+(room.kind==='garage'?-2.2:0)+(npc.id%3-1)*.59,z:z+(npc.id%2)*.86}
  const stairs=[{x:17.52,z:0},{x:22.49,z:0},{x:22.49,z:1.69},{x:17.52,z:1.69}]
  npc.route=old===room?[target]:[
   ...(old.kind==='garage'?[{x:old.x-2.2,z:-4.55}]:[]),
   {x:old.x,z:old.side*3.15},{x:old.x,z:0},...(old.floor===room.floor?[]:old.floor?[...stairs].reverse():stairs),
   {x:room.x,z:0},{x:room.x,z:room.side*3.15},
   ...(room.kind==='garage'?[{x:room.x-2.2,z:-4.55}]:[]),target
  ]
  npc.destination=room
 }
 function reset(count,states={},stage=0,shift=0){
  for(const npc of npcs)npc.group.visible=false
  rival.group.visible=false
  for(const npc of npcs){
   const record=customers[npc.id],visible=npc.id<count||npc.id>=34-shift
   Object.assign(npc,record,{cards:Math.min(8,record.cards+Math.floor(stage/2)),trust:Math.max(24,record.trust-stage),interest:record.interest,patience:Math.max(50,record.patience-stage),status:null,departed:false,referral:false,groupLead:false,temper:makeTemper(record),memory:null,...states[npc.id]})
   const slot=npc.id%12, room=world.rooms[slot]
   npc.room=room;npc.destination=room;npc.route=[];npc.wait=3+npc.id%13
   if(visible&&!npc.departed){
    if(!spawn(npc,room))world.rooms.some(candidate=>candidate.floor===room.floor&&spawn(npc,candidate))
   }
   npc.cycle=0;npc.activity=activityFor(npc,room,npc.cycle)
   npc.cup.visible=npc.activity==='커피 마시기'
   npc.phoneProp.visible=npc.activity==='휴대폰 보기'
   npc.done.visible=npc.status==='issued';npc.handshake=0;npc.dispatch=false
   npc.stride=npc.id*.9;npc.gaitWeight=0
   npc.expression='neutral';npc.speech=null;npc.chatTime=0;npc.chatPartner=null;npc.speed=0;npc.replan=0;npc.blinkClock=(npc.id%9)*.31;npc.seated=0;npc.seatReady=false;npc.targetSeat=null
  }
 }
 function arrive(npc){
  const room=world.rooms[npc.id%world.rooms.length]
  return spawn(npc,room)||world.rooms.some(candidate=>candidate.floor===room.floor&&spawn(npc,candidate))
 }
 function update(dt,camera,active,customer,focus,phase,progress=0,quality='medium',waiting=false){
  marker.visible=!!focus
  if(focus){
   marker.position.copy(focus.group.position);marker.position.y+=2.27;marker.quaternion.copy(camera.quaternion)
  }
  const listener=customer?npcs.find(n=>n!==customer&&n.group.visible&&!n.dispatch&&n.id%3===0&&n.group.position.distanceToSquared(customer.group.position)<5):null
  for(const npc of npcs){
   if(!npc.group.visible)continue
   const p=npc.group.position
   const distance=p.distanceToSquared(camera.position)
   const detailed=npc===customer||distance<({low:49,medium:144,high:256,ultra:484}[quality]||144)
   npc.head.visible=detailed;npc.proxyHead.visible=!detailed
   npc.hands.forEach(hand=>{hand.visible=detailed})
   if(distance>650&&npc!==customer&&npc!==focus&&!npc.dispatch)continue
   npc.done.quaternion.copy(npc.group.quaternion).invert().multiply(camera.quaternion)
   if(!active)continue
   npc.wait-=dt
   npc.replan-=dt;npc.chatTime=Math.max(0,npc.chatTime-dt)
   npc.customer=customer===npc
   updateTemper(npc,dt,progress)
   if(npc.handshake>0)npc.handshake-=dt
   let pace=0
   if(customer===npc||npc.handshake>0){
    const angle=Math.atan2(camera.position.x-p.x,camera.position.z-p.z)-npc.group.rotation.y
    npc.group.rotation.y+=Math.atan2(Math.sin(angle),Math.cos(angle))*(1-Math.exp(-dt*8))
   }else if(npc.route.length){
    const node=npc.route[0]
    potential.set(node.x-p.x,0,node.z-p.z)
    if(potential.length()<.12){
     npc.route.shift()
     if(!npc.route.length){
      npc.room=npc.destination;npc.wait=8+Math.random()*15
      npc.seatReady=!!npc.targetSeat
      if(npc.dispatch){npc.group.visible=false;npc.dispatch=false}
     }
    }else{
     potential.normalize()
     for(const other of npcs){
      if(other===npc||!other.group.visible)continue
      const dx=p.x-other.group.position.x,dz=p.z-other.group.position.z
      const distance=dx*dx+dz*dz
      if(Math.abs(p.y-other.group.position.y)<.5&&distance>.01&&distance<.49){
       potential.x+=dx*.34;potential.z+=dz*.34
      }
     }
     const max=p.x>17.8&&Math.abs(p.z)<2.2?.83:npc.dispatch?3.25:.91+npc.id%7*.093
     const speed=T.MathUtils.lerp(npc.speed,max,1-Math.exp(-dt*4.6))
     const px=p.x+potential.x*dt*speed,pz=p.z+potential.z*dt*speed
     const playerClear=Math.abs(camera.position.y-p.y-1.65)>.65||(px-camera.position.x)**2+(pz-camera.position.z)**2>.42
     if(!world.blocked(px,pz,p.y,.21)&&clearOfPeople(px,p.y,pz,npc,.64)&&playerClear){
      const angle=Math.atan2(potential.x,potential.z)-npc.group.rotation.y
      npc.group.rotation.y+=Math.atan2(Math.sin(angle),Math.cos(angle))*(1-Math.exp(-dt*13))
      p.set(px,world.floorAt(px,pz,p.y),pz);pace=speed
     }else if(npc.replan<=0){
      const door=world.doors.find(d=>!d.open&&Math.abs(d.y-p.y)<.3&&Math.hypot(d.x-p.x,d.z-p.z)<1.5)
      if(door)door.open=true
      else{
       const path=detour(p,node,(x,z)=>world.blocked(x,z,p.y,.23)||!clearOfPeople(x,p.y,z,npc,.65))
       if(path.length)npc.route.unshift(...path)
       else if(!npc.dispatch){npc.route=[];npc.wait=2+npc.id%3}
      }
      npc.replan=1.2
     }
    }
   }else if(npc.wait<0){
    const next=chooseRoom(npc,world.rooms,progress)
    const colleague=npcs.find(other=>other!==npc&&other!==customer&&other.group.visible&&!other.route.length&&!other.chatTime&&other.group.position.distanceToSquared(p)<4.5)
    if(colleague&&npc.cycle%3===0&&!npc.dispatch&&!npc.seatReady&&!colleague.seatReady){
     npc.cycle++
     npc.chatTime=colleague.chatTime=4+npc.id%3
     npc.chatPartner=colleague;colleague.chatPartner=npc
     npc.wait=colleague.wait=npc.chatTime+2
     npc.activity=colleague.activity='동료와 대화'
     if(distance<26&&!customer&&phase-lastChat>12){lastChat=phase;onAmbient('chat',npc.name,chats[npc.id%chats.length])}
    }else{
     npc.activity=activityFor(npc,next,++npc.cycle)
     route(npc,next)
     if(npc.id%4===0&&distance<40)onAmbient(npc.activity==='커피 마시기'?'coffee':'typing')
    }
   }
   npc.speed=T.MathUtils.lerp(npc.speed,pace,1-Math.exp(-dt*8))
   if(npc.seatReady&&!npc.customer){
    const angle=(npc.targetSeat?.yaw||0)-npc.group.rotation.y
    npc.group.rotation.y+=Math.atan2(Math.sin(angle),Math.cos(angle))*(1-Math.exp(-dt*8))
   }
   npc.cup.visible=/커피|물 마시기/.test(npc.activity)&&pace===0
   npc.phoneProp.visible=/휴대폰|전화/.test(npc.activity)&&pace===0
   npc.folder.visible=/서류|회의/.test(npc.activity)&&pace===0
   pose(npc,pace,dt,phase)
   if(detailed){
    express(npc,dt,phase,npc.customer,npc.customer&&waiting)
    const look=npc===listener?customer:npc.chatTime>0?npc.chatPartner:null
    if(look&&!npc.customer&&!pace){
     const delta=Math.atan2(look.group.position.x-p.x,look.group.position.z-p.z)-npc.group.rotation.y
     const yaw=Math.atan2(Math.sin(delta),Math.cos(delta))
     if(npc.chatTime>0)npc.group.rotation.y+=yaw*(1-Math.exp(-dt*4))
     npc.head.rotation.y=T.MathUtils.lerp(npc.head.rotation.y,T.MathUtils.clamp(yaw,-.52,.52),1-Math.exp(-dt*5))
    }
   }
  }
  if(rival.group.visible){
   rival.head.rotation.y=Math.sin(phase)*.33
   rival.arms[1].rotation.x=-.6+Math.sin(phase*3)*.36
  }
 }
 function gather(kind){
  for(const npc of npcs.filter(n=>n.group.visible&&n.room.floor===0&&n.id%3!==0)){
   npc.activity=kind==='dining'?'식사':'휴식'
   const room=world.rooms.find(r=>r.kind===kind);route(npc,room)
  }
 }
 function dispatch(){
  const room=world.rooms.find(r=>r.kind==='garage')
  const active=npcs.filter(n=>n.group.visible&&n.room.floor===0&&n.job!=='행정').slice(0,5)
  for(const npc of active){npc.dispatch=true;npc.activity='출동 준비';npc.departed=true;route(npc,room)}
  return active
 }
 function visit(){
  const npc=npcs.find(n=>n.group.visible&&n.room.kind==='lobby')||npcs.find(n=>n.group.visible)
  if(!npc)return
  const p=npc.group.position
  const spot=[[1,0],[-1,0],[0,1],[0,-1]].find(([dx,dz])=>!world.blocked(p.x+dx,p.z+dz,p.y,.32)&&clearOfPeople(p.x+dx,p.y,p.z+dz,rival))
  if(!spot)return
  const [dx,dz]=spot
  rival.group.position.set(p.x+dx,p.y,p.z+dz)
  rival.group.rotation.y=Math.atan2(-dx,-dz);npc.group.rotation.y=Math.atan2(dx,dz)
  npc.wait=12;npc.route=[];rival.group.visible=true
 }
 return {npcs,reset,update,gather,dispatch,visit,rival,arrive}
}
