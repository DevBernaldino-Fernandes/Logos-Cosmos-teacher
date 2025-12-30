
import React from 'react';
import { HistoryEntry } from '../types';

interface HistorySidebarProps {
  history: HistoryEntry[];
  onRevert: (entry: HistoryEntry) => void;
  isOpen: boolean;
  onToggle: () => void;
}

const HistorySidebar: React.FC<HistorySidebarProps> = ({ history, onRevert, isOpen, onToggle }) => {
  return (
    <div className={`fixed right-0 top-0 h-full transition-all duration-500 z-50 glass-card border-l border-white/5 ${isOpen ? 'w-full md:w-[360px]' : 'w-0'}`}>
      <div className={`h-full flex flex-col p-10 ${isOpen ? 'opacity-100' : 'opacity-0'} transition-opacity duration-300 delay-100`}>
        <div className="flex justify-between items-center mb-16">
          <h2 className="text-[10px] font-bold uppercase tracking-[0.5em] text-white">Arquivos de Logos</h2>
          <button onClick={onToggle} className="text-white/20 hover:text-white transition-colors">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto space-y-10 custom-scrollbar pr-4">
          {history.length === 0 ? (
            <p className="text-[10px] uppercase tracking-[0.4em] text-white/5 mt-20 text-center">Nenhum registro encontrado</p>
          ) : (
            history.map((entry) => (
              <div 
                key={entry.id} 
                className="cursor-pointer group"
                onClick={() => {
                  onRevert(entry);
                  onToggle();
                }}
              >
                <span className="text-[9px] font-bold text-indigo-400/40 uppercase tracking-widest block mb-3">
                  {entry.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
                <p className="text-sm text-slate-400 group-hover:text-white transition-all line-clamp-2 font-light tracking-tight">
                  {entry.summary || 'Lição Estelar'}
                </p>
                <div className="h-px w-0 group-hover:w-full bg-white/5 transition-all mt-4"></div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default HistorySidebar;
