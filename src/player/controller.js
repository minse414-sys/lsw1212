import * as T from 'three'
export function createPlayer(camera,world,settings,onStep) {
 const keys=new Set()
 const position=new T.Vector3()
 let yaw=0,pitch=0,vertical=0,height=0,ground=0,phase=0,step=0
 const direction=new T.Vector3()
 function reset(saved){
  position.set(saved?.x??.5,saved?.y??0,saved?.z??17.5)
  yaw=saved?.yaw??0;pitch=saved?.pitch??0
  height=0;vertical=0;ground=position.y;phase=0;keys.clear()
 }
 function look(x,y){
  yaw-=x*settings.sensitivity*.0018
  pitch=T.MathUtils.clamp(pitch-y*settings.sensitivity*.0018,-1.49,1.49)
 }
 function update(dt,active,stats,shoes){
  const walk=new T.Vector2(Number(keys.has('KeyD'))-Number(keys.has('KeyA')),Number(keys.has('KeyS'))-Number(keys.has('KeyW')))
  const moving=active&&walk.lengthSq()>0
  const running=moving&&(keys.has('ShiftLeft')||keys.has('ShiftRight'))&&stats.energy>6
  if(moving){
   walk.normalize()
   direction.set(walk.x,0,walk.y).applyAxisAngle(T.Object3D.DEFAULT_UP,yaw)
   const speed=(running?6.3:3.85)*(shoes?1.15:1)
   const dx=direction.x*dt*speed,dz=direction.z*dt*speed
   if(!world.blocked(position.x+dx,position.z,ground))position.x+=dx
   if(!world.blocked(position.x,position.z+dz,ground))position.z+=dz
   if(running)stats.energy=Math.max(0,stats.energy-dt*.85)
   phase+=dt*(running?16:10);step+=dt
   if(step>(running?.28:.44)&&height<.1){onStep(running);step=0}
  }else phase*=Math.pow(.05,dt)
  if(active){
   ground=world.floorAt(position.x,position.z,ground)
   if(keys.delete('Space')&&height===0)vertical=4
   vertical-=12*dt
   height=Math.max(0,height+vertical*dt)
   if(height===0)vertical=0
   position.y=T.MathUtils.lerp(position.y,ground,1-Math.exp(-22*dt))
  }
  camera.position.set(position.x,position.y+1.65+height+(settings.bob&&moving?Math.sin(phase)*(running?.054:.025):0),position.z)
  camera.rotation.set(pitch,yaw,settings.bob&&running?Math.cos(phase)*.013:0,'YXZ')
 }
 const snapshot=()=>({x:position.x,y:ground,z:position.z,yaw,pitch})
 return {keys,position,reset,look,update,snapshot}
}
