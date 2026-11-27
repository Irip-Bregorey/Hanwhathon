// Shared reading structure; each floor owns the actual company examples and tasks.
export function createAudienceSlides(info) {
  const { name, summary, example, observation, term, job, workflow, task, source,
    career = { label: '한화인 공식 채용정보', url: 'https://www.hanwhain.com/' } } = info;
  const point = (title, text, evidence = source) => ({ title, text, source: evidence });
  const slide = (chapter, title, intro, points, evidence = source) => ({
    chapter, title, summary: intro, points, source: evidence, layout: chapter === 'FAQ' ? 'faq' : 'cardnews',
  });
  return {
    visitor: [
      slide('맞춤 안내', name + ' · 생활에서 만나는 사업', '처음 보는 기술도 괜찮습니다. 생활 속 장면 → 쉬운 용어 → 전시에서 찾을 부분 순서로 읽어 보세요.', [
        point('어떤 회사인가요?', summary), point('내 생활과 연결하면', example), point('오늘 관람의 핵심', observation),
      ]),
      slide('카드뉴스', '사례로 이해하는 ' + name, '제품 이름을 외우기보다 어디에 쓰이고 어떤 역할을 하는지 살펴보세요.', [
        point('생활·산업 속 한 장면', example), point('쉬운 용어 · ' + term[0], term[1]), point('모형을 이렇게 보세요', observation + '\n\n모형의 각 부분을 가리키며 어떤 역할인지 자신의 말로 설명해 보세요.'),
      ]),
      slide('FAQ', '관람하면서 궁금한 점', '전문 지식 없이도 사업과 전시를 연결할 수 있도록 질문을 모았습니다.', [
        point('이 회사는 생활과 어떤 관련이 있나요?', example), point(term[0] + '은 무슨 뜻인가요?', term[1]), point('전시에서 무엇을 기억하면 좋을까요?', observation + '\n\n더 자세한 제품·사례는 아래 공식 사업 자료에서 이어서 볼 수 있습니다.'),
      ]),
      slide('공식 다음 행동', '사업·사례 더 알아보기', name + '의 공식 자료에서 전시와 같은 제품이나 서비스를 찾아보세요.', [
        point('읽어 볼 주제', summary), point('한 가지 질문 남기기', '전시에서 본 ' + term[0] + '이 실제 사례에서 어떤 역할을 맡는지 찾아보세요.'),
      ]),
    ],
    jobseeker: [
      slide('맞춤 안내', name + ' · 직무와 결과물 탐색', '전공 용어부터 외우기보다 해결할 문제 → 업무 → 결과물 → 다음 담당자 순서로 살펴보세요.', [
        point('사업을 먼저 이해하기', summary), point('탐색할 업무 관점', job), point('업무가 이어지는 방식', workflow),
      ]),
      slide('카드뉴스', name + ' · 어떤 일을 하고 무엇을 남길까요?', '아래 결과물은 직무를 이해하기 위한 학습 과제입니다. 공식 공고의 업무·역량 항목과 나란히 비교해 보세요.', [
        point('업무와 필요한 사고방식', job), point('입력 → 판단 → 전달', workflow), point('직접 만들어 볼 결과물', task),
      ]),
      slide('FAQ', '직무 탐색을 위한 질문', '배경지식이 적다면 기초 용어부터, 경험이 있다면 결과물과 협업 접점을 중심으로 읽으세요.', [
        point('배경지식이 부족하면 어디서 시작하나요?', term[0] + ': ' + term[1] + '\n\n' + observation),
        point('포트폴리오에는 무엇을 담아볼까요?', task + '\n\n사용한 공개 자료, 가정한 조건, 판단 이유와 남은 질문을 구분해 적으면 설명하기 쉽습니다.'),
        point('직무와 지원 요건은 어디서 확인하나요?', '공식 채용 페이지에서 ' + name + '의 회사명과 직무를 확인하세요. 담당 업무·요구 역량·지원 자격·근무지·접수 기간·전형 절차를 나눠 읽고, 자신의 결과물 중 어떤 부분이 연결되는지 표시해 보세요.', career),
      ]),
      slide('공식 다음 행동', '공식 채용정보로 직무 확인하기', name + '의 업무 설명을 직접 읽고 관심 직무와 학습 계획을 구체화해 보세요.', [
        point('공고를 읽는 순서', '회사명 → 담당 업무 → 요구 역량 → 지원 요건 → 근무지와 접수 기간 순서로 확인하세요. 관심 업무가 어떤 결과물을 만드는지 메모해 두세요.', career),
        point('나와 연결할 근거', task + '\n\n결과물에서 드러나는 관찰·분석·설계·설명 역량을 공고의 표현과 비교해 보세요.'),
      ], career),
    ],
  };
}
