import { NextResponse } from 'next/server';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const prompt = searchParams.get('prompt');

  if (!prompt) {
    return NextResponse.json({ error: '프롬프트가 필요합니다.' }, { status: 400 });
  }

  const accountId = process.env.CLOUDFLARE_ACCOUNT_ID;
  const apiToken = process.env.CLOUDFLARE_API_TOKEN;

  if (!accountId || !apiToken) {
    return NextResponse.json(
      { error: 'Cloudflare 인증 환경변수가 설정되지 않았습니다.' },
      { status: 500 }
    );
  }

  // 순수 흑백 라인 드로잉 전용 스타일 필터
  const lineArtStyle = ', coloring book page, pure minimalist black and white line art, bold clean ink contour outline, flat 2d vector, zero shading, no shadow, zero textures, plain solid white background';
  const fullPrompt = `${prompt} ${lineArtStyle}`;

  try {
    const response = await fetch(
      `https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/run/@cf/black-forest-labs/flux-1-schnell`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          prompt: fullPrompt,
          steps: 4,
        }),
      }
    );

    if (!response.ok) {
      const errText = await response.text();
      if (errText.includes('NSFW')) {
        throw new Error('사연 내용 일부가 안전 필터(NSFW)에 감지되었습니다. 사연 표현을 조금 더 순화해서 시도해 주세요.');
      }
      throw new Error(`Cloudflare AI API Error: ${response.status} - ${errText}`);
    }

    const data = await response.json();
    const base64Image = data.result?.image;

    if (!base64Image) {
      throw new Error('이미지 데이터가 생성되지 않았습니다.');
    }

    const imageBuffer = Buffer.from(base64Image, 'base64');

    return new NextResponse(imageBuffer, {
      headers: {
        'Content-Type': 'image/jpeg',
        'Cache-Control': 'public, max-age=31536000, immutable',
      },
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : '이미지 생성 실패';
    console.error('Cloudflare Workers AI Error:', errorMessage);
    return NextResponse.json({ error: errorMessage }, { status: 500 });
  }
}