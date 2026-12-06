import React from 'react';

interface NiltyLoaderProps {
  label?: string;
  sublabel?: string;
  overlay?: boolean;
}

export const NiltyLoader: React.FC<NiltyLoaderProps> = ({
  label = 'Initializing NiltyDesk',
  sublabel = 'Securing multi-tenant workspace...',
  overlay = false,
}) => {
  return (
    <div
      className={`${
        overlay
          ? 'fixed inset-0 z-50 bg-[#F7F6FF]/90 backdrop-blur-xl'
          : 'min-h-screen bg-gradient-to-br from-[#F6F5FF] via-[#FFFFFF] to-[#E3DFFF]/50'
      } flex flex-col items-center justify-center p-6 select-none`}
    >
      <div className="relative flex items-center justify-center w-36 h-36 mb-6">
        {/* Ambient Breathing Halo */}
        <div className="absolute inset-2 rounded-full bg-gradient-to-tr from-[#00A6FF]/25 via-[#E3DFFF]/60 to-[#89043D]/20 blur-xl animate-nilty-halo" />

        {/* Rotating Orbital Ring */}
        <div
          className="absolute inset-0 rounded-full p-[3px] animate-nilty-orbit"
          style={{
            background:
              'conic-gradient(from 0deg, transparent 0deg, transparent 200deg, #0095FF 290deg, #1C3041 340deg, #89043D 360deg)',
            WebkitMask:
              'radial-gradient(farthest-side, transparent calc(100% - 3px), #000 calc(100% - 2px))',
            mask: 'radial-gradient(farthest-side, transparent calc(100% - 3px), #000 calc(100% - 2px))',
          }}
        />

        {/* Crisp Inner Container with Floating Nilty Mark */}
        <div className="relative w-24 h-24 rounded-full bg-white shadow-[0_12px_36px_rgba(28,48,65,0.12)] border border-[#3D3A4B]/10 flex items-center justify-center">
          <img
            src="/nilty-mark.png"
            alt="Nilty Logo"
            className="w-14 h-14 object-contain animate-nilty-float drop-shadow-sm"
          />
        </div>
      </div>

      <div className="text-center space-y-1.5">
        <div className="font-display font-bold text-sm tracking-wide text-[#1C3041]">
          {label}
        </div>
        <div className="text-xs text-[#3D3A4B]/70 font-medium">{sublabel}</div>
      </div>

      {/* Subtle Progress Bar */}
      <div className="mt-5 w-44 h-1 rounded-full bg-[#E3DFFF] overflow-hidden">
        <div className="h-full w-1/2 rounded-full bg-gradient-to-r from-[#1C3041] via-[#0095FF] to-[#89043D] animate-[pulse_1.4s_ease-in-out_infinite]" />
      </div>
    </div>
  );
};
