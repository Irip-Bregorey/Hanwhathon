// Division-specific editorial views shared by the booth and manuscript review.
export function divisionProfile(content, visitorType) {
  return {
    customer: {
      summary: content.subject + '의 적용 범위와 도입·지원 문의에 필요한 정보를 살펴보세요.',
      cards: [['검토할 제품과 역할', content.intro], ['문의 전에 준비할 정보', content.customer], ['제품과 지원을 함께 확인하기', content.flow[2][1]]],
      faqs: [content.faq, ['문의 전에 무엇을 정리하면 좋을까요?', content.customer], ['어디에서 상세 정보를 확인하나요?', content.sources.map(item => item.title).join(' 및 ') + '에서 제품 분류와 사업 설명을 확인한 뒤 공식 사이트의 문의 메뉴로 연결하세요.']],
      action: ['사업 자료와 공식 문의', content.customer],
    },
    visitor: {
      summary: content.subject + '을 처음 접한다면 대표 사례와 모형에서 출발해 보세요.',
      cards: [[content.business[0][0], content.business[0][1]], ['비교하면 쉬운 사업 사례', content.example], ['전시 모형에서 찾아보기', content.observe]],
      faqs: [content.faq, ['이 사업을 한 문장으로 이해하면?', content.intro], ['처음 볼 때 어떤 용어를 알아두면 좋을까요?', content.terms.map(([title, text]) => title + ': ' + text).join('\n\n')]],
      action: ['대표 사업 더 알아보기', content.example],
    },
    jobseeker: {
      summary: content.subject + '을 다루는 기술과 업무 결과물을 연결해 직무를 탐색하세요.',
      cards: [['먼저 이해할 제품과 문제', content.intro], [content.job[0], content.job[1]], ['스스로 만들어 볼 학습 결과', content.learn + ' 사업 설명을 읽고 구성도·비교표·질문 목록 중 하나로 정리해 보세요.']],
      faqs: [content.faq, ['어떤 역량과 결과물을 살펴보면 좋을까요?', content.job[1]], ['전공 지식이 부족하면 어디서 시작하나요?', content.terms[0][0] + '의 뜻부터 익히고, ' + content.example + ' 이어서 공식 채용정보에서 관심 직무의 업무와 요구 역량을 확인하세요.']],
      action: ['공식 채용정보에서 직무 탐색', content.job[0] + '와 관련된 업무 설명·지원 요건·전형 안내를 공식 채용 페이지에서 확인하세요.'],
    },
    'new-hire': {
      summary: content.subject + '의 사업 흐름과 협업할 때 나눌 질문을 정리해 보세요.',
      cards: [['사업이 전달하는 가치', content.intro], ['입력에서 결과까지의 연결', content.flow.map(([title, text]) => title + ': ' + text).join('\n\n')], ['첫 학습 질문', content.learn]],
      faqs: [content.faq, ['협업 전에 어떤 연결 관계를 이해하면 좋을까요?', content.flow[1][1] + ' ' + content.flow[2][1]], ['처음 학습한 내용을 어떻게 정리할까요?', content.subject + '의 대표 제품·정보 입력·결과물·다음 사용자로 나눠 한 장으로 정리해 보세요. ' + content.learn]],
      action: ['사업 흐름과 제품 자료 읽기', content.learn + ' 공식 사업 자료를 읽으며 모르는 용어와 협업 질문을 기록해 보세요.'],
    },
  }[visitorType];
}
