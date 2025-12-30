
import React from 'react';

interface TeacherAvatarProps {
  isSpeaking: boolean;
}

const TeacherAvatar: React.FC<TeacherAvatarProps> = ({ isSpeaking }) => {
  return (
    <div className="relative w-12 h-12 flex items-center justify-center">
      {/* Halo Pulse - Now more ethereal and soft */}
      <div className={`absolute inset-0 rounded-full border border-indigo-500/10 transition-all duration-1000 ${isSpeaking ? 'scale-[2.2] opacity-0 blur-sm' : 'scale-110 opacity-20'}`} />
      
      {/* Living Core - Pulsing with a soft glow */}
      <div className={`w-3 h-3 rounded-full transition-all duration-1000 cubic-bezier(0.4, 0, 0.2, 1) ${isSpeaking ? 'bg-white scale-125 shadow-[0_0_25px_rgba(255,255,255,0.9),0_0_40px_rgba(129,140,248,0.3)]' : 'bg-white/10'}`} />
      
      {isSpeaking && (
        <div className="absolute -bottom-10 flex items-end gap-[5px] h-6 overflow-visible">
          {/* We use 5 bars with varying animation offsets and durations for a more organic "voice" look */}
          <div className="w-0.5 bg-white/40 rounded-full animate-[divine-voice_0.9s_infinite_ease-in-out]" style={{ height: '30%' }}></div>
          <div className="w-0.5 bg-white/70 rounded-full animate-[divine-voice_1.2s_infinite_ease-in-out_0.1s]" style={{ height: '60%' }}></div>
          <div className="w-0.5 bg-white/90 rounded-full animate-[divine-voice_0.8s_infinite_ease-in-out_0.2s]" style={{ height: '80%' }}></div>
          <div className="w-0.5 bg-white/60 rounded-full animate-[divine-voice_1.1s_infinite_ease-in-out_0.15s]" style={{ height: '50%' }}></div>
          <div className="w-0.5 bg-white/30 rounded-full animate-[divine-voice_1.3s_infinite_ease-in-out_0.3s]" style={{ height: '25%' }}></div>
        </div>
      )}

      <style>{`
        @keyframes divine-voice {
          0%, 100% { 
            transform: scaleY(1); 
            opacity: 0.3; 
            filter: blur(0px);
          }
          50% { 
            transform: scaleY(1.8); 
            opacity: 1; 
            filter: blur(0.5px);
          }
        }
      `}</style>
    </div>
  );
};

export default TeacherAvatar;
