
import React, { useEffect, useRef, useMemo } from 'react';
import { BoardContent } from '../types';

interface WhiteboardProps {
  contents: BoardContent[];
  isSpeaking: boolean;
  activeTranscription?: string;
}

const Whiteboard: React.FC<WhiteboardProps> = ({ contents, isSpeaking, activeTranscription }) => {
  const textContainerRef = useRef<HTMLDivElement>(null);
  const codeContainerRef = useRef<HTMLDivElement>(null);

  // Derivação memorizada dos itens para evitar recálculos desnecessários
  const textItems = useMemo(() => contents.filter((item) => item.type !== 'code'), [contents]);
  const codeItems = useMemo(() => contents.filter((item) => item.type === 'code'), [contents]);

  // Efeito de scroll automático para o painel de conteúdo textual (Essência)
  useEffect(() => {
    const textContainer = textContainerRef.current;
    if (textContainer) {
      textContainer.scrollTop = textContainer.scrollHeight;
    }
  }, [textItems, activeTranscription, isSpeaking]);

  // Efeito de scroll automático para o painel de lógica/código (Expressão)
  useEffect(() => {
    const codeContainer = codeContainerRef.current;
    if (codeContainer) {
      codeContainer.scrollTop = codeContainer.scrollHeight;
    }
  }, [codeItems]);

  // Definições de estilos locais para garantir que as animações personalizadas funcionem independentemente do config global do Tailwind
  const styles = `
    .bg-radial-divine {
      background: radial-gradient(circle, rgba(129, 140, 248, 0.15) 0%, transparent 70%);
    }

    @keyframes divine-glow-pulse {
      0%, 100% { opacity: 0.05; transform: translate(-50%, -50%) scale(1); }
      50% { opacity: 0.15; transform: translate(-50%, -50%) scale(1.05); }
    }

    @keyframes fade-in {
      from { opacity: 0; }
      to { opacity: 1; }
    }

    @keyframes slide-in-bottom {
      from { transform: translateY(0.5rem); opacity: 0; }
      to { transform: translateY(0); opacity: 1; }
    }

    @keyframes slide-in-left {
      from { transform: translateX(-0.5rem); opacity: 0; }
      to { transform: translateX(0); opacity: 1; }
    }

    @keyframes zoom-in-suttle {
      from { transform: scale(0.98); opacity: 0; }
      to { transform: scale(1); opacity: 1; }
    }

    @keyframes blink-cursor { 
      0%, 100% { opacity: 1; filter: brightness(1.2); }
      50% { opacity: 0; filter: brightness(0.8); }
    }

    @keyframes cursor-vibration {
      from { transform: translateY(-0.5px) scaleY(1.1); }
      to { transform: translateY(0.5px) scaleY(0.9); }
    }

    .animate-divine-pulse { animation: divine-glow-pulse 3s infinite ease-in-out; }
    .animate-fade-in { animation: fade-in 0.7s forwards; }
    .animate-slide-bottom { animation: slide-in-bottom 0.7s forwards; }
    .animate-slide-left { animation: slide-in-left 0.5s forwards; }
    .animate-zoom { animation: zoom-in-suttle 0.7s forwards; }

    .transcription-live {
      color: var(--accent);
      text-shadow: 0 0 10px rgba(129, 140, 248, 0.4);
      transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
    }

    .professor-cursor {
      display: inline-block;
      width: 2px;
      height: 1.1em;
      margin-left: 6px;
      vertical-align: middle;
      background-color: var(--divine-gold);
      box-shadow: 0 0 10px var(--divine-gold), 0 0 20px rgba(253, 230, 138, 0.5);
      animation: blink-cursor 0.8s step-end infinite;
    }

    .professor-cursor.active-writing {
      animation: blink-cursor 0.3s step-end infinite, cursor-vibration 0.1s infinite alternate;
      box-shadow: 0 0 15px var(--divine-gold), 0 0 30px rgba(253, 230, 138, 0.8);
    }
  `;

  return (
    <div className="relative flex h-full gap-12">
      {/* Camada de Ambientação: Brilho de Fundo Dinâmico */}
      <div className={`pointer-events-none absolute inset-0 transition-opacity duration-1000 ${isSpeaking ? 'opacity-100' : 'opacity-0'}`}>
        <div className="animate-divine-pulse bg-radial-divine absolute left-1/2 top-1/2 h-full w-full -translate-x-1/2 -translate-y-1/2 opacity-20"></div>
      </div>

      {/* PAINEL DE TEORIA (ESSÊNCIA) */}
      <div 
        ref={textContainerRef}
        className={`custom-scrollbar flex-[1.3] overflow-y-auto pr-6 transition-all duration-700 ${isSpeaking ? 'translate-x-1' : ''}`}
      >
        <div className="whiteboard-text-container flex flex-col gap-2 pb-32">
          {textItems.length === 0 && !activeTranscription ? (
            <div className="flex h-full items-center justify-start">
               <span className="font-light uppercase tracking-[0.6em] text-white/10 text-[10px]">Espaço em Branco</span>
            </div>
          ) : (
            textItems.map((item) => (
              <div key={item.id} className="animate-slide-bottom">
                {item.type === 'header' && (
                  <div className="mb-6 mt-10 first:mt-0">
                    <h2 className="text-2xl font-light uppercase tracking-widest text-white">{item.text}</h2>
                    <div className="mt-3 h-px w-12 bg-indigo-500/40"></div>
                  </div>
                )}
                {item.type === 'text' && (
                  <p className="font-light leading-relaxed tracking-tight text-slate-200 text-base md:text-[17px]">{item.text}</p>
                )}
                {item.type === 'example' && (
                  <div className="my-8 rounded-r-lg border-l border-indigo-400/30 bg-indigo-500/5 py-4 pl-8">
                    <p className="italic font-medium leading-relaxed text-indigo-200/60 text-base">{item.text}</p>
                  </div>
                )}
              </div>
            ))
          )}

          {/* Transcrição em tempo real com cursor ativo */}
          {activeTranscription && (
            <div className="animate-fade-in duration-300">
              <p className="font-medium leading-relaxed text-base md:text-[17px]">
                <span className="transcription-live relative">
                  {activeTranscription}
                  <span className="animate-pulse absolute -inset-2 -z-10 bg-indigo-500/5 blur-2xl"></span>
                </span>
                <span className="professor-cursor active-writing"></span>
              </p>
            </div>
          )}

          {/* Indicador de Status do Professor */}
          {isSpeaking && !activeTranscription && (
            <div className="animate-slide-left mt-4 flex items-center gap-3">
              <span className="professor-cursor"></span>
              <span className="italic font-bold uppercase tracking-[0.3em] text-indigo-300/40 text-[10px]">Processando Essência...</span>
            </div>
          )}
        </div>
      </div>

      <div className="divider h-full opacity-5"></div>

      {/* PAINEL DE LÓGICA (EXPRESSÃO) */}
      <div 
        ref={codeContainerRef}
        className={`custom-scrollbar flex-1 overflow-y-auto transition-all duration-700 ${isSpeaking ? '-translate-x-1' : ''}`}
      >
        <div className="flex flex-col gap-10 pb-32">
          {codeItems.length === 0 ? (
             <div className="flex h-full items-center justify-start">
               <span className="font-light uppercase tracking-[0.6em] text-white/10 text-[10px]">Matriz</span>
             </div>
          ) : (
            codeItems.map((item) => (
              <div key={item.id} className="animate-zoom">
                <div className="group relative overflow-hidden rounded-2xl border border-white/[0.05] bg-white/[0.02] p-8 shadow-xl backdrop-blur-sm">
                  {/* Sinalizador de Atividade no Bloco de Código */}
                  {isSpeaking && (
                    <div className="absolute right-0 top-0 p-2">
                       <div className="animate-ping h-1 w-1 rounded-full bg-indigo-400"></div>
                    </div>
                  )}
                  
                  <div className="mb-4 flex items-center gap-2 opacity-20">
                     <div className="h-1.5 w-1.5 rounded-full bg-indigo-400"></div>
                     <span className="font-bold uppercase tracking-widest text-indigo-100 text-[8px]">Lógica Estelar</span>
                  </div>
                  <pre className="font-mono overflow-x-auto text-slate-300 selection:bg-indigo-500/30 text-[13px] md:text-sm">
                    <code className="whitespace-pre">{item.text}</code>
                  </pre>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      <style>{styles}</style>
    </div>
  );
};

export default Whiteboard;
