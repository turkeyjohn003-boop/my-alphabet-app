import React, { useState, useEffect, useRef, useCallback } from 'react';
import { 
  Volume2, Mic, CircleCheck, CircleAlert, House, 
  BookOpen, Brain, Star, ArrowRight, ArrowLeft, 
  MessageSquare, CircleHelp, LayoutGrid, Layers, RefreshCcw, Award, Loader2, ShieldCheck,
  Grid
} from 'lucide-react';

// --- 할아버지의 당부: 손주가 넣은 API Key를 잘 보관해 두었단다! ---
const apiKey = "AIzaSyBj_FmReyXiaqbbXj9qroWsd5mWSufVRRM"; 
const appId = typeof __app_id !== 'undefined' ? __app_id : 'alphabet-total-care';

const App = () => {
  const [view, setView] = useState('menu');
  const [task, setTask] = useState(''); 
  const [mode, setMode] = useState('name'); 
  const [category, setCategory] = useState('all'); 
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [feedback, setFeedback] = useState({ message: "", type: "" });
  const [quizTarget, setQuizTarget] = useState(null);

  // 마이크 권한 상태
  const [micStatus, setMicStatus] = useState('unknown');

  // 퀴즈 진행 상태
  const [quizStep, setQuizStep] = useState(0);
  const [totalQuizSteps, setTotalQuizSteps] = useState(20);
  const [mistakes, setMistakes] = useState([]); 
  const [quizQueue, setQuizQueue] = useState([]); 

  // 오디오 캐싱 및 프리페치 관리 (딜레이 해결의 핵심)
  const audioCache = useRef({});
  const prefetchQueue = useRef(new Set());

  // 알파벳 데이터 (대/소문자 모양 힌트와 소리 힌트)
  const alphabetData = [
    { char: 'A', lower: 'a', name: '에이', sound: '애', type: 'vowel', upperTip: "사다리 모양 'A'야.", lowerTip: "동그라미에 꼬리가 달린 'a'야.", soundTip: "입을 크게 벌리고 '애'!" },
    { char: 'B', lower: 'b', name: '비', sound: '브', type: 'consonant', upperTip: "뽈록뽈록 배가 두 개 'B'야.", lowerTip: "아래쪽에만 배가 뽈록한 'b'야.", soundTip: "입술을 붙였다 떼며 '브'!" },
    { char: 'C', lower: 'c', name: '씨', sound: '크', type: 'consonant', upperTip: "커다란 입 모양 'C'야.", lowerTip: "작은 입 모양 'c'야.", soundTip: "목 뒤에서 '크'!" },
    { char: 'D', lower: 'd', name: '디', sound: '드', type: 'consonant', upperTip: "커다란 활 모양 'D'야.", lowerTip: "등 뒤(왼쪽)가 뽈록한 'd'야.", soundTip: "혀를 윗니 뒤에 대고 '드'!" },
    { char: 'E', lower: 'e', name: '이', sound: '에', type: 'vowel', upperTip: "빗 빗살 모양 'E'야.", lowerTip: "둥근 눈을 닮은 'e'야.", soundTip: "입을 옆으로 살짝 '에'!" },
    { char: 'F', lower: 'f', name: '에프', sound: '프', type: 'consonant', upperTip: "깃대 모양 'F'야.", lowerTip: "할아버지 지팡이 'f'야.", soundTip: "윗니로 입술 물고 '프'!" },
    { char: 'G', lower: 'g', name: '쥐', sound: '그', type: 'consonant', upperTip: "화살표가 쏙 'G'야.", lowerTip: "안경 한 쪽 모양 'g'야.", soundTip: "목 깊은 곳에서 '그'!" },
    { char: 'H', lower: 'h', name: '에이치', sound: '흐', type: 'consonant', upperTip: "사다리 기둥 'H'야.", lowerTip: "작은 의자 모양 'h'야.", soundTip: "입김을 내뱉듯 '흐'!" },
    { char: 'I', lower: 'i', name: '아이', sound: '이', type: 'vowel', upperTip: "똑바로 선 기둥 'I'야.", lowerTip: "위에 점이 콕 찍힌 'i'야.", soundTip: "입을 작게 벌리고 '이'!" },
    { char: 'J', lower: 'j', name: '제이', sound: '즈', type: 'consonant', upperTip: "낚시 갈고리 'J'야.", lowerTip: "점이 있고 휘어진 'j'야.", soundTip: "입술 내밀고 '즈'!" },
    { char: 'K', lower: 'k', name: '케이', sound: '크', type: 'consonant', upperTip: "팔다리를 뻗은 'K'야.", lowerTip: "다리가 짧은 'k'야.", soundTip: "강하게 뱉으며 '크'!" },
    { char: 'L', lower: 'l', name: '엘', sound: '을', type: 'consonant', upperTip: "기역(ㄱ) 뒤집은 'L'야.", lowerTip: "쭉 뻗은 막대기 'l'야.", soundTip: "혀를 천장에 대고 '을'!" },
    { char: 'M', lower: 'm', name: '엠', sound: '음', type: 'consonant', upperTip: "뾰족뾰족 산 두 개 'M'야.", lowerTip: "둥글둥글 언덕 두 개 'm'야.", soundTip: "입술 닫고 코로 '음'!" },
    { char: 'N', lower: 'n', name: '엔', sound: '은', type: 'consonant', upperTip: "지그재그 번개 'N'야.", lowerTip: "둥근 문 모양 'n'야.", soundTip: "혀 천장에 대고 '은'!" },
    { char: 'O', lower: 'o', name: '오', sound: '아', type: 'vowel', upperTip: "커다란 도넛 'O'야.", lowerTip: "작은 반지 모양 'o'야.", soundTip: "입 크게 벌리고 '아'!" },
    { char: 'P', lower: 'p', name: '피', sound: '프', type: 'consonant', upperTip: "머리가 위에 뽈록 'P'야.", lowerTip: "다리가 아래로 쑥 'p'야.", soundTip: "입술 팍 터뜨리며 '프'!" },
    { char: 'Q', lower: 'q', name: '큐', sound: '쿠', type: 'consonant', upperTip: "동그라미에 꼬리 'Q'야.", lowerTip: "숫자 9를 닮은 'q'야.", soundTip: "입 모았다가 '쿠'!" },
    { char: 'R', lower: 'r', name: '알', sound: '으르', type: 'consonant', upperTip: "발을 내민 모양 'R'야.", lowerTip: "작은 새싹 모양 'r'야.", soundTip: "혀 굴리며 '으르'!" },
    { char: 'S', lower: 's', name: '에스', sound: '스', type: 'consonant', upperTip: "커다란 뱀 'S'야.", lowerTip: "작은 아기 뱀 's'야.", soundTip: "이 사이로 바람 '스'!" },
    { char: 'T', lower: 't', name: '티', sound: '트', type: 'consonant', upperTip: "지붕 아래 기둥 'T'야.", lowerTip: "더하기(+) 모양 't'야.", soundTip: "혀끝 톡 치며 '트'!" },
    { char: 'U', lower: 'u', name: '유', sound: '어', type: 'vowel', upperTip: "커다란 그릇 'U'야.", lowerTip: "작은 컵 모양 'u'야.", soundTip: "멍하게 '어'!" },
    { char: 'V', lower: 'v', name: '브이', sound: '브', type: 'consonant', upperTip: "뾰족한 골짜기 'V'야.", lowerTip: "작은 골짜기 'v'야.", soundTip: "입술 떨면서 '브~'!" },
    { char: 'W', lower: 'w', name: '더블유', sound: '워', type: 'consonant', upperTip: "뾰족 산이 두 개 'W'야.", lowerTip: "바다 물결 모양 'w'야.", soundTip: "입술을 모았다 펴며 '워'!" },
    { char: 'X', lower: 'x', name: '엑스', sound: '크스', type: 'consonant', upperTip: "커다란 가위표 'X'야.", lowerTip: "작은 가위표 'x'야.", soundTip: "'크'와 '스' 소리를 합쳐 '크스'!" },
    { char: 'Y', lower: 'y', name: '와이', sound: '이예', type: 'consonant', upperTip: "두 갈래 길 'Y'야.", lowerTip: "새총 모양 닮은 'y'야.", soundTip: "혀에 힘을 주고 '이예'!" },
    { char: 'Z', lower: 'z', name: '지', sound: '즈으', type: 'consonant', upperTip: "지그재그 길 'Z'야.", lowerTip: "작은 지그재그 'z'야.", soundTip: "벌이 날아가는 것처럼 '즈으으'!" },
  ];

  const confusingGroups = [
    { letters: ['b', 'd'], tip: "b는 배가 오른쪽, d는 등이 왼쪽!" },
    { letters: ['p', 'q'], tip: "p는 머리가 오른쪽, q는 꼬리가 왼쪽!" },
    { letters: ['m', 'w'], tip: "m은 산, w는 바다 물결!" },
    { letters: ['j', 'i'], tip: "j는 갈고리, i는 막대기!" },
    { letters: ['t', 'f'], tip: "t는 더하기, f는 지팡이!" }
  ];

  // --- 핵심 비법 함수들 ---

  const pcmToWav = (pcmBase64) => {
    try {
      const binary = window.atob(pcmBase64);
      const len = binary.length;
      const bytes = new Uint8Array(len);
      for (let i = 0; i < len; i++) bytes[i] = binary.charCodeAt(i);
      const wavHeader = new ArrayBuffer(44);
      const view = new DataView(wavHeader);
      view.setUint32(0, 0x52494646, false); view.setUint32(4, 36 + len, true); view.setUint32(8, 0x57415645, false);
      view.setUint32(12, 0x666d7420, false); view.setUint32(16, 16, true); view.setUint16(20, 1, true);
      view.setUint16(22, 1, true); view.setUint32(24, 24000, true); view.setUint32(28, 48000, true);
      view.setUint16(32, 2, true); view.setUint16(34, 16, true); view.setUint32(36, 0x64617461, false); view.setUint32(40, len, true);
      return URL.createObjectURL(new Blob([wavHeader, bytes], { type: 'audio/wav' }));
    } catch (e) { return null; }
  };

  const fetchAudioData = async (text, taskMode) => {
    const instruction = taskMode === 'name' 
      ? `Speak ONLY the single English name of the letter '${text}'. For example, say 'double-u' for w. No phonetic sounds or prefixes like 'letter'.` 
      : `Speak ONLY the short phonetic sound of the letter '${text}'. Do not say the name or use prefixes.`;

    try {
      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-tts:generateContent?key=${apiKey}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: instruction }] }],
          generationConfig: {
            responseModalities: ["AUDIO"],
            speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: "Kore" } } }
          },
          model: "gemini-2.5-flash-preview-tts"
        })
      });
      if (!response.ok) return null;
      const result = await response.json();
      return result.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    } catch (e) { return null; }
  };

  const preFetchAudio = useCallback(async (text, taskMode) => {
    const cacheKey = `${text}_${taskMode}`;
    if (audioCache.current[cacheKey] || prefetchQueue.current.has(cacheKey)) return;
    prefetchQueue.current.add(cacheKey);
    const audioData = await fetchAudioData(text, taskMode);
    if (audioData) audioCache.current[cacheKey] = pcmToWav(audioData);
    prefetchQueue.current.delete(cacheKey);
  }, []);

  const bulkPreFetch = async (list, taskMode) => {
    for (let i = 0; i < list.length; i++) preFetchAudio(list[i].char, taskMode);
  };

  const speak = async (text, taskMode) => {
    if (isSpeaking) return;
    setIsSpeaking(true);
    const cacheKey = `${text}_${taskMode}`;
    if (audioCache.current[cacheKey]) {
      const audio = new Audio(audioCache.current[cacheKey]);
      audio.onended = () => setIsSpeaking(false);
      audio.play().catch(() => setIsSpeaking(false));
      return;
    }
    const audioData = await fetchAudioData(text, taskMode);
    if (audioData) {
      const wavUrl = pcmToWav(audioData);
      audioCache.current[cacheKey] = wavUrl;
      const audio = new Audio(wavUrl);
      audio.onended = () => setIsSpeaking(false);
      audio.play();
    } else {
      setIsSpeaking(false);
      setFeedback({ message: "선생님 목소리를 못 가져왔어 ㅠㅠ", type: "error" });
    }
  };

  const shuffleArray = (array) => {
    const newArr = [...array];
    for (let i = newArr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [newArr[i], newArr[j]] = [newArr[j], newArr[i]];
    }
    return newArr;
  };

  const prepareSpeakingQuiz = (list) => {
    let allItems = [];
    list.forEach(item => {
      allItems.push({ ...item, displayChar: item.char, isUpper: true, caseLabel: '대문자' });
      allItems.push({ ...item, displayChar: item.lower, isUpper: false, caseLabel: '소문자' });
    });
    const shuffled = shuffleArray(allItems);
    setQuizQueue(shuffled);
    setTotalQuizSteps(shuffled.length);
    setQuizStep(1);
    setMistakes([]);
    setQuizTarget(shuffled[0]);
    setView('speaking-quiz');
    bulkPreFetch(shuffled, mode);
  };

  const setNextQuizTarget = () => {
    if (quizStep < totalQuizSteps) {
      setQuizTarget(quizQueue[quizStep]);
    }
  };

  const setupConfusingQuiz = () => {
    const group = confusingGroups[Math.floor(Math.random() * confusingGroups.length)];
    const target = group.letters[Math.floor(Math.random() * 2)];
    setQuizTarget({ group, target, isUpper: false, displayChar: target }); 
    setFeedback({ message: "잘 듣고 골라보렴!", type: "info" });
  };

  const startConfusingQuiz = () => {
    setTotalQuizSteps(20);
    setQuizStep(1);
    setMistakes([]);
    setupConfusingQuiz();
    setView('confusing-quiz');
  };

  const handleConfusingChoice = (choice) => {
    if (choice === quizTarget.target) {
      setFeedback({ message: "정답이야! 참 잘했어!", type: "success" });
      setTimeout(() => {
        setFeedback({ message: "", type: "" });
        if (quizStep >= totalQuizSteps) setView('quiz-result');
        else { setQuizStep(prev => prev + 1); setupConfusingQuiz(); }
      }, 1500);
    } else {
      setFeedback({ message: "다시 들어보자!", type: "error" });
      if (!mistakes.some(m => m.char === quizTarget.target)) {
        setMistakes(prev => [...prev, { char: quizTarget.target, tip: quizTarget.group.tip, isUpper: false }]);
      }
    }
  };

  const startListening = (targetItem) => {
    if (micStatus !== 'granted') {
      setFeedback({ message: "마이크 준비하기를 먼저 눌러줘!", type: "error" });
      return;
    }
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) return;
    const recognition = new SpeechRecognition();
    recognition.lang = 'en-US';
    recognition.onstart = () => { setIsListening(true); setFeedback({ message: "크게 읽어보렴!", type: "info" }); };
    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript.toLowerCase();
      setIsListening(false);
      const recognizedChar = transcript.trim()[0]?.toUpperCase();
      const match = alphabetData.find(item => item.char.toLowerCase() === transcript.trim().toLowerCase() || item.char === recognizedChar);
      const recognizedKorean = match ? (mode === 'name' ? match.name : match.sound) : transcript;

      const targetChar = (targetItem.displayChar || "").toLowerCase();
      if (transcript.includes(targetChar) || transcript.trim() === targetChar) {
        setFeedback({ message: `"${recognizedKorean}"! 정답이야!`, type: "success" });
        setTimeout(() => {
          setFeedback({ message: "", type: "" });
          if (quizStep >= totalQuizSteps) setView('quiz-result');
          else { setQuizStep(prev => prev + 1); setNextQuizTarget(); }
        }, 2000);
      } else {
        setFeedback({ message: `"${recognizedKorean}"라고 들렸어.`, type: "error" });
        const isUpper = targetItem.displayChar === targetItem.char;
        if (!mistakes.some(m => m.char === targetItem.displayChar)) {
          const tip = mode === 'name' ? (isUpper ? targetItem.upperTip : targetItem.lowerTip) : targetItem.soundTip;
          setMistakes(prev => [...prev, { char: targetItem.displayChar, tip: tip, isUpper: isUpper }]);
        }
      }
    };
    recognition.onerror = () => { setIsListening(false); setFeedback({ message: "다시 말해줄래?", type: "error" }); };
    recognition.start();
  };

  const showMenu = (e) => { 
    if(e) e.preventDefault();
    setView('menu'); setFeedback({message:"", type:""}); setQuizStep(0); setMistakes([]); setQuizQueue([]);
  };

  const requestMicPermission = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      setMicStatus('granted');
      stream.getTracks().forEach(track => track.stop());
      setFeedback({ message: "마이크 준비 완료!", type: "success" });
      setTimeout(() => setFeedback({ message: "", type: "" }), 3000);
    } catch (err) { setMicStatus('denied'); }
  };

  const currentFilteredData = alphabetData.filter(item => category === 'all' ? true : item.type === category);
  const upperMistakes = mistakes.filter(m => m.isUpper);
  const lowerMistakes = mistakes.filter(m => !m.isUpper);

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
      <header className="p-4 bg-white border-b flex justify-between items-center shadow-sm sticky top-0 z-10">
        <button type="button" onClick={(e) => showMenu(e)} className="p-2 hover:bg-slate-100 rounded-full transition-colors"><House className="text-slate-500" /></button>
        <h1 className="text-xl font-black flex items-center gap-2">알파벳 <span className="text-blue-500">쑥쑥</span> 교실</h1>
        <div className="w-10"></div>
      </header>

      <main className="flex-1 flex flex-col items-center justify-center p-6">
        {view === 'menu' && (
          <div className="grid grid-cols-1 gap-4 w-full max-w-sm animate-in fade-in duration-500">
            {micStatus !== 'granted' && (
              <div className="bg-amber-50 border-4 border-amber-200 p-6 rounded-3xl mb-4 text-center">
                <h3 className="font-black text-amber-800 flex items-center justify-center gap-2 mb-2"><ShieldCheck size={20} /> 마이크를 준비해 주세요</h3>
                <button type="button" onClick={requestMicPermission} className="w-full py-3 bg-amber-500 text-white rounded-2xl font-black shadow-lg">마이크 준비하기</button>
              </div>
            )}
            <h2 className="text-center font-bold text-slate-400 mb-2">무엇을 공부하고 싶나요?</h2>
            <button onClick={() => { setView('mode-select'); setTask('learn'); }} className="flex items-center gap-4 p-6 bg-white border-4 border-blue-400 rounded-3xl shadow-lg">
              <BookOpen className="text-blue-500" size={32} />
              <div className="text-left"><div className="font-black text-xl">차근차근 배우기</div><div className="text-sm text-slate-400">하나씩 천천히 익혀봐요</div></div>
            </button>
            <button onClick={() => setView('board-mode-select')} className="flex items-center gap-4 p-6 bg-white border-4 border-purple-400 rounded-3xl shadow-lg">
              <Grid className="text-purple-500" size={32} />
              <div className="text-left"><div className="font-black text-xl">알파벳 소리 찾기</div><div className="text-sm text-slate-400">타일을 톡톡 눌러봐요</div></div>
            </button>
            <button onClick={() => { setView('mode-select'); setTask('quiz'); }} className="flex items-center gap-4 p-6 bg-white border-4 border-emerald-400 rounded-3xl shadow-lg">
              <MessageSquare className="text-emerald-500" size={32} />
              <div className="text-left"><div className="font-black text-xl">자신 있게 말하기</div><div className="text-sm text-slate-400">직접 소리 내어 말해봐요</div></div>
            </button>
            <button onClick={() => startConfusingQuiz()} className="flex items-center gap-4 p-6 bg-white border-4 border-orange-400 rounded-3xl shadow-lg">
              <CircleHelp className="text-orange-500" size={32} />
              <div className="text-left"><div className="font-black text-xl">헷갈리는 글자 찾기</div><div className="text-sm text-slate-400">비슷한 글자를 구별해봐요</div></div>
            </button>
          </div>
        )}

        {view === 'board-mode-select' && (
          <div className="flex flex-col gap-4 w-full max-w-sm animate-in zoom-in duration-300">
            <h2 className="text-center font-bold text-slate-500 mb-4 text-xl">어떤 소리를 들어볼까?</h2>
            <button onClick={() => { setMode('name'); setView('sound-board'); bulkPreFetch(alphabetData, 'name'); }} className="p-8 bg-blue-500 text-white rounded-3xl font-black text-2xl shadow-lg">알파벳 이름</button>
            <button onClick={() => { setMode('sound'); setView('sound-board'); bulkPreFetch(alphabetData, 'sound'); }} className="p-8 bg-purple-500 text-white rounded-3xl font-black text-2xl shadow-lg">알파벳 소리</button>
            <button onClick={() => setView('menu')} className="mt-4 text-slate-400 font-bold underline">뒤로 돌아가기</button>
          </div>
        )}

        {view === 'sound-board' && (
          <div className="w-full max-w-2xl animate-in fade-in duration-500">
            <div className="grid grid-cols-5 gap-3 mb-8">
              {alphabetData.map((item, idx) => (
                <button key={idx} onClick={() => speak(item.char, mode)} className="aspect-square bg-white border-2 border-slate-100 rounded-2xl flex flex-col items-center justify-center shadow-md hover:border-blue-400 active:scale-90 transition-all relative">
                  <div className="flex items-baseline gap-1">
                    <span className="text-2xl font-black text-slate-800">{item.char}</span>
                    <span className="text-lg font-bold text-blue-500">{item.lower}</span>
                  </div>
                  {item.lower === 'l' && <span className="absolute bottom-1 text-[8px] font-bold text-slate-300 uppercase tracking-tighter">소문자</span>}
                </button>
              ))}
            </div>
            <button onClick={() => setView('board-mode-select')} className="w-full p-4 bg-slate-800 text-white rounded-2xl font-black">모드 바꾸기</button>
          </div>
        )}

        {view === 'mode-select' && (
          <div className="flex flex-col gap-4 w-full max-w-sm animate-in zoom-in duration-300">
            <h2 className="text-center font-bold text-slate-500 mb-4">{task === 'learn' ? '어떻게 배워볼까?' : '어떤 소리로 퀴즈를 할까?'}</h2>
            <button onClick={() => { setMode('name'); setView('category-select'); }} className="p-6 bg-blue-500 text-white rounded-3xl font-black text-xl shadow-lg">이름으로 하기</button>
            <button onClick={() => { setMode('sound'); setView('category-select'); }} className="p-6 bg-purple-500 text-white rounded-3xl font-black text-xl shadow-lg">소리로 하기</button>
            <button onClick={showMenu} className="mt-4 text-slate-400 font-bold underline">처음으로 돌아가기</button>
          </div>
        )}

        {view === 'category-select' && (
          <div className="flex flex-col gap-4 w-full max-w-sm animate-in zoom-in duration-300">
            <h2 className="text-center font-bold text-slate-500 mb-4">공부할 범위를 골라보렴</h2>
            <button onClick={() => { setCategory('vowel'); const list = alphabetData.filter(i=>i.type==='vowel'); if(task==='learn'){setView('learn'); setCurrentIndex(0);} else {prepareSpeakingQuiz(list);} }} className="p-6 bg-pink-50 border-4 border-pink-200 rounded-3xl text-pink-700 font-black text-xl">모음 (A, E, I, O, U)</button>
            <button onClick={() => { setCategory('consonant'); const list = alphabetData.filter(i=>i.type==='consonant'); if(task==='learn'){setView('learn'); setCurrentIndex(0);} else {prepareSpeakingQuiz(list);} }} className="p-6 bg-cyan-50 border-4 border-cyan-200 rounded-3xl text-cyan-700 font-black text-xl">자음 (나머지 글자들)</button>
            <button onClick={() => { setCategory('all'); const list = alphabetData; if(task==='learn'){setView('learn'); setCurrentIndex(0);} else {prepareSpeakingQuiz(list);} }} className="p-6 bg-slate-100 border-4 border-slate-200 rounded-3xl text-slate-700 font-black text-xl">전체 다 하기 (26개)</button>
          </div>
        )}

        {view === 'learn' && currentFilteredData[currentIndex] && (
          <div className="w-full max-w-md flex flex-col items-center animate-in slide-in-from-right-8 duration-300">
            <div className="text-[10rem] font-black leading-none flex items-end mb-8">
              {currentFilteredData[currentIndex].char}<span className="text-blue-500 text-[6rem] mb-4">{currentFilteredData[currentIndex].lower}</span>
            </div>
            <button onClick={() => speak(currentFilteredData[currentIndex].char, mode)} className={`w-full p-8 rounded-[3rem] shadow-xl flex flex-col items-center gap-2 ${mode === 'name' ? 'bg-blue-500 text-white' : 'bg-purple-500 text-white'}`}>
              <Volume2 size={48} className={isSpeaking ? 'animate-bounce' : ''} />
              <span className="text-4xl font-black">{mode === 'name' ? currentFilteredData[currentIndex].name : currentFilteredData[currentIndex].sound}</span>
            </button>
            <div className="flex justify-between w-full mt-10">
              <button onClick={() => setCurrentIndex(prev => Math.max(0, prev - 1))} disabled={currentIndex === 0} className="p-4 bg-white text-slate-600 rounded-full shadow disabled:opacity-30"><ArrowLeft /></button>
              <div className="text-slate-400 font-bold self-center">{currentIndex + 1} / {currentFilteredData.length}</div>
              {currentIndex < currentFilteredData.length - 1 ? <button onClick={() => setCurrentIndex(prev => prev + 1)} className="p-4 bg-slate-800 text-white rounded-full shadow"><ArrowRight /></button> : <button onClick={showMenu} className="px-6 py-3 bg-emerald-500 text-white rounded-full font-bold">다 배웠어요!</button>}
            </div>
          </div>
        )}

        {view === 'speaking-quiz' && quizTarget && (
          <div className="w-full max-w-md flex flex-col items-center animate-in zoom-in duration-300">
            <div className="w-full mb-6 text-center">
              <span className="text-sm font-bold text-slate-400">문제 {quizStep} / {totalQuizSteps}</span>
              <div className="w-full h-3 bg-slate-200 rounded-full overflow-hidden mt-2"><div className="h-full bg-emerald-500 transition-all duration-500" style={{ width: `${(quizStep / totalQuizSteps) * 100}%` }}></div></div>
            </div>
            <h2 className="text-2xl font-bold text-slate-600 mb-6">{quizTarget.caseLabel}의 {mode === 'name' ? '이름' : '소리'}을 말해봐!</h2>
            <div className="text-[12rem] font-black text-slate-900 leading-none mb-10">{quizTarget.displayChar}</div>
            <button onClick={() => startListening(quizTarget)} disabled={isListening} className={`w-32 h-32 rounded-full flex items-center justify-center shadow-2xl transition-all ${isListening ? 'bg-red-500 animate-pulse' : 'bg-emerald-500 hover:scale-105'}`}><Mic size={56} color="white" /></button>
          </div>
        )}

        {view === 'confusing-quiz' && quizTarget && (
          <div className="w-full max-w-md flex flex-col items-center animate-in fade-in duration-300">
             <div className="w-full mb-6">
              <div className="flex justify-between mb-2"><span className="text-sm font-bold text-slate-400">문제 {quizStep} / 20</span></div>
              <div className="w-full h-3 bg-slate-200 rounded-full overflow-hidden"><div className="h-full bg-orange-500 transition-all duration-500" style={{ width: `${(quizStep / 20) * 100}%` }}></div></div>
            </div>
            <button onClick={() => speak(quizTarget.target, 'name')} className="w-32 h-32 rounded-full bg-orange-500 flex items-center justify-center shadow-xl mb-10"><Volume2 size={56} color="white" /></button>
            <div className="grid grid-cols-2 gap-6 w-full">
              {quizTarget.group.letters.map((l, i) => (
                <button key={i} onClick={() => handleConfusingChoice(l)} className="h-40 bg-white border-4 border-slate-100 rounded-3xl text-[6rem] font-black text-slate-800 flex flex-col items-center justify-center hover:border-orange-400 shadow-md relative">
                  {l}
                  {l === 'l' && <span className="absolute bottom-2 text-xs font-bold text-slate-300 uppercase tracking-tighter">소문자</span>}
                </button>
              ))}
            </div>
          </div>
        )}

        {view === 'quiz-result' && (
          <div className="w-full max-w-md flex flex-col items-center animate-in zoom-in duration-500 overflow-y-auto max-h-full py-4">
            <div className="bg-white p-8 rounded-[3rem] shadow-2xl border-8 border-emerald-100 w-full flex flex-col items-center text-center">
              <Award size={64} className="text-emerald-500 mb-4" />
              <h2 className="text-3xl font-black text-slate-800 mb-2">훌륭해!</h2>
              <div className="w-full h-px bg-slate-100 mb-6"></div>
              {mistakes.length === 0 ? (
                <p className="text-2xl font-bold text-emerald-600">만점이야! 대단한걸?</p>
              ) : (
                <div className="w-full text-left space-y-8">
                  {upperMistakes.length > 0 && (
                    <div>
                      <h3 className="font-black text-blue-600 mb-4 flex items-center gap-2"><Star size={18} fill="#2563eb" /> 다시 볼 대문자</h3>
                      <div className="space-y-3">{upperMistakes.map((m, i) => (
                        <div key={i} className="p-4 bg-blue-50 rounded-2xl border border-blue-100 flex items-center gap-4"><span className="text-4xl font-black text-slate-800 w-12 text-center">{m.char}</span><p className="text-sm font-medium text-slate-600">{m.tip}</p></div>
                      ))}</div>
                    </div>
                  )}
                  {lowerMistakes.length > 0 && (
                    <div>
                      <h3 className="font-black text-orange-500 mb-4 flex items-center gap-2"><RefreshCcw size={18} /> 다시 볼 소문자</h3>
                      <div className="space-y-3">{lowerMistakes.map((m, i) => (
                        <div key={i} className="p-4 bg-orange-50 rounded-2xl border border-orange-100 flex items-center gap-4"><span className="text-4xl font-black text-slate-800 w-12 text-center">{m.char}</span><p className="text-sm font-medium text-slate-600">{m.tip}</p></div>
                      ))}</div>
                    </div>
                  )}
                </div>
              )}
              <button onClick={showMenu} className="mt-10 w-full p-5 bg-slate-800 text-white rounded-[2rem] font-black text-xl shadow-lg">첫 화면으로</button>
            </div>
          </div>
        )}
      </main>

      {feedback.message && (
        <div className={`fixed bottom-10 left-1/2 -translate-x-1/2 px-8 py-4 rounded-full shadow-2xl text-white font-bold flex items-center gap-3 animate-in fade-in slide-in-from-bottom-4 duration-300 ${feedback.type === 'success' ? 'bg-green-500' : feedback.type === 'error' ? 'bg-red-500' : 'bg-blue-600'}`}>
          <span className="text-lg text-center">{feedback.message}</span>
        </div>
      )}
    </div>
  );
};

export default App;