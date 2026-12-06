export const hairStyles=[
 {name:'울프컷',edge:[.062,.062,.024,-.017,-.134,-.164],volume:.016,flow:.40,irregular:.022,layers:.034},
 {name:'허쉬컷',edge:[.080,.054,-.014,-.056,-.115,-.139],volume:.009,flow:.49,irregular:.008,layers:.043},
 {name:'샤기컷',edge:[.058,.045,.013,-.027,-.086,-.110],volume:.018,flow:.29,irregular:.025,layers:.028},
 {name:'레이어드컷',edge:[.081,.067,-.043,-.105,-.174,-.204],volume:.012,flow:.40,irregular:.010,layers:.051},
 {name:'리프컷',edge:[.103,.051,.040,.019,-.043,-.070],volume:.015,flow:.56,irregular:.006,layers:.019,part:true},
 {name:'멀릿컷',edge:[.076,.069,.054,.043,-.092,-.183],volume:.010,flow:.27,irregular:.011,layers:.024},
 {name:'보브컷',edge:[.078,.065,-.105,-.111,-.117,-.113],volume:.017,flow:.24,irregular:.003,layers:.009},
 {name:'픽시컷',edge:[.090,.080,.063,.040,.018,.003],volume:.006,flow:.39,irregular:.009,layers:.008},
 {name:'슬릭컷',edge:[.106,.090,.067,.048,.008,-.022],volume:.006,flow:.69,irregular:.002,layers:.011},
 {name:'히메컷',edge:[.057,.057,-.068,-.070,-.190,-.233],volume:.010,flow:.13,irregular:.002,layers:.010,straight:true},
]

function shuffledStyles(block){
 let seed=Math.imul(block+17,0x9e3779b1)>>>0
 const order=hairStyles.slice()
 for(let i=order.length-1;i>0;i--){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0
  const j=Math.floor(seed/4294967296*(i+1))
  const current=order[i]
  order[i]=order[j];order[j]=current
 }
 return order
}
const blocks=new Map()

export function hairStyleFor(id){
 if(id>=90)return hairStyles[id===96?8:7]
 const block=Math.floor(id/hairStyles.length)
 if(!blocks.has(block))blocks.set(block,shuffledStyles(block))
 return blocks.get(block)[id%hairStyles.length]
}
