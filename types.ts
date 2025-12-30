
export interface BoardContent {
  id: string;
  text: string;
  type: 'text' | 'header' | 'example' | 'code';
}

export type BoardAction = 'append' | 'clear' | 'replace';

export interface HistoryEntry {
  id: string;
  timestamp: Date;
  contents: BoardContent[];
  summary: string;
}

export interface TeacherState {
  isSpeaking: boolean;
  isListening: boolean;
  status: 'idle' | 'connecting' | 'connected' | 'error';
}
