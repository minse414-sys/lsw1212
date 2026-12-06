import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { hairStyleFor } from './hairStyles.js'

const rings=[
 [-.137,.020,.035,-.009],[-.126,.052,.055,-.002],[-.107,.078,.074,0],
 [-.078,.095,.083,-.001],[-.044,.101,.091,-.002],[-.006,.108,.093,-.004],
 [.030,.107,.094,-.006],[.065,.107,.092,-.013],[.101,.095,.082,-.015],
 [.130,.074,.068,-.017],[.148,.039,.044,-.020],[.154,.003,.009,-.022]
]
const gaussian=(v,s)=>Math.exp(-((v/s)**2))
const faceRings=rings.flatMap((row,index)=>{
 const next=rings[index+1]
 if(!next||row[0]<-.078||row[0]>=.065)return [row]
 const slices=row[0]===-.044||row[0]===-.006?11:7
 return Array.from({length:slices},(_,step)=>row.map((value,i)=>T.MathUtils.lerp(value,next[i],step/slices)))
})

function noseProfile(x,y,id){
 const center=(id%5-2)*.00065
 const width=.92+(id%7)*.029
 const length=.92+(id%6)*.032
 const side=Math.abs(x-center+(id%3-1)*y*.028)/width
 const height=y/length
 const bridgeWidth=.022+.004*gaussian(height+.007,.030)
 const bridgePlane=.75*(1-T.MathUtils.smoothstep(side,.005,bridgeWidth))+.25*gaussian(side,.024)
 const bridge=(.025+(id%5)*.00135)*bridgePlane*gaussian(height-.015,.039)
 const tipPlane=1-T.MathUtils.smoothstep(side,.006,.024)
 const tip=(.023+(id%4)*.0014)*tipPlane*gaussian(height+.013,.0185)
 const wing=.0115*gaussian(side-.018,.0085)*gaussian(height+.019,.009)
 const columella=.013*gaussian(side,.005)*gaussian(height+.026,.0075)
 const nostril=gaussian(side-.012,.0052)*gaussian(height+.026+(side-.012)*.34,.0039)
 const crease=.0041*gaussian(side-.026,.0052)*gaussian(height+.021,.011)
 return {depth:bridge+tip+wing+columella-nostril*.009-crease,nostril}
}
function surface(rows,segments,vertex,angleAt=t=>t*Math.PI){
 const positions=[],indices=[],uv=[]
 rows.forEach((row,j)=>{
  for(let i=0;i<=segments;i++){
   const angle=angleAt(i/segments*2-1)
   positions.push(...vertex(row,angle,j))
   uv.push(angle/(Math.PI*2)+.5,j/(rows.length-1))
   if(i<segments&&j<rows.length-1){
    const a=j*(segments+1)+i
    indices.push(a,a+1,a+segments+1,a+1,a+segments+2,a+segments+1)
   }
  }
 })
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geometry.setIndex(indices);geometry.computeVertexNormals()
 return geometry
}
const faces=new Map(), haircuts=new Map(), skins=new Map()
const skinTones=[0xd1a385,0xc09273,0xe2b79d,0xcda48d,0xdcb094,0xb9896b]
function skinMap(){
 const size=128, data=new Uint8Array(size*size*4)
 let seed=749
 for(let i=0;i<data.length;i+=4){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0
  const color=128+((seed>>>25)-64)*.56
  data.set([color,color,color,255],i)
 }
 const texture=new T.DataTexture(data,size,size,T.RGBAFormat)
 texture.wrapS=T.RepeatWrapping
 texture.wrapT=T.RepeatWrapping
 texture.repeat.set(1.1,1.4)
 texture.magFilter=T.LinearFilter;texture.minFilter=T.LinearMipmapLinearFilter
 texture.generateMipmaps=true;texture.needsUpdate=true
 return texture
}
const pores=skinMap()
const faceHeight=id=>.94+(id%4)*.033
const faceLean=(y,id)=>(id%3-1)*y*.016
const jawWidth=(y,width,id)=>width*(.94+(id%6)*.026+(id%5-2)*.074*gaussian(y+.093,.065)+.034*gaussian(y+.107,.024))
const jawPower=(y,id)=>2+(.74+(id%7)*.075)*gaussian(y+.099,.039)

