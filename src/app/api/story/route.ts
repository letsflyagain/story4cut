import { NextResponse } from 'next/server';
import { GoogleGenerativeAI } from '@google/generative-ai';

const apiKey = process.env.GEMINI_API_KEY;
const aiStudio = new GoogleGenerativeAI(apiKey || '');

const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

interface BlueprintItem {
  prompt: string;
  text: string;
}

export async function POST(req: Request) {
  try {
    const { story } = await req.json();

    const model = aiStudio.getGenerativeModel({ 
      model: 'gemini-2.5-flash',
      generationConfig: { responseMimeType: 'application/json' }
    });

    const systemPrompt = `
      너는 웹툰용 '낱개 이미지 4장'을 각각 정밀 기획하는 스토리보드 작가이다. 
      사용자의 사연을 분석해서 4컷 만화의 각 칸을 위한 최고의 단일 장면 프롬프트를 짜줘.
      
      [★ 주인공 캐릭터 외모 고정 규칙]
      - 모든 컷의 주인공은 무조건 동일한 인물이어야 해.
      - 외모 묘사: "A 20-year-old Korean man, short neat black hair, wearing a plain white t-shirt"
      - 이 기본 묘사 문구를 모든 컷 프롬프트 맨 앞에 무조건 넣어줘.

      [★ 단일 컷 연출 규칙]
      - 절대로 이미지 내부에 자체적인 칸막이나 분할선, 격자를 그리지 마.
      - 1컷(시작) -> 2컷(전개) -> 3컷(위기) -> 4컷(결말)의 상황을 다르게 지정해줘.
      - 화풍 스타일: "Minimalist 2D manga style, clean high-contrast black and white sketch lines, with a single selective yellow point color shading"

      [반드시 아래의 순수한 JSON 형식으로만 응답해줘]
      {
        "cuts": [
          { "prompt": "1컷 전용 영어 프롬프트", "text": "1컷 한국어 대사" },
          { "prompt": "2컷 전용 영어 프롬프트", "text": "2컷 한국어 대사" },
          { "prompt": "3컷 전용 영어 프롬프트", "text": "3컷 한국어 대사" },
          { "prompt": "4컷 전용 영어 프롬프트", "text": "4컷 한국어 대사" }
        ]
      }

      [사용자 사연]
      ${story}
    `;

    const result = await model.generateContent(systemPrompt);
    const parsedData = JSON.parse(result.response.text());
    const blueprint: BlueprintItem[] = parsedData.cuts;

    const finalCuts = [];
    const styleFilter = ", highly detailed 2D anime webtoon style, sharp crisp line art, beautiful composition, masterwork, 8k resolution";

    for (let i = 0; i < blueprint.length; i++) {
      const cutData = blueprint[i];
      const finalPrompt = encodeURIComponent(cutData.prompt + styleFilter);
      const randomSeed = Math.floor(Math.random() * 90000) + 10000 + i;
      const imageUrl = `https://image.pollinations.ai/p/${finalPrompt}?width=512&height=512&seed=${randomSeed}&nologo=true`;

      try {
        await fetch(imageUrl);
      } catch {
        console.log("백엔드 안전 대기 드로잉 중...");
      }

      finalCuts.push({
        cutIndex: i + 1,
        imageUrl: imageUrl,
        text: cutData.text
      });

      if (i < blueprint.length - 1) {
        await sleep(1200);
      }
    }

    return NextResponse.json({ success: true, cuts: finalCuts });

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : '알 수 없는 에러';
    console.error(error);
    return NextResponse.json({ success: false, error: errorMessage }, { status: 500 });
  }
}