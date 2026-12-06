const names = '김도윤 한서진 박성우 이은채 최민재 조유진 윤태호 정하린 강대현 송주영 임건우 유보라 문상혁 오예린 장현석 신다은 서민호 김수빈 백지훈 안나경 홍준서 전혜진 남기범 배서연 오승현 나희정 허동욱 권지안 심재민 조수현 이현우 고유나 양민석 노해원'.split(' ')
export const personalities = ['친절형','무관심형','의심형','바쁨형','혜택중시형','질문많음형','카드과다보유형','절약형','까칠형','우유부단형','농담형','단호한 거절형']
const profile = [
 ['fuel','자동차','일 1잔','주 2회','월 1회','아파트','출퇴근길에 농협주유소에 들러요.'],
 ['phone','전기차','가끔','주 1회','월 2회','주택','전기차로 출근하고 통신비는 매달 8만원쯤 나가요.'],
 ['coffee','대중교통','일 2잔','주 1회','월 1회','아파트','교대할 때 커피를 꼭 두 잔씩 마셔요.'],
 ['smoke','자동차','일 1잔','주 1회','월 1회','주택','휴게 시간에 커피도 마시고 담배도 피워요.'],
 ['food','도보','가끔','주 5회','거의 안 감','아파트','당직 끝나면 동료들이랑 근처에서 밥 먹어요.'],
 ['mart','자동차','가끔','주 1회','주 2회','아파트','식구들 장 보러 주말마다 마트 가요.'],
 ['phone','대중교통','가끔','월 2회','주 1회','주택','통신비가 꽤 나가고, 카드 혜택은 현금으로 바로 챙길 수 있으면 좋아요.'],
 ['mart','도보','일 1잔','주 2회','주 1회','아파트','주말마다 장을 봐요. 최근 이사해서 자동이체 등록할 때 현금 혜택이 있는지도 궁금해요.']
]
export const customers = names.map((name,id)=>{
 const [preference,drive,coffee,dining,mart,home,clue]=profile[id%profile.length]
 return {id,name,age:24+(id*7)%34,rank:['소방사','소방교','소방장','소방위','소방경','행정 주무관','구급대원','소방서장'][id%8],job:['구조','진압','구급','행정'][id%4],type:id%12,secondary:secondaryTraits[(id+Math.floor(id/7))%6],shift:id%3===0?'교대조':'주간조',family:id%3+1,vehicle:drive==='자동차'?['소형차','세단','SUV'][id%3]:drive==='전기차'?'전기차':null,cardSatisfaction:49+id%19,avoid:id%4===3?'긴 설명':'조건 생략',colleague:(id+4)%names.length,drive,smoke:preference==='smoke',coffee,dining,mart,home,clue,preference,cashbackFan:id%8>=6,phone:40000+id%6*10000,cards:id%6,trust:40+id%7*2,interest:20+id%5*3,patience:id%12===3?65:92,willing:30+id%7*4,fatigue:0}
})
import { secondaryTraits } from '../npc/behavior.js'
