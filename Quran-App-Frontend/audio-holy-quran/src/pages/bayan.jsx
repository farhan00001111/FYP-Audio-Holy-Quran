import React from 'react';
import { Mic2, Play } from 'lucide-react';

const Bayan = () => {
  const bayans = [
    { title: "Importance of Salah", speaker: "Maulana Tariq Jameel", duration: "45:00" },
    { title: "Life of Prophet (PBUH)", speaker: "Dr. Israr Ahmed", duration: "1:20:00" },
  ];

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-slate-800">Islamic Bayanat</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {bayans.map((b, i) => (
          <div key={i} className="bg-white rounded-3xl overflow-hidden shadow-sm border border-slate-100 flex h-32 group">
            <div className="w-1/3 bg-orange-100 flex items-center justify-center text-orange-600">
              <Mic2 size={40} />
            </div>
            <div className="p-4 flex-1 flex flex-col justify-center relative">
              <h3 className="font-bold text-slate-800">{b.title}</h3>
              <p className="text-sm text-slate-500">{b.speaker}</p>
              <span className="text-xs text-slate-400 mt-2">{b.duration}</span>
              <button className="absolute right-4 bg-orange-500 text-white p-2 rounded-full opacity-0 group-hover:opacity-100 transition-all">
                <Play size={16} fill="currentColor" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default Bayan;