function faceDepth(x,y,depth,offset,cosine,id){
 const front=Math.max(0,cosine)
 const philtrum=.0016*gaussian(y+.046,.013)*(gaussian(Math.abs(x)-.0049,.0034)-gaussian(x,.0038))
 const muzzle=.008*gaussian(x,.043)*gaussian(y+.067,.032)
 const cheek=.012*gaussian(Math.abs(x)-.069,.025)*gaussian(y+.025,.03)
 const socket=.014*gaussian(Math.abs(x)-.046,.024)*gaussian(y-.028,.018)
 return depth*cosine+offset+front*(noseProfile(x,y,id).depth+philtrum+muzzle+cheek-socket)
}

export function faceFrontAt(x,y,id){
 y/=faceHeight(id)
 x-=faceLean(y,id)
 const [,width,depth,offset]=skullAt(y)
 const power=jawPower(y,id)
 const cosine=(1-Math.min(1,Math.abs(x/jawWidth(y,width,id)))**power)**(1/power)
 return faceDepth(x,y,depth,offset,cosine,id)
}

export function earAttachment(y,id){
 y/=faceHeight(id)
 const [,width]=skullAt(y)
 return jawWidth(y,width,id)
}

export function complexions(x,y,id,front=1){
 y/=faceHeight(id)
 x-=faceLean(y,id)
 const cheek=front*gaussian(Math.abs(x)-.067,.028)*gaussian(y+.030,.040)
 const eyeShadow=front*gaussian(Math.abs(x)-.046,.026)*gaussian(y-.007,.013)
 const stubble=(id%4===0?.16:.045)*front*gaussian(y+.108,.027)
 const warmth=.026*Math.sin(x*78+y*29+id)
 const noseShadow=front*noseProfile(x,y,id).nostril*.20
 return [1+cheek*.075-eyeShadow*.06-stubble+warmth-noseShadow,1-cheek*.062-eyeShadow*.15-stubble*.9+warmth-noseShadow,1-cheek*.085-eyeShadow*.13-stubble*.84+warmth-noseShadow]
}

