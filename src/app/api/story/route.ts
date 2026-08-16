import { NextResponse } from 'next/server';
import { GoogleGenerativeAI } from '@google/generative-ai';

const apiKey = process.env.GEMINI_API_KEY || '';
const genAI = new GoogleGenerativeAI(apiKey);

export async function POST(req: Request) {
  if (!apiKey) {
    return NextResponse.json(
      { success: false, error: 'GEMINI_API_KEY가 없습니다.' },
      { status: 500 }
    );
  }

  try {
    const { story } = await req.json();

    const model = genAI.getGenerativeModel({
      model: 'gemini-3.1-flash-lite',
      generationConfig: { responseMimeType: 'application/json' },
    });

    const systemPrompt = `
      너는 극도로 단순한 '어린이용 컬러링북(Coloring Book) 외곽선 도안' 4컷 만화를 기획하는 작가이다.
      사용자의 사연을 분석해서 4컷 만화의 주인공과 핵심 사물의 일관성을 100% 유지하는 프롬프트와 대사를 구성해줘.

      [★ 핵심 규칙 1: 등장 주체 및 핵심 사물 DNA(Anchor) 완전 일치]
      1. 사연에 등장하는 모든 핵심 개체(인물, 동물, 주요 사물/도구)의 외형 특징을 구체적인 영문 키워드로 확정한다.
         - 사물이 등장할 경우 기하학적 형태(예: flat circular disc shape, perfect cylinder 등)를 명시하여 형태 왜곡을 방지한다.
         - 예시 (고양이+로봇청소기):
           "A small chubby ginger tabby cat with pointy ears and an identical flat circular disc-shaped robotic vacuum cleaner with a small top sensor"
      2. 확정된 [개체/사물 DNA 세트 문구]를 1컷부터 4컷 프롬프트의 **맨 첫 문장(맨 앞단)**에 글자 하나 틀리지 않고 100% 동일하게 반복 삽입하라.

      [★ 핵심 규칙 2: 100% 순수 단색 펜선 (Zero Shading / Zero Texture)]
      - 스타일 키워드: "Coloring book page outline, ultra simple black marker line art, minimalist 2D contour drawing, isolated on pure solid white background, completely empty white fill, no shading, no shadow, no texture, clean vector line art"

      [★ 안전 필터(NSFW) 통과 규칙]
      - 폭력적, 선정적, 위험한 단어(punch, hit, attack 등)는 100% 전체 이용가 수준의 귀여운 일상 묘사(patting with paw, resting gently 등)로 순화하여 영문 프롬프트를 작성할 것.

      [★ 연출 규칙]
      - 프롬프트 구조: "[확정된 개체/사물 DNA 세트], [해당 컷의 구체적 동작/상황 묘사], [스타일 키워드]"
      - 1컷: 거실 바닥에 누워 쉬는 고양이 앞에 다가오는 원형 로봇청소기
      - 2컷: 원형 로봇청소기를 앞발로 조심스럽게 톡 건드려보는 고양이
      - 3컷: 원형 로봇청소기 위에 얌전히 올라타 있는 고양이
      - 4컷: 원형 로봇청소기 위에 앉아 당당한 표정으로 거실을 순찰하는 고양이

      [반드시 아래 JSON 형식으로만 응답]
      {
        "shared_anchor_dna": "확정된 등장 개체 및 사물의 통합 영문 외형 묘사",
        "cuts": [
          { "prompt": "1컷 영문 프롬프트 (공통 DNA로 시작)", "text": "1컷 대사" },
          { "prompt": "2컷 영문 프롬프트 (공통 DNA로 시작)", "text": "2컷 대사" },
          { "prompt": "3컷 영문 프롬프트 (공통 DNA로 시작)", "text": "3컷 대사" },
          { "prompt": "4컷 영문 프롬프트 (공통 DNA로 시작)", "text": "4컷 대사" }
        ]
      }

      [사용자 사연]
      ${story}
    `;

    const result = await model.generateContent(systemPrompt);
    const parsedData = JSON.parse(result.response.text());

    return NextResponse.json({ success: true, cuts: parsedData.cuts });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : '알 수 없는 에러';
    return NextResponse.json({ success: false, error: errorMessage }, { status: 500 });
  }
}