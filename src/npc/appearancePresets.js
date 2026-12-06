// Height, shoulders, chest depth, waist, hips, arm build, leg build, head width and length.
const builds=[
 [.94,.85,.89,.86,.90,.85,.89,.95,1.02],
 [1.08,1.03,.95,.88,.96,.92,.94,.92,1.08],
 [1.02,1.19,1.13,1.02,1.02,1.19,1.12,1.04,.97],
 [.98,1.04,1.16,1.19,1.16,1.07,1.12,1.08,.95],
 [.93,.94,.98,1.01,.99,.96,.99,1.09,.95],
 [1.05,1.10,1.05,.95,1.00,1.10,1.02,.98,1.00],
 [.99,.90,.87,.87,.93,.86,.92,.91,1.04],
 [1.00,1.15,1.18,1.20,1.13,1.16,1.17,1.04,.94],
 [.95,1.10,1.06,.95,.99,1.15,1.08,1.04,1.00],
 [1.00,.98,1.00,1.02,1.07,.98,1.08,1.00,1.01],
 [1.07,1.16,1.09,1.00,1.04,1.14,1.08,.97,1.05],
 [.96,.90,.93,.91,.98,.89,.92,.97,1.00],
 [1.02,1.06,1.14,1.16,1.12,1.02,1.12,1.08,1.01],
 [1.06,.93,.91,.88,.94,.90,.93,.95,1.07],
 [.97,1.12,1.10,1.01,1.06,1.14,1.13,1.03,.94],
 [1.00,.94,1.00,.99,1.09,.93,1.10,.95,.98],
 [1.04,1.17,1.16,1.08,1.11,1.18,1.16,1.05,1.00],
 [.94,.88,.92,.90,.95,.87,.93,1.00,.99],
 [1.03,1.04,1.01,.96,1.04,1.03,1.00,.98,1.04],
 [.99,1.00,1.12,1.14,1.11,1.03,1.09,1.06,.96],
]

export const appearancePresets=builds.map((
 [height,shoulders,depth,waist,hips,arm,leg,headWidth,headLength],index,
)=>({
 visualId:40+index,height,shoulders,depth,waist,hips,arm,leg,headWidth,headLength,headDepth:.93+(index*7%11)*.014,
 glasses:[1,5,9,13,18].includes(index),
}))

export function newCrowdSeed(){
 return Math.floor(Math.random()*0x100000000)
}

export function randomFromSeed(seed){
 let state=seed>>>0
 return ()=>{
  state=(state+0x9e3779b9)>>>0
  let value=Math.imul(state^(state>>>16),0x21f0aaad)
  value=Math.imul(value^(value>>>15),0x735a2d97)
  return ((value^(value>>>15))>>>0)/0x100000000
 }
}

export function shuffled(values,random){
 const result=values.slice()
 for(let i=result.length-1;i>0;i--){
  const j=Math.floor(random()*(i+1))
  const item=result[i]
  result[i]=result[j];result[j]=item
 }
 return result
}

export function assignAppearances(count,seed){
 const random=randomFromSeed(seed)
 const order=[]
 while(order.length<count)order.push(...shuffled(appearancePresets,random))
 return order.slice(0,count)
}
