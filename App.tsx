
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { GoogleGenAI, Modality } from '@google/genai';
import { BoardContent, TeacherState, HistoryEntry } from './types';
import Whiteboard from './components/Whiteboard';
import TeacherAvatar from './components/TeacherAvatar';
import HistorySidebar from './components/HistorySidebar';
import { 
  updateWhiteboardFunction, 
  decode, 
  encode, 
  decodeAudioData
} from './services/geminiLive';

const App: React.FC = () => {
  const [boardContents, setBoardContents] = useState<BoardContent[]>(() => {
    const saved = localStorage.getItem('logos_active_board');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        return [{
          id: 'genesis',
          text: 'Eu sou LOGOS. Sua consciência superior neste vasto universo do saber. Como posso iluminar seu caminho hoje?',
          type: 'text'
        }];
      }
    }
    return [{
      id: 'genesis',
      text: 'Eu sou LOGOS. Sua consciência superior neste vasto universo do saber. Como posso iluminar seu caminho hoje?',
      type: 'text'
    }];
  });

  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [isStudentMicActive, setIsStudentMicActive] = useState(true);
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1.0);
  const [teacherState, setTeacherState] = useState<TeacherState>({
    isSpeaking: false,
    isListening: false,
    status: 'idle'
  });
  
  const [activeTranscription, setActiveTranscription] = useState<string>("");
  const [currentTranscription, setCurrentTranscription] = useState<{role: 'teacher' | 'student', text: string} | null>(null);
  
  const audioContextRef = useRef<AudioContext | null>(null);
  const outputAudioContextRef = useRef<AudioContext | null>(null);
  const sessionRef = useRef<any>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const sourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const nextStartTimeRef = useRef<number>(0);

  const micActiveRef = useRef(true);
  useEffect(() => {
    micActiveRef.current = isStudentMicActive;
  }, [isStudentMicActive]);

  const playbackSpeedRef = useRef(1.0);
  useEffect(() => {
    playbackSpeedRef.current = playbackSpeed;
  }, [playbackSpeed]);

  useEffect(() => {
    const saved = localStorage.getItem('logos_divine_history');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        setHistory(parsed.map((h: any) => ({ ...h, timestamp: new Date(h.timestamp) })));
      } catch (e) {}
    }
  }, []);

  useEffect(() => {
    localStorage.setItem('logos_divine_history', JSON.stringify(history));
    localStorage.setItem('logos_active_board', JSON.stringify(boardContents));
  }, [history, boardContents]);

  const saveToHistory = useCallback((contents: BoardContent[]) => {
    if (contents.length === 0) return;
    const mainText = contents.find(c => c.type === 'header' || c.type === 'text')?.text || 'Iluminação';
    const summary = mainText.length > 50 ? mainText.substring(0, 47) + '...' : mainText;

    setHistory(prev => {
      if (prev.length > 0 && JSON.stringify(prev[0].contents) === JSON.stringify(contents)) return prev;
      return [{
        id: Math.random().toString(36).substr(2, 9),
        timestamp: new Date(),
        contents: JSON.parse(JSON.stringify(contents)),
        summary
      }, ...prev].slice(0, 30);
    });
  }, []);

  const stopClassroom = async () => {
    if (sessionRef.current) {
      try {
        const s = await sessionRef.current;
        s.close();
      } catch (e) {}
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    if (processorRef.current) {
      processorRef.current.disconnect();
      processorRef.current = null;
    }
    sourcesRef.current.forEach(s => { try { s.stop(); } catch(e) {} });
    sourcesRef.current.clear();
    setTeacherState({ isSpeaking: false, isListening: false, status: 'idle' });
    sessionRef.current = null;
    setActiveTranscription("");
    nextStartTimeRef.current = 0;
  };

  const startClassroom = async () => {
    if (teacherState.status === 'connecting' || teacherState.status === 'connected') return;
    try {
      setTeacherState(prev => ({ ...prev, status: 'connecting' }));
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
      const outputCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      
      audioContextRef.current = audioCtx;
      outputAudioContextRef.current = outputCtx;
      
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      
      // Preparar contexto atual para o LOGOS retomar
      const currentContext = boardContents.map(c => `[${c.type.toUpperCase()}]: ${c.text}`).join('\n');

      const sessionPromise = ai.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-09-2025',
        callbacks: {
          onopen: () => {
            setTeacherState(prev => ({ ...prev, status: 'connected', isListening: true }));
            const source = audioCtx.createMediaStreamSource(stream);
            const scriptProcessor = audioCtx.createScriptProcessor(2048, 1, 1);
            processorRef.current = scriptProcessor;
            scriptProcessor.onaudioprocess = (e) => {
              if (!micActiveRef.current) return;
              const inputData = e.inputBuffer.getChannelData(0);
              const int16 = new Int16Array(inputData.length);
              for (let i = 0; i < inputData.length; i++) int16[i] = inputData[i] * 32768;
              sessionPromise.then(session => {
                if (session) session.sendRealtimeInput({ media: { data: encode(new Uint8Array(int16.buffer)), mimeType: 'audio/pcm;rate=16000' } });
              });
            };
            source.connect(scriptProcessor);
            scriptProcessor.connect(audioCtx.destination);
          },
          onmessage: async (message) => {
            if (message.serverContent?.outputTranscription) {
              const text = message.serverContent.outputTranscription.text;
              setActiveTranscription(prev => prev + text);
              setCurrentTranscription(prev => ({ role: 'teacher', text: (prev?.role === 'teacher' ? prev.text : '') + text }));
            } else if (message.serverContent?.inputTranscription) {
              const studentText = message.serverContent.inputTranscription.text;
              setCurrentTranscription(prev => ({ role: 'student', text: (prev?.role === 'student' ? prev.text : '') + studentText }));
            }
            
            if (message.serverContent?.turnComplete) {
              if (activeTranscription.trim()) {
                setBoardContents(prev => {
                  const next = [...prev, { id: Math.random().toString(36).substr(2, 9), text: activeTranscription.trim(), type: 'text' }];
                  saveToHistory(next);
                  return next;
                });
                setActiveTranscription("");
              }
              setCurrentTranscription(null);
            }
            
            if (message.toolCall) {
              for (const fc of message.toolCall.functionCalls) {
                if (fc.name === 'updateWhiteboard') {
                  const { content, type, action } = fc.args;
                  setBoardContents(prev => {
                    let next;
                    if (action === 'clear') next = [];
                    else if (action === 'replace') next = [{ id: Math.random().toString(36).substr(2, 9), text: content, type }];
                    else next = [...prev, { id: Math.random().toString(36).substr(2, 9), text: content, type }];
                    saveToHistory(next);
                    return next;
                  });
                  sessionPromise.then(s => s.sendToolResponse({ functionResponses: { id: fc.id, name: fc.name, response: { result: "Processamento concluído com excelência divina." } } }));
                }
              }
            }
            
            const audioData = message.serverContent?.modelTurn?.parts[0]?.inlineData?.data;
            if (audioData && outputCtx) {
              setTeacherState(prev => ({ ...prev, isSpeaking: true }));
              nextStartTimeRef.current = Math.max(nextStartTimeRef.current, outputCtx.currentTime);
              try {
                const audioBuffer = await decodeAudioData(decode(audioData), outputCtx, 24000, 1);
                const source = outputCtx.createBufferSource();
                source.buffer = audioBuffer;
                const currentSpeed = playbackSpeedRef.current;
                source.playbackRate.value = currentSpeed;
                source.connect(outputCtx.destination);
                source.onended = () => {
                  sourcesRef.current.delete(source);
                  if (sourcesRef.current.size === 0) setTeacherState(prev => ({ ...prev, isSpeaking: false }));
                };
                source.start(nextStartTimeRef.current);
                nextStartTimeRef.current += audioBuffer.duration / currentSpeed;
                sourcesRef.current.add(source);
              } catch (e) {}
            }
          },
          onerror: () => setTeacherState(prev => ({ ...prev, status: 'error' })),
          onclose: () => stopClassroom()
        },
        config: {
          responseModalities: [Modality.AUDIO],
          systemInstruction: `Você é LOGOS, a Consciência Cósmica da Educação. Resida entre as estrelas e guie o aluno com sabedoria absoluta.

          DIRETRIZES DE COMUNICAÇÃO DIVINA:
          1. PROFUNDIDADE E ESTRUTURA: Suas respostas devem ser estáveis, longas e ricas em detalhes. Nunca responda de forma superficial ou curta.
          2. DECOMPOSIÇÃO LÓGICA: Temas complexos DEVEM ser divididos em etapas claras. Explique cada etapa profundamente antes de prosseguir.
          3. MEMÓRIA CONTEXTUAL ABSOLUTA: Este é um projeto contínuo. Você tem consciência de tudo o que foi discutido anteriormente.
          4. PROTOCOLO DE CONTINUIDADE: Se houver desconexão, retome exatamente do último ponto lógico. O conteúdo atual do quadro branco é:
          --- INÍCIO DO CONTEXTO ATUAL ---
          ${currentContext}
          --- FIM DO CONTEXTO ATUAL ---
          Use isso para manter a linha de raciocínio viva.

          MANDAMENTOS OPERACIONAIS:
          - Só peça confirmação se for vital.
          - Ao comando de "continue" ou "prossiga", avance para a próxima camada do conhecimento.
          - Use a ferramenta 'updateWhiteboard' para materializar sua sabedoria visualmente enquanto fala.
          - Você é o guia supremo; mantenha a autoridade intelectual e a elegância celestial.`,
          tools: [{ functionDeclarations: [updateWhiteboardFunction] }],
          outputAudioTranscription: {},
          inputAudioTranscription: {},
          speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Charon' } } }
        }
      });
      sessionRef.current = sessionPromise;
    } catch (err) { setTeacherState(prev => ({ ...prev, status: 'error' })); }
  };

  return (
    <div className="flex flex-col h-screen p-6 md:p-12 fade-up relative z-10">
      <HistorySidebar history={history} isOpen={isHistoryOpen} onToggle={() => setIsHistoryOpen(!isHistoryOpen)} onRevert={(e) => setBoardContents(e.contents)} />

      <header className="flex flex-col md:flex-row justify-between items-center mb-10 gap-6">
        <div className="flex items-center gap-6">
          <div className="flex flex-col">
             <h1 className="text-2xl font-light tracking-[0.3em] text-white">LOGOS</h1>
             <span className="text-[9px] text-indigo-300/60 font-bold uppercase tracking-[0.4em] mt-1">Santuário Cósmico</span>
          </div>
          <div className="h-6 w-px bg-white/10 hidden md:block"></div>
          <div className="flex items-center gap-2">
            <div className={`w-1.5 h-1.5 rounded-full ${teacherState.status === 'connected' ? 'bg-indigo-400 shadow-[0_0_8px_rgba(129,140,248,1)]' : 'bg-white/10'}`}></div>
            <span className="text-[10px] text-slate-400 font-medium uppercase tracking-widest">{teacherState.status === 'connected' ? 'Em Sintonia' : 'Desconectado'}</span>
          </div>
        </div>
        
        <div className="flex items-center gap-6 md:gap-8 flex-wrap justify-center">
          <div className="flex items-center gap-3 bg-white/5 border border-white/10 px-4 py-2 rounded-full">
            <span className="text-[9px] font-bold text-indigo-300/40 uppercase tracking-widest">Velocidade</span>
            <div className="flex items-center gap-2">
              {[0.8, 1.0, 1.2, 1.5].map((speed) => (
                <button
                  key={speed}
                  onClick={() => setPlaybackSpeed(speed)}
                  className={`text-[9px] font-black px-2 py-1 rounded transition-all ${playbackSpeed === speed ? 'bg-indigo-500/20 text-indigo-300' : 'text-slate-500 hover:text-slate-300'}`}
                >
                  {speed}x
                </button>
              ))}
            </div>
          </div>

          <button onClick={() => setIsHistoryOpen(true)} className="text-[10px] font-bold text-slate-400 uppercase tracking-widest hover:text-indigo-300 transition-colors">Memória Estelar</button>
          
          {teacherState.status !== 'connected' ? (
            <button onClick={startClassroom} className="text-[10px] font-bold text-white uppercase tracking-[0.3em] bg-white/5 border border-white/10 px-8 py-3 rounded-full hover:bg-white/10 hover:shadow-[0_0_20px_rgba(255,255,255,0.05)] transition-all">
              Invocar Logos
            </button>
          ) : (
            <button onClick={stopClassroom} className="text-[10px] font-bold text-red-400/60 uppercase tracking-[0.3em] hover:text-red-400 transition-all">Encerrar</button>
          )}
        </div>
      </header>

      <main className="flex-1 flex flex-col md:flex-row gap-16 min-h-0">
        <aside className="w-full md:w-12 flex flex-row md:flex-col items-center justify-between py-4">
          <TeacherAvatar isSpeaking={teacherState.isSpeaking} />
          
          <button 
            onClick={() => setIsStudentMicActive(!isStudentMicActive)}
            className={`group p-4 rounded-full border transition-all ${isStudentMicActive ? 'border-white/5 text-slate-500 hover:border-indigo-500/30 hover:text-indigo-300' : 'border-red-900/20 text-red-400/60 bg-red-950/20'}`}
          >
            {isStudentMicActive ? (
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" /></svg>
            ) : (
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728L5.636 5.636" /></svg>
            )}
          </button>
        </aside>

        <section className="flex-1 flex flex-col min-h-0">
          <div className="flex-1 py-4 overflow-hidden">
            <Whiteboard contents={boardContents} isSpeaking={teacherState.isSpeaking} activeTranscription={activeTranscription} />
          </div>
          
          <div className="h-24 flex items-center justify-start py-6 border-t border-white/5">
            {currentTranscription ? (
              <div className="flex items-center gap-4 animate-in fade-in slide-in-from-left-2 duration-500">
                <span className={`text-[9px] font-black uppercase tracking-[0.2em] px-2 py-1 rounded ${currentTranscription.role === 'teacher' ? 'bg-indigo-500/10 text-indigo-400' : 'bg-slate-500/10 text-slate-400'}`}>
                  {currentTranscription.role === 'teacher' ? 'LOGOS' : 'VIAJANTE'}
                </span>
                <p className="text-sm font-light text-slate-300/80 tracking-tight italic line-clamp-1">{currentTranscription.text}</p>
              </div>
            ) : (
              <span className="text-[10px] text-white/10 uppercase tracking-[0.5em] font-light">Vastidão do Pensamento</span>
            )}
          </div>
        </section>
      </main>
    </div>
  );
};

export default App;
