// 예상 실천의 글(ko) — mind 갈래. 뼈대는 src/data/plan/groups/mind.ts.
import type { MindId, PlanGroupText } from '../../../data/plan/types';

export const TEXT: Record<MindId, PlanGroupText> = {
  mind: {
    name: '마음',
    keys: ['마음', '마음챙김', '멘탈', '명상', '정신건강', '마음 건강', '감정', '스트레스', '심리', '내면', '자존감', '감사'],
    items: {
      meditate: '매일 10분 명상하기',
      spot: '명상할 자리와 시간 정하기',
      thanks: { text: '감사한 일 300가지 적기', unit: '가지' },
      walk: '토요일 휴대폰 없이 30분 산책',
      book: '마음에 관한 책 한 권 읽기',
      name: '감정에 이름 붙여 보기',
      breaths: '숨 세 번 쉬고 대답하기',
      quiet: '혼자 조용히 하루 보내기',
      breathing: '주 3회 5분 깊은 호흡',
      lifts: '기분 좋아지는 일 10가지 적기',
    },
  },
  journal: {
    name: '기록',
    keys: ['기록', '회고', '일기', '돌아보기', '성찰', '저널', '다이어리', '일지', '감사일기'],
    items: {
      lines: '매일 세 줄 일기 쓰기',
      notebook: '일기 쓸 공책이나 앱 정하기',
      months: { text: '한 달 돌아보기 12번', unit: '번' },
      weekly: '일요일 저녁 한 주 돌아보기',
      reread: '석 달 치 일기 다시 읽기',
      honest: '잘 쓰기보다 솔직하게 쓰기',
      resume: '빠진 날이 있어도 다시 쓰기',
      scenes: '올해의 장면 열 가지 뽑기',
      wins: '주 3회 잘한 일 하나 적기',
      letter: '1년 뒤 나에게 편지 쓰기',
    },
  },
  routine: {
    name: '루틴',
    keys: ['루틴', '습관', '활력', '에너지', '미라클 모닝', '모닝', '기상', '일찍 일어나기', '일과', '생활 리듬', '시간 관리', '플래너'],
    items: {
      top3: '평일 아침 할 일 세 가지 적기',
      morning: '아침 루틴 세 단계 정하기',
      days: { text: '아침 루틴 지킨 날 200일', unit: '일' },
      desk: '금요일 책상 정리 10분',
      evening: '저녁 마무리 루틴 정하기',
      curtains: '일어나면 커튼부터 걷기',
      stack: '새 습관은 하던 일 뒤에 붙이기',
      sixtysix: '새 습관 하나 66일 이어 가기',
      daylight: '주 3회 낮에 10분 햇볕 쬐기',
      timetable: '나의 하루 시간표 그려 보기',
    },
  },
};