export function characterSkin(id,age){
 const key=(id%6)+':'+Math.floor(age/10)
 if(!skins.has(key))skins.set(key,new T.MeshPhysicalMaterial({color:skinTones[id%6],roughness:.72+Math.min(.08,age/900),clearcoat:.02,bumpMap:pores,bumpScale:.00115,vertexColors:true}))
 return skins.get(key)
}
export function faceMesh(head,id,age){
 if(!faces.has(id)){
  const geometry=surface(faceRings,64,([y,width,depth,offset],angle)=>{
   const sin=Math.sin(angle),cos=Math.cos(angle)
   const rear=T.MathUtils.smoothstep(-cos,0,.9)
   const power=2/T.MathUtils.lerp(jawPower(y,id),2.12,rear)
   const x=Math.sign(sin)*Math.abs(sin)**power*jawWidth(y,width,id)
   const backTaper=.012*rear*gaussian(y+.106,.036)
   return [x+faceLean(y,id),y*faceHeight(id),faceDepth(x,y,depth,offset,Math.sign(cos)*Math.abs(cos)**power,id)+backTaper]
  },t=>{
   const distance=Math.abs(t)
   return Math.sign(t)*(distance<=.45?distance*1.6:T.MathUtils.lerp(.72,Math.PI,(distance-.45)/.55))
  })
  const {position,uv}=geometry.attributes
  const colors=[]
  for(let i=0;i<position.count;i++){
   const front=Math.max(0,Math.cos((uv.getX(i)-.5)*Math.PI*2))
   colors.push(...complexions(position.getX(i),position.getY(i),id,front))
  }
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  faces.set(id,geometry)
 }
 const face=new T.Mesh(faces.get(id),characterSkin(id,age))
 face.castShadow=true;face.receiveShadow=true;head.add(face)
 return face
}
const hairColors=[0x242221,0x37302b,0x24272a,0x4e443e,0x525054,0x7b736b]
const hairMaterials=new Map()
const strandTexture=(()=>{
 const width=256,height=64,data=new Uint8Array(width*height*4)
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const offset=x+Math.sin(y*.12)*.6+Math.sin(y*.27+x*.034)*.42
  const grain=128+35*Math.sin(offset*Math.PI*.77)+22*Math.sin(offset*Math.PI*1.61)+11*Math.sin(x*1.88+y*.22)
  data.set([grain,grain,grain,255],(y*width+x)*4)
 }
 const texture=new T.DataTexture(data,width,height)
 texture.wrapS=T.RepeatWrapping
 texture.repeat.set(5,1)
 texture.magFilter=T.LinearFilter;texture.minFilter=T.LinearMipmapLinearFilter
 texture.generateMipmaps=true;texture.needsUpdate=true
 return texture
})()
function skullAt(y){
 const end=rings.findIndex(row=>row[0]>=y)
 if(end<=0)return end===0?rings[0]:rings.at(-1)
 const a=rings[end-1],b=rings[end]
 const t=(y-a[0])/(b[0]-a[0])
 return a.map((v,i)=>T.MathUtils.lerp(v,b[i],t))
}
export function scalpMesh(head,id,age){
 const style=hairStyleFor(id),key=id+':'+Math.floor(age/10)
 if(!haircuts.has(key)){
  const part=style.part?0:((id%7)-3)*.115
  const direction=id%2===0?1:-1
  const edgeAngles=[0,.52,1.22,1.56,2.15,Math.PI]
  const longBack=T.MathUtils.smoothstep(-style.edge.at(-1),.048,.145)
  const rearWeight=angle=>T.MathUtils.smoothstep(-Math.cos(angle),.10,.86)
  function outline(angle){
   const wrapped=Math.atan2(Math.sin(angle),Math.cos(angle))
   const a=Math.abs(wrapped)
   const last=edgeAngles.findIndex(end=>end>=a)
   const first=Math.max(0,last-1)
   let t=last>0?T.MathUtils.smoothstep(a,edgeAngles[first],edgeAngles[last]):0
   if(style.straight&&last===2)t=T.MathUtils.smoothstep(a,.75,.91)
   const edge=T.MathUtils.lerp(style.edge[first],style.edge[Math.max(0,last)],t)
   const recession=(age>=47?.006:.002)*gaussian(a-.70,.26)
   const rear=rearWeight(wrapped)
   const wave=style.irregular*(.59*Math.sin(wrapped*7+id)+.41*Math.sin(wrapped*13-id))*(1-.22*rear)
   const nape=rear*(.004*Math.sin(wrapped*17+id)*longBack-.027*(1-longBack)*gaussian(Math.abs(wrapped)-Math.PI,.48))
   return edge+wave+recession+nape
  }
  const point=(t,root,lift=0)=>{
   const separation=style.part?Math.tanh(Math.sin(root)*7):direction
   const sweep=separation*style.flow*t*(.56+.44*Math.cos(root-part))
   const disorder=style.irregular*4*t*Math.sin(root*5+t*4+id)
   const rear=rearWeight(root)
   const whorl=direction*(.44+.15*longBack)*Math.exp(-t*3.2)*rear
   const a=root+sweep+disorder+whorl
   const line=outline(a)
   const y=T.MathUtils.lerp(.1535,line,t)
   const taper=rear*(1-longBack)*T.MathUtils.smoothstep(t,.64,1)
   const skullY=T.MathUtils.lerp(Math.max(y,-.016),Math.max(y,-.13),taper)
   const [,w,d,z]=skullAt(skullY)
   const partLine=gaussian(root-part,.084)*gaussian(t-.38,.26)
   const arc=Math.sin(Math.PI*Math.min(1,t))
   const volume=style.volume*arc**.7*(1-.75*partLine)
   const lock=(.0008+style.irregular*.11)*Math.sin(root*13+1.9*t)*arc
   const edge=.001+.0015*(1-t)
   const hanging=Math.max(0,-y-.01)
   const coversEar=T.MathUtils.smoothstep(-line,.018,.066)
   const clearEar=.023*coversEar*gaussian(Math.abs(Math.cos(a)),.34)*gaussian(y+.009,.057)
   const flare=hanging*(style.straight?-.035:.14)
   const rearLayers=.004*rear*arc*Math.sin(root*19+t*6)
   const radial=edge+volume+lock+lift+clearEar+flare+rearLayers
   const depth=d+radial-hanging*.12
   const pole=T.MathUtils.smoothstep(t,0,.036)
   const crown=-.014*Math.exp(-t*6)
   return [
    Math.sin(a)*(jawWidth(skullY,w,id)+radial)*pole,
    y*faceHeight(id)+.001+radial*(1-.71*t)+.0045*(1-pole),
    Math.cos(a)*depth*pole+z+crown-hanging*(.12+.26*longBack),
   ]
  }
  const layers=Array.from({length:23},(_,i)=>i/22)
  const cap=surface(layers,96,(t,a)=>point(t,a))
  const capColors=[]
  for(let i=0;i<cap.attributes.position.count;i++){
   const u=cap.attributes.uv.getX(i),v=cap.attributes.uv.getY(i)
   const tone=.80+.12*Math.sin(u*Math.PI*30)+.07*Math.sin(u*Math.PI*94+v*3)
   capColors.push(tone,tone,tone)
  }
  cap.setAttribute('color',new T.Float32BufferAttribute(capColors,3))
  const lining=surface([0,.45,1],96,(t,a)=>{
   const [x,y,z]=point(1,a)
   const rear=rearWeight(a),thickness=.003+.015*rear*longBack
   return [x*(1-t*(.036+.076*longBack)),y+t*thickness*.64,z+Math.max(0,-z)*t*(.054+.13*longBack)-Math.max(0,z)*t*.055]
  })
  const liningColors=new Float32Array(lining.attributes.position.count*3)
  liningColors.fill(.62)
  lining.setAttribute('color',new T.Float32BufferAttribute(liningColors,3))
  const shell=mergeGeometries([cap,lining])

  const positions=[],indices=[],colors=[],uv=[]
  const groups=152,fineCount=112,rearCount=84,count=groups+fineCount+rearCount
  for(let i=0;i<count;i++){
   const seed=(Math.imul(i+1,374761393)+Math.imul(id+1,668265263))>>>0
   const rand=((Math.imul(seed^(seed>>>13),1274126177)>>>0)%65536)/65535
   const rear=i>=groups+fineCount
   const fine=i>=groups&&!rear
   const start=rear?.41+.27*rand:fine?.37+.27*rand:.09+.34*rand
   const end=rear?.90+(.092+.055*longBack)*rand:fine?1+.053*rand:.995-Math.min(.34,style.layers*4)*(1-rand)**2
   const root=rear?Math.PI+(i-groups-fineCount)/rearCount*2.10-1.05+.03*(rand-.5):
    ((fine?(i-groups)/fineCount:i/groups)-.5)*Math.PI*2+(fine?.028:.012)*(rand-.5)
   const grey=age>43&&rand>1-Math.min(.7,(age-43)*.024)
   const shade=grey?1.25+rand*.65:.84+rand*.31
   for(let step=0;step<=8;step++){
    const v=step/8,t=T.MathUtils.lerp(start,end,v)
    const width=(rear?.003+.0075*rand:fine?.0025+.0032*rand:.008+.012*rand)*Math.sin(Math.PI*v)**.64
    const lift=.00085+(.001+style.layers*.065*rand+(fine?.0013:0)+(rear?.0012:0))*Math.sin(Math.PI*v)
    for(const side of [-1,1]){
     positions.push(...point(t,root+side*width,lift))
     uv.push((root+side*width)/(Math.PI*2)+.5,Math.min(1,t))
     const color=shade*(side===1?1.02:.88)*(.83+.17*Math.sin(Math.PI*v))*(fine?.83:1)
     colors.push(color,color,color*1.025)
    }
    if(step<8){
     const a=(i*9+step)*2
     indices.push(a,a+1,a+2,a+1,a+3,a+2)
    }
   }
  }
  const strands=new T.BufferGeometry()
  strands.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  strands.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  strands.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  strands.setIndex(indices);strands.computeVertexNormals()
  const proxy=surface([0,.25,.51,.77,1],14,(t,a)=>point(t,a))
  haircuts.set(key,{cap:shell,strands,proxy})
 }
 const shade=age>=54?4+id%2:id%4
 if(!hairMaterials.has(shade))hairMaterials.set(shade,new T.MeshPhysicalMaterial({color:hairColors[shade],roughness:.76,side:T.DoubleSide,vertexColors:true,specularIntensity:.29,anisotropy:.20,bumpMap:strandTexture,bumpScale:.00048}))
 const {cap,strands,proxy}=haircuts.get(key)
 const cloth=hairMaterials.get(shade)
 const hair=new T.Mesh(cap,cloth)
 const detail=new T.Mesh(strands,cloth)
 hair.add(detail)
 head.userData.hairDetail=detail
 head.userData.hairProxy=proxy
 head.userData.hairColor=hairColors[shade]
 head.userData.hairStyle=style.name
 hair.castShadow=true;head.add(hair)
 return hair
}
