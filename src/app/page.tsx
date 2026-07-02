'use client';

import { useState, useEffect } from 'react';
import { Sparkles, Loader2, Palette, Smile } from 'lucide-react';

interface CutItem {
  cutIndex: number;
  imageUrl: string;
  text: string;
}

export default function Home() {
  const [story, setStory] = useState('');
  const [loading, setLoading] = useState(false);
  const [cuts, setCuts] = useState<CutItem[]>([]);
  
  const [dynamicMessage, setDynamicMessage] = useState('AI 작가가 이야기를 분석하는 중...');

  useEffect(() => {
    if (!loading) return;

    setDynamicMessage('AI 작가가 사연을 정밀 분석하고 콘티를 짜는 중... (0%)');

    const timer1 = setTimeout(() => setDynamicMessage('✍️ 1번 컷 스케치 및 채색 작업을 정성껏 진행 중... (25%)'), 12000);
    const timer2 = setTimeout(() => setDynamicMessage('🎨 2번 컷 인물 고정 및 디테일 터치 작업 중... (50%)'), 35000);
    const timer3 = setTimeout(() => setDynamicMessage('⚡ 3번 컷 하이라이트 및 반전 연출 드로잉 중... (75%)'), 70000);
    const timer4 = setTimeout(() => setDynamicMessage('✨ 4번 컷 최종 결말 마스킹 및 화질 개선 작업 중... (95%)'), 105000);
    const timer5 = setTimeout(() => setDynamicMessage('🚀 서버 캐시를 확인하고 완성본을 안전하게 조립하는 중... (99%)'), 130000);

    return () => {
      clearTimeout(timer1);
      clearTimeout(timer2);
      clearTimeout(timer3);
      clearTimeout(timer4);
      clearTimeout(timer5);
    };
  }, [loading]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!story.trim()) return;

    setCuts([]);
    setLoading(true);

    try {
      const response = await fetch('/api/story', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ story }),
      });
      const data = await response.json();
      
      if (data.success && data.cuts) {
        setCuts(data.cuts);
      } else {
        alert('만화 생성 중 에러가 발생했습니다.');
      }
    } catch (err) {
      console.error(err);
      alert('서버 응답 제한 시간을 초과했거나 연결에 실패했습니다.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f7f9fb] text-[#191c1e] font-sans flex flex-col">
      {/* 웹폰트 동적 스타일 주입 (컴파일 에러 우회) */}
      <style jsx global>{`
        @import url('https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:wght@600;700;800&display=swap');
        .logo-font {
          font-family: 'Bricolage Grotesque', sans-serif;
        }
      `}</style>

      {/* 헤더 */}
      <header className="border-b-4 border-[#191c1e] bg-white sticky top-0 z-50 shadow-sm">
        <div className="flex items-center justify-between w-full px-6 py-4 max-w-7xl mx-auto">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-[#4648d4] border-2 border-[#191c1e] flex items-center justify-center text-white font-bold text-xl rounded-md shadow-[2px_2px_0px_0px_#191c1e]">
              S4C
            </div>
            <span className="text-2xl font-extrabold tracking-tight logo-font">
              스토리네컷(Story4Cut)
            </span>
          </div>
        </div>
      </header>

      {/* 메인 콘텐츠 구역 */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* 왼쪽 입력 컨트롤 패널 */}
        <section className="lg:col-span-5 flex flex-col gap-6">
          <form onSubmit={handleSubmit} className="bg-white p-6 rounded-2xl border-4 border-[#191c1e] shadow-[6px_6px_0px_0px_#191c1e] flex flex-col gap-5">
            <h2 className="text-xl font-extrabold flex items-center gap-2 logo-font">
              <Palette className="text-[#4648d4]" /> 사연 입력
            </h2>
            <hr className="border-t-2 border-[#191c1e]" />

            <div className="flex flex-col gap-2">
              <textarea
                rows={4}
                className="w-full p-3 border-2 border-[#191c1e] rounded-xl focus:ring-0 focus:border-[#4648d4] font-medium text-sm"
                placeholder="만화로 만들고 싶은 사연을 적어주세요..."
                value={story}
                onChange={(e) => setStory(e.target.value)}
                disabled={loading}
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-[#4648d4] text-white font-bold text-base py-4 rounded-xl border-2 border-[#191c1e] shadow-[4px_4px_0px_0px_#191c1e] transition-all flex items-center justify-center gap-2 disabled:bg-slate-300"
            >
              {loading ? (
                <>
                  <Loader2 className="animate-spin" />
                  장인정신 만화 생성 중...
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

        {/* 오른쪽 장인정신 인생네컷 보드 */}
        <section className="lg:col-span-7 flex flex-col justify-center items-center w-full">
          <div className="bg-[#eceef0] p-6 rounded-2xl border-4 border-[#191c1e] w-full min-h-[580px] shadow-inner relative flex flex-col justify-center items-center">
            
            {loading ? (
              <div className="text-center flex flex-col items-center gap-4 px-6">
                <Loader2 className="w-12 h-12 animate-spin text-[#4648d4]" />
                <p className="font-extrabold text-base text-slate-800 tracking-tight animate-pulse bg-white border-2 border-[#191c1e] px-4 py-2 rounded-lg shadow-[2px_2px_0px_0px_#191c1e]">
                  {dynamicMessage}
                </p>
                <div className="flex flex-col gap-1 text-slate-400 font-bold text-xs mt-1">
                  <span>⚠️ 무료 고화질 그래픽 엔진을 분산 가동하고 있습니다.</span>
                  <span>이미지 깨짐을 완벽하게 방지하기 위해 약 2분 정도 소요됩니다.</span>
                </div>
              </div>
            ) : cuts.length > 0 ? (
              <div className="bg-white p-6 w-full border-4 border-[#191c1e] shadow-[6px_6px_0px_0px_#191c1e] rounded-xl flex flex-col gap-4">
                <div className="grid grid-cols-2 gap-4 bg-[#191c1e] p-4 rounded-lg shadow-inner">
                  {cuts.map((cut, index) => (
                    <div key={index} className="bg-white border-2 border-[#191c1e] aspect-square overflow-hidden relative flex flex-col justify-between p-1">
                      <span className="absolute top-2 left-2 z-10 font-mono font-black text-[10px] bg-black text-white px-2 py-0.5 rounded">
                        0{index + 1}
                      </span>
                      
                      <div className="w-full flex-1 bg-slate-100 relative overflow-hidden rounded flex items-center justify-center">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img 
                          src={cut.imageUrl} 
                          alt={`${index + 1}번 컷`} 
                          className="w-full h-full object-cover"
                        />
                      </div>

                      <div className="bg-yellow-50/90 border-t-2 border-[#191c1e] p-2 min-h-[48px] flex items-center justify-center text-center">
                        <p className="text-[11px] font-black text-slate-800 leading-tight">
                          {cut.text}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="text-center flex flex-col items-center gap-3 py-12">
                <div className="w-16 h-16 bg-white border-2 border-[#191c1e] rounded-full flex items-center justify-center shadow-[3px_3px_0px_0px_#191c1e]">
                  <Smile className="w-8 h-8 text-[#4648d4]" />
                </div>
                <p className="font-bold text-slate-600 text-sm mt-2">사연을 적고 만화 만들기 버튼을 눌러보세요!</p>
              </div>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}