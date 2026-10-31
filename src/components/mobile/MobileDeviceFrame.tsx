import React from 'react';
import { Wifi, Signal, BatteryMedium } from 'lucide-react';

interface MobileDeviceFrameProps {
  children: React.ReactNode;
  isFramed: boolean;
}

export const MobileDeviceFrame: React.FC<MobileDeviceFrameProps> = ({ children, isFramed }) => {
  if (!isFramed) {
    return <div className="w-full min-h-screen bg-slate-100">{children}</div>;
  }

  return (
    <div className="flex justify-center items-center py-6 px-2 min-h-screen bg-slate-900/90">
      {/* Smartphone Chassis */}
      <div className="relative w-full max-w-[412px] h-[860px] bg-black rounded-[48px] p-3 shadow-2xl border-4 border-slate-700/80 ring-1 ring-slate-800 flex flex-col overflow-hidden mobile-device-shadow">
        
        {/* Top Camera Punch Hole & Sensor Bar */}
        <div className="absolute top-4 left-1/2 -translate-x-1/2 w-28 h-4 bg-black rounded-full z-40 flex items-center justify-center">
          <div className="w-2.5 h-2.5 bg-slate-900 rounded-full border border-slate-800 mr-2" />
          <div className="w-1.5 h-1.5 bg-blue-900/50 rounded-full" />
        </div>

        {/* Android OS Status Bar */}
        <div className="h-7 bg-[#2874F0] text-white px-6 pt-1 flex items-center justify-between text-[11px] font-semibold shrink-0 z-30 select-none">
          <span>9:41</span>
          <div className="flex items-center gap-1.5 text-white/90">
            <Signal className="w-3 h-3" />
            <span className="text-[10px]">5G</span>
            <Wifi className="w-3 h-3" />
            <BatteryMedium className="w-3.5 h-3.5" />
          </div>
        </div>

        {/* Inner App Content Screen */}
        <div className="flex-1 bg-white overflow-y-auto no-scrollbar relative flex flex-col">
          {children}
        </div>

        {/* Android Gesture Bar */}
        <div className="h-4 bg-white flex items-center justify-center shrink-0">
          <div className="w-28 h-1 bg-slate-300 rounded-full" />
        </div>
      </div>
    </div>
  );
};
