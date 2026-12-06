import * as T from 'three'
import { box, sign } from './models.js'

const glazing=new T.MeshPhysicalMaterial({
 color:0x8faab4,roughness:.19,metalness:.06,transparent:true,opacity:.36,depthWrite:false,
})

export function glass(parent,x,y,z,w,h,d){
 const pane=box(parent,x,y,z,w,h,d,0x8faab4)
 pane.material=glazing;pane.castShadow=false
 return pane
}

export function facade(parent,solid){
 const b=(...args)=>box(parent,...args)
 const frame=0x343b42,stone=0xb0b3ad,accent=0xa32e27
 for(const side of [-1,1]){
  const z=side*12.66
  for(const x of [-18,-12,-6,6,12,18]){
   if(side===-1&&x===-12)continue
   if(side===1&&x===12){
    b(x,5.65,z,.58,3.32,.22,stone)
    b(x,1.67,z,2.68,3.22,.20,stone)
   }else b(x,3.70,z,.54,7.18,.24,stone)
  }
  b(0,7.36,z,36.44,.28,.31,frame)
  b(0,4.05,z,36.22,.51,.19,stone)
  b(0,3.78,z,36.28,.073,.23,frame)
  for(const x of [-12,0,12]){
   for(const dx of [-3.94,3.94]){
    for(const y of [1.74,5.44]){
     const cx=x+dx
     for(const dy of [-.81,.81])b(cx,y+dy,z,1.40,.09,.17,frame)
     for(const ox of [-.66,.66])b(cx+ox,y,z,.085,1.62,.19,frame)
     b(cx,y-.83,z+side*.08,1.53,.086,.26,0x8b938f)
    }
   }
  }
 }

 b(0,3.38,13.45,9.25,.25,2.12,frame)
 b(0,3.28,14.25,9.25,.114,.44,accent)
 b(0,3.21,13.52,8.98,.055,1.80,0xd4d7d0)
 for(const x of [-3.98,3.98]){
  solid(x,1.61,14.01,.22,3.22,.23,0x626c70)
  b(x,.16,14.01,.37,.32,.35,frame)
 }
 for(const x of [-2.65,0,2.65])b(x,3.174,13.54,1.16,.052,.15,0xf0eee3)
 sign(parent,'창원 용마소방서',0,4.69,12.79,6.40,.61,'#303841','#f3f2ea')
 sign(parent,'119',-5.43,4.69,12.80,1.60,.66,'#a32e27','#fff5e8')
 sign(parent,'민원 안내 · 정문',0,2.89,12.779,2.32,.28,'#414b51','#f4f2e9')

 for(const x of [-5.5,5.5]){
  b(x,.075,14.94,4.2,.17,3.3,0xb1b2a8)
  b(x,.144,13.55,4.24,.16,.17,0x808680)
 }
 b(0,-.007,14.38,3.02,.026,3.88,0xadaca1)
 for(let y=0;y<5;y++)b(0,.01,12.78+y*.51,3.04,.01,.026,0x93968c)
 for(const x of [-1.48,1.48])b(x,.015,12.80,.17,.02,.52,0xd5a349)
 b(14.7,1.25,15.27,.14,2.5,.15,0x677377)
 sign(parent,'방문객 주차',14.7,2.27,15.39,1.84,.32,'#375468','#f2f5ef')
 b(-12,-.022,-15.5,7.5,.049,6,0xa6a8a1)
 for(const side of [-1,1]){
  b(-12+side*2.25,.006,-15.85,.084,.015,6.3,0xd6a448)
  b(-12+side*2.05,1.59,-12.68,.25,3.18,.23,accent)
 }
 b(-12,3.13,-12.70,4.38,.31,.31,accent)
 sign(parent,'119 출동 차고',-12,3.14,-12.878,3.48,.34,'#a32e27','#fff5e8').rotation.y=Math.PI
}

export function garageInterior(parent,solid,x,y,z){
 const b=(...args)=>box(parent,...args)
 b(x,y+.006,z,11.78,.019,9.99,0x74797d)
 for(const side of [-1,1]){
  b(x+side*2.07,y+.019,z,.057,.012,9.7,0xdfb34e)
  b(x+side*1.70,y+.021,z+1.28,.11,.013,.76,0xc29c45)
 }
 b(x,y+.022,z+3.41,4.03,.012,.21,0x3e454b)
 for(let i=0;i<18;i++)b(x-1.89+i*.221,y+.029,z+3.41,.024,.009,.19,0x777d7e)
 const rack=x+5.48
 solid(rack,y+.91,z-.79,.50,1.82,2.45,0x3c474e)
 for(const h of [.23,.79,1.40,1.85])b(rack-.23,y+h,z-.79,.09,.061,2.43,0x68737a)
 for(let i=0;i<5;i++){
  const slot=z-1.76+i*.44
  b(rack-.27,y+.44,slot,.10,.37,.35,i%2?0xb6a680:0x84775b)
  b(rack-.30,y+1.01,slot,.10,.34,.28,i%2?0x985333:0xc69337)
 }
 sign(parent,'장비 보관',x+5.19,y+1.98,z-.79,1.17,.23,'#313b44','#f4eada').rotation.y=-Math.PI/2
 sign(parent,'출동 장비 점검',x+3.55,y+2.44,z-5.01,2.38,.36,'#414b51','#f4f0e5')
}

export function lobbyInterior(parent,solid,x,y,z){
 const b=(...args)=>box(parent,...args)
 b(x,y+3.455,z,11.86,.11,10.0,0xd6d7ce)
 for(let i=-5;i<=5;i++)b(x+i*1.04,y+3.396,z,.016,.015,9.87,0xaab0ac)
 for(let i=-4;i<=4;i++)b(x,y+3.396,z+i*1.08,11.74,.015,.017,0xaab0ac)
 for(const dx of [-3,0,3])for(const dz of [-2.2,1.7])b(x+dx,y+3.375,z+dz,1.25,.050,.65,0xf1eee1)
 b(x,y+.012,z+3.47,2.48,.016,1.38,0x38424b)
 b(x,y+.022,z+3.47,2.17,.008,1.13,0x555f68)
 sign(parent,'층별 안내   1F 민원실   2F 회의실',x+3.30,y+2.07,z-4.98,3.31,.40,'#3d4b54','#f0f0e8')
 sign(parent,'민원 안내',x+3.29,y+1.05,z+1.51,1.07,.24,'#424a4e','#f4f2e7')
 solid(x-4.95,y+.26,z-.90,.57,.51,2.56,0x5c656b)
 b(x-5.21,y+.66,z-.90,.11,.62,2.53,0x697980)
 for(const dz of [-2.0,.17])b(x-4.90,y+.57,z+dz,.42,.07,.064,0x464f54)
}

export function officeInterior(parent,x,y,z){
 const b=(...args)=>box(parent,...args)
 const wall=z-4.99
 b(x+1.62,y+2.05,wall,4.66,1.19,.11,0x555d61)
 for(let i=0;i<3;i++){
  const cx=x+.18+i*1.43
  sign(parent,['출동 현황','차량 상태','근무 편성'][i],cx,y+2.31,wall+.064,1.31,.35,'#354852','#dce8e8')
  for(let j=0;j<3;j++){
   b(cx,y+1.77+j*.13,wall+.061,.97,.019,.01,0x78969a)
   b(cx-.54,y+1.77+j*.13,wall+.066,.039,.039,.013,j===2?0xd4a752:0x73b18e)
  }
 }
}
