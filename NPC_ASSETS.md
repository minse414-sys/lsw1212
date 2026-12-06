# NPC 모델 및 에셋 출처

## 현재 게임에 포함된 모델

고객과 영업팀장은 프로젝트 코드가 실행 중에 생성하는 가상의 인물입니다. 실존 인물의 얼굴 사진, 3D 스캔, 이름 자료나 음성 녹음을 사용하지 않았습니다. 얼굴 윤곽과 헤어라인의 메시, 피부 요철 맵, 눈과 입 구성, 근무복과 소품은 프로젝트 안에서 생성합니다. 음성 설정이 켜져 있고 한국어 시스템 음성이 설치된 환경에서 브라우저의 Speech Synthesis API를 사용합니다.

## 검토한 외부 에셋

MakeHuman 커뮤니티는 기본 메시, 리그, 피부 등 핵심 그래픽 자산에 CC0 1.0을 적용합니다. MakeHuman 프로그램 코드는 별도 라이선스입니다. 이번 작업에서 CC0 자산과 그 자산을 기반으로 내보낸 GLB를 검토했으나 작업 환경에서 외부 바이너리 다운로드 연결이 실패했습니다. 프로젝트에는 검토한 외부 모델이나 관련 코드가 포함되어 있지 않습니다.

- [MakeHuman Community 공식 라이선스](https://www.makehumancommunity.org/about/license.html)
- [MakeHuman 저장소의 코드와 자산 라이선스 구분](https://github.com/makehumancommunity/makehuman/blob/master/LICENSE.md)
- [검토한 MakeHuman 계열 GLB의 자산 명세](https://github.com/kblood/CharacterCreator/blob/master/LICENSE-NOTES.md)

## 모델의 현재 수준

현재 플레이에 쓰는 모델은 자체 제작한 스타일화 캐릭터입니다. 근접 대화에서 얼굴과 관절 표현이 필요한 곳에 상세 메시와 움직임을 적용하고, 먼 거리에서는 간소화된 머리와 손 렌더링을 사용합니다. 향후 고품질 스킨 메시 GLB로 교체할 수 있도록 고객 로직과 외형 생성 코드를 분리했습니다. 범용 GLB 리타게팅, 전신 IK, 전문 모션 캡처, 사진 기반 피부 텍스처와 실사 수준의 얼굴은 이번 작업 범위에서 완성하지 못했습니다.