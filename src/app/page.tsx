'use client';

import { useState } from 'react';
import Image from 'next/image';
import { Sparkles, Loader2, BookOpen, Download, Share2, X } from 'lucide-react';

interface CutDisplay {
  cutIndex: number;
  imageUrl?: string;
  text: string;
  loading: boolean;
}

export default function Home() {
  const [story, setStory] = useState('');
  const [loading, setLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [cuts, setCuts] = useState<CutDisplay[]>([]);
  const [isDownloading, setIsDownloading] = useState(false);
  const MAX_CHARS = 500;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!story.trim()) return;

    setCuts([]);
    setLoading(true);
    setStatusMessage('AI 작가가 스토리 콘티를 구성하는 중...');

    try {
      const storyRes = await fetch('/api/story', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ story }),
      });

      const storyData = await storyRes.json();
      if (!storyRes.ok || !storyData.success) {
        throw new Error(storyData.error || '콘티 생성에 실패했습니다.');
      }

      const blueprint = storyData.cuts;
      
      const initialCuts: CutDisplay[] = blueprint.map((item: { text: string }, idx: number) => ({
        cutIndex: idx + 1,
        text: item.text,
        loading: true,
      }));
      setCuts(initialCuts);

      // 💡 4개 컷에 동일하게 적용할 기준 Seed 생성 (일관성 유지의 핵심)
      const baseSeed = Math.floor(Math.random() * 90000) + 10000;

      for (let i = 0; i < blueprint.length; i++) {
        setStatusMessage(`🎨 ${i + 1}번 컷 그리는 중...`);
        
        // 4컷 모두 동일한 baseSeed를 전달
        const imgApiUrl = `/api/image?prompt=${encodeURIComponent(blueprint[i].prompt)}&seed=${baseSeed}`;

        const imgRes = await fetch(imgApiUrl);
        if (!imgRes.ok) {
          throw new Error(`${i + 1}번 컷 생성 실패`);
        }

        const blob = await imgRes.blob();
        const objectUrl = URL.createObjectURL(blob);

        setCuts((prev) =>
          prev.map((cut, idx) =>
            idx === i ? { ...cut, imageUrl: objectUrl, loading: false } : cut
          )
        );
      }

      setStatusMessage('✨ 모든 컷이 완성되었습니다!');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      alert(`[오류 발생]\n${msg}`);
    } finally {
      setLoading(false);
    }
  };

  // 인스타그램용 1:1 고화질 PNG 합성 다운로드
  const handleDownload = async () => {
    if (cuts.length < 4 || cuts.some((cut) => !cut.imageUrl || cut.loading)) {
      alert('모든 컷이 완성된 후 다운로드할 수 있습니다.');
      return;
    }

    setIsDownloading(true);

    try {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas context 생성 실패');

      // 인스타그램 정방형 표준 해상도 (1080x1080)
      const CANVAS_SIZE = 1080;
      canvas.width = CANVAS_SIZE;
      canvas.height = CANVAS_SIZE;

      // 1. 전체 배경
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

      // 2. 상단 헤더 타이틀
      ctx.fillStyle = '#7c3aed';
      ctx.font = 'bold 36px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('스토리네컷 (Story4Cut)', CANVAS_SIZE / 2, 60);

      // 3. 2x2 그리드 파라미터
      const startX = 60;
      const startY = 90;
      const gap = 30;
      const cardW = 465;
      const cardH = 430;
      const imgH = 345;

      const positions = [
        { x: startX, y: startY },
        { x: startX + cardW + gap, y: startY },
        { x: startX, y: startY + cardH + gap },
        { x: startX + cardW + gap, y: startY + cardH + gap },
      ];

      const loadImage = (src: string): Promise<HTMLImageElement> => {
        return new Promise((resolve, reject) => {
          const img = new window.Image();
          img.crossOrigin = 'anonymous';
          img.onload = () => resolve(img);
          img.onerror = reject;
          img.src = src;
        });
      };

      // 4. 각 컷 렌더링
      for (let i = 0; i < cuts.length; i++) {
        const cut = cuts[i];
        const pos = positions[i];
        const loadedImg = await loadImage(cut.imageUrl!);

        // 카드 외곽선
        ctx.strokeStyle = '#e9d5ff';
        ctx.lineWidth = 3;
        ctx.strokeRect(pos.x, pos.y, cardW, cardH);

        // 이미지 드로잉
        ctx.drawImage(loadedImg, pos.x, pos.y, cardW, imgH);

        // 대사창 배경
        ctx.fillStyle = '#faf5ff';
        ctx.fillRect(pos.x, pos.y + imgH, cardW, cardH - imgH);

        // 이미지-대사 구분선
        ctx.strokeStyle = '#f3e8ff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(pos.x, pos.y + imgH);
        ctx.lineTo(pos.x + cardW, pos.y + imgH);
        ctx.stroke();

        // 컷 번호 뱃지
        ctx.fillStyle = '#7c3aed';
        ctx.fillRect(pos.x + 8, pos.y + 8, 38, 24);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 14px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`0${i + 1}`, pos.x + 27, pos.y + 25);

        // 대사 출력
        ctx.fillStyle = '#1e1b4b';
        ctx.font = 'bold 18px sans-serif';
        ctx.textAlign = 'center';
        
        let text = cut.text;
        if (text.length > 25) {
          text = text.substring(0, 24) + '...';
        }
        ctx.fillText(text, pos.x + cardW / 2, pos.y + imgH + 52);
      }

      // 5. 하단 워터마크
      ctx.fillStyle = '#9ca3af';
      ctx.font = '14px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Generated by Story4Cut AI', CANVAS_SIZE / 2, 1055);

      // 6. 다운로드 트리거
      const dataUrl = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.download = `story4cut_${Date.now()}.png`;
      link.href = dataUrl;
      link.click();
    } catch (err) {
      console.error(err);
      alert('이미지 다운로드 중 오류가 발생했습니다.');
    } finally {
      setIsDownloading(false);
    }
  };

  // 모바일 네이티브 공유 / 링크 복사
  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: '스토리네컷',
          text: 'AI가 그려준 나만의 4컷 만화입니다!',
          url: window.location.href,
        });
      } catch {
        // 공유 취소 시 무시
      }
    } else {
      await navigator.clipboard.writeText(window.location.href);
      alert('링크가 클립보드에 복사되었습니다.');
    }
  };

  return (
    <div className="min-h-screen bg-[#faf8ff] text-[#1a1b1f] font-sans flex flex-col">
      {/* 헤더 */}
      <header className="bg-white/80 backdrop-blur-sm border-b border-purple-100 sticky top-0 z-50">
        <div className="flex items-center w-full px-4 py-3 mx-auto max-w-lg gap-3">
          <Image src="/story4cut-logo-without-bg.png" alt="Story4Cut Logo" width={32} height={32} />
          <span className="text-lg font-bold tracking-tight text-slate-900">스토리네컷</span>
        </div>
      </header>

      <main className="flex-1 w-full mx-auto px-4 py-6 flex flex-col gap-6 max-w-lg">
        {/* 히어로 섹션 */}
        <section className="text-center flex flex-col gap-2">
          <h1 className="text-2xl font-extrabold tracking-tight leading-tight">
            당신의 <span className="text-[#7c3aed]">특별한 사연</span>을<br />
            <span className="text-[#7c3aed]">AI가 4컷 만화</span>로 그려 드립니다.
          </h1>
          <p className="text-gray-600 text-sm">텍스트만 넣으면 끝! 일상이 세상에 하나뿐인 {"'인생 네 컷 웹툰'"}이 됩니다.</p>
        </section>

        {/* 입력 폼 */}
        <section>
          <form onSubmit={handleSubmit} className="bg-white p-5 rounded-3xl border border-purple-50 shadow-sm flex flex-col gap-4">
            <div className="relative">
              <textarea
                rows={4}
                className="w-full p-4 bg-[#fbfaff] border border-purple-100 rounded-2xl focus:ring-2 focus:ring-[#7c3aed]/20 focus:border-[#7c3aed] transition duration-200 text-sm pb-12 resize-none"
                placeholder="당신의 특별한 에피소드, 일기, 사연 등을 자유롭게 작성해주세요."
                value={story}
                onChange={(e) => setStory(e.target.value.slice(0, MAX_CHARS))}
                disabled={loading}
              />
              <span className="absolute bottom-4 left-4 text-xs font-medium text-purple-400">
                {story.length} / {MAX_CHARS}
              </span>
              {story.length > 0 && !loading && (
                <button
                  type="button"
                  onClick={() => setStory('')}
                  className="absolute bottom-3 right-3 p-1 text-purple-400 hover:text-purple-700 bg-purple-50 hover:bg-purple-100 rounded-full transition"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <button
              type="submit"
              disabled={loading || !story.trim()}
              className="w-full bg-[#7c3aed] text-white font-bold text-base py-3.5 rounded-2xl flex items-center justify-center gap-2 hover:bg-[#6d28d9] transition disabled:bg-gray-300 shadow-md shadow-[#7c3aed]/25"
            >
              {loading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  {statusMessage || '생성 중...'}
                </>
              ) : (
                <>
                  <Sparkles className="w-5 h-5" />
                  나만의 4컷 만화 만들기
                </>
              )}
            </button>
          </form>
        </section>

        {/* 결과 영역 */}
        <section className="flex flex-col gap-4">
          <h2 className="text-lg font-bold text-slate-800">생성된 만화</h2>
          
          <div className="bg-white p-4 rounded-3xl border border-purple-50 shadow-sm min-h-[300px] flex flex-col items-center justify-center">
            {cuts.length > 0 ? (
              <div className="w-full flex flex-col gap-6">
                <div className="grid grid-cols-2 gap-3">
                  {cuts.map((cut, index) => (
                    <div key={index} className="border border-purple-100 rounded-2xl overflow-hidden shadow-sm">
                      <div className="aspect-square bg-purple-50/50 flex items-center justify-center overflow-hidden">
                        {cut.loading ? (
                          <div className="flex flex-col items-center gap-2">
                            <Loader2 className="w-6 h-6 animate-spin text-[#7c3aed]" />
                            <span className="text-[10px] font-semibold text-purple-400">그리는 중</span>
                          </div>
                        ) : (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={cut.imageUrl} alt={`${index + 1}번 컷`} className="w-full h-full object-cover" />
                        )}
                      </div>
                      <div className="p-2.5 bg-white">
                        <p className="text-[11px] text-gray-700 leading-tight line-clamp-2">{cut.text}</p>
                      </div>
                    </div>
                  ))}
                </div>
                
                <div className="flex gap-2 justify-center">
                  <button
                    type="button"
                    onClick={handleDownload}
                    disabled={isDownloading || cuts.some((c) => c.loading)}
                    className="flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#f5f3ff] text-[#7c3aed] text-sm font-semibold hover:bg-[#ede9fe] transition disabled:opacity-50"
                  >
                    {isDownloading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
                    {isDownloading ? '저장 중...' : '저장'}
                  </button>
                  <button
                    type="button"
                    onClick={handleShare}
                    className="flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#f5f3ff] text-[#7c3aed] text-sm font-semibold hover:bg-[#ede9fe] transition"
                  >
                    <Share2 className="w-3.5 h-3.5" /> 공유
                  </button>
                </div>
              </div>
            ) : (
              <div className="text-center flex flex-col items-center gap-3 text-gray-400 py-8">
                <div className="w-16 h-16 rounded-full bg-[#f5f3ff] flex items-center justify-center">
                  <BookOpen className="w-7 h-7 text-purple-300" />
                </div>
                <p className="text-sm font-medium">이야기를 입력하고 버튼을 눌러보세요!</p>
              </div>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}