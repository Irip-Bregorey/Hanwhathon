const company = { label: '한화그룹 공식 회사 소개', url: 'https://www.hanwha.com/profile/hanwha_businesses/finance.html' };
const claims = { label: '한화손해보험 공식 청구·지급 안내', url: 'https://www.hwgeneralins.com/upload/download/customer/insurance.pdf' };
const roadSafety = { label: '한화그룹 뉴스룸 · 2020 온라인 서울안전한마당', url: 'https://www.hanwha.co.kr/newsroom/media_center/news/news_view.do?seq=5540' };
const jobs = { label: '한화그룹 공식 채용정보', url: 'https://www.hanwha.co.kr/careers.do' };
const report = { label: '한화손해보험 2025 지속가능경영보고서', url: 'https://www.hanwha.co.kr/assets/data/philosophy/Hanwha_General_Insurance_Sustainability_Report_2025.pdf' };

export const hanwhaInsuranceVisitorSlides = {
  customer: [
    {
      chapter: '고객 안내', title: '사고 후 무엇부터 확인할까요?',
      summary: '가입한 계약의 약관을 확인하고, 사고 유형에 맞는 공식 안내에서 접수 경로와 필요 서류를 살펴보세요.',
      points: [
        { title: '계약 확인', text: '가입 내역에서 사고와 관련된 담보, 선택한 특약과 적용 조건을 확인합니다.' },
        { title: '청구 서류', text: '진료비 영수증 등 필요한 자료는 청구 유형별 공식 목록에서 확인합니다.' },
        { title: '제출과 진행 조회', text: '공식 안내에서 접수 방법과 홈페이지·모바일·고객상담센터의 진행 조회 방법을 확인합니다.' },
      ],
      source: claims,
    },
    {
      chapter: '고객 FAQ', title: '청구 전에 자주 묻는 질문', summary: '약관과 청구 유형을 각각 확인하세요.',
      points: [
        { title: '특약은 자동 적용되나요?', text: '가입한 특약과 적용 조건은 해당 계약의 약관과 가입 내역에서 확인할 수 있습니다.' },
        { title: '다른 사고도 같은 서류인가요?', text: '사고 유형이나 청구 항목에 따라 달라질 수 있습니다.' },
        { title: '제출한 뒤 어디에 문의하나요?', text: '공식 홈페이지나 모바일 안내, 고객상담센터에서 진행 확인 경로를 찾을 수 있습니다.' },
      ],
      source: claims,
    },
  ],
  visitor: [
    {
      chapter: '방문객 안내', title: '보험은 사고 전후에 어떤 역할을 할까요?',
      summary: '육각 링을 보며 교통안전 교육으로 사고를 줄이는 일과 사고 뒤 계약에 따라 보장을 확인하는 일을 비교해 보세요.',
      points: [
        { title: '일상에서 만나는 보험', text: '자동차를 타거나 질병·부상에 대비할 때 서로 다른 생활 위험을 생각하게 됩니다.' },
        { title: '거리에서 만나는 안전', text: '2020년 서울안전한마당 공개 사례에서 보행자와 운전자의 예방 행동을 살펴봅니다.' },
        { title: '육각 링 관람 포인트', text: '링 앞에서 오늘 할 수 있는 예방 행동과 사고 후 확인할 자료를 하나씩 떠올려 보세요.' },
      ],
      source: roadSafety,
    },
    {
      chapter: '방문객 FAQ', title: '전시에서 더 알아보기', summary: '낯선 용어와 공개 사례의 범위를 살펴봅니다.',
      points: [
        { title: '특약은 무슨 뜻인가요?', text: '기본 계약에 추가로 적용할 수 있는 약속입니다. 구체적인 내용은 약관에서 확인합니다.' },
        { title: '지금도 안전한마당에 참여할 수 있나요?', text: '전시에서는 2020년 사례를 다룹니다. 행사 참여 정보는 최신 공식 공지에서 확인하세요.' },
        { title: '자동차보험 외에는 어떤 분야가 있나요?', text: '그룹의 공식 회사 소개에는 장기보험과 일반보험도 안내되어 있습니다.' },
      ],
      source: company,
    },
  ],
  jobseeker: [
    {
      chapter: '직무 안내', title: '상품개발과 자동차보상 살펴보기',
      summary: '공개 직무 자료를 바탕으로 상품을 설계하는 일과 사고 후 피해를 확인하는 일이 어떤 문제를 해결하는지 비교해 보세요.',
      points: [
        { title: '상품개발', text: '고객 요구와 시장을 살피고 상품 구조와 보장 구성을 기획합니다.' },
        { title: '자동차보상', text: '사고 사실과 피해 내용을 살피고 손해를 평가합니다. 학습용 결과물로 사고 요약표를 작성해 보세요.' },
        { title: '직무 탐색', text: '상품 설명과 청구 안내를 하나씩 읽고, 각 문서에서 고객이 할 질문과 그 질문을 다룰 직무를 정리합니다.' },
      ],
      source: jobs,
    },
    {
      chapter: '직무 FAQ', title: '관심 직무와 지원 정보 확인', summary: '연습 과제로 관심을 확인하고 공식 공고에서 접수 조건을 확인하세요.',
      points: [
        { title: '상품개발과 보상은 어떻게 다른가요?', text: '상품개발은 기획과 보장 구성에 집중합니다. 보상은 사고·피해 확인과 평가에 집중합니다.' },
        { title: '처음 하는 연습 과제는요?', text: '가상 사고에서 확인한 사실, 추가 질문, 참고할 공식 안내를 세 칸 표로 정리해 보세요.' },
        { title: '모집 중인 직무는 어디서 보나요?', text: '한화그룹 공식 채용 안내에서 한화인으로 이동해 회사명과 접수 기간을 확인하세요.' },
      ],
      source: jobs,
    },
  ],
  'new-hire': [
    {
      chapter: '신규입사자 안내', title: '고객이 상품을 이해하고 청구하는 흐름',
      summary: '공개 보고서와 고객 안내를 읽으며 상품 설명부터 계약 확인과 청구 검토까지 이어지는 고객 접점을 살펴봅니다.',
      points: [
        { title: '사업 맥락', text: '자동차·장기·일반보험이 다루는 생활 위험과 고객이 상품 설명을 접하는 판매 채널을 짝지어 봅니다.' },
        { title: '고객 접점', text: '업무 이해용 예시로 상품 설명, 계약 확인, 사고 뒤 서류 접수와 결과 안내를 순서대로 연결해 봅니다.' },
        { title: '첫 학습 질문', text: '공개 보고서에서 판매 채널을 찾고, 소속 팀에 우리 업무의 결과를 다음 단계에서 누가 사용하는지 물어보세요.' },
      ],
      source: report,
    },
    {
      chapter: '신규입사자 FAQ', title: '판매 채널과 청구 접점 익히기', summary: '공개 자료로 기본 용어를 익히고, 업무별 상세한 흐름을 확인할 질문을 준비합니다.',
      points: [
        { title: '다이렉트와 GA는 무엇인가요?', text: '보고서에 나오는 보험 판매 채널입니다. GA는 보험대리점을 뜻합니다.' },
        { title: '접수한 다음 단계는요?', text: '공개 안내에서는 서류 확인과 검토, 필요한 경우 조사와 결과 안내를 설명합니다.' },
        { title: '공개 자료는 무엇부터 읽을까요?', text: '보고서에서 사업과 판매 채널을 읽고, 청구 안내에서 고객 제출 자료와 결과 안내의 관계를 살펴보세요.' },
      ],
      source: claims,
    },
  ],
};
