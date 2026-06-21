import React, { useState } from 'react';
import { 
  Mic, 
  Eye, 
  Zap, 
  LogOut, 
  Save, 
  Settings as SettingsIcon,
  User,
  Bell,
  ShieldCheck
} from 'lucide-react';

const SettingsMain= () => {
  const [translation, setTranslation] = useState('English (Saheeh Int.)');
  const [translationVoice, setTranslationVoice] = useState('No Voice');
  const [displayMode, setDisplayMode] = useState('Both');
  const [voiceCommands, setVoiceCommands] = useState(false);
  const [continuousAudio, setContinuousAudio] = useState(true);

  return (
    <div className="min-h-screen bg-[#f8fafc] flex">
      {/* 1. Left Sidebar (Web specific) */}
      <div className="w-64 bg-white border-r border-slate-200 hidden md:flex flex-col p-6">
        <div className="flex items-center gap-3 mb-10 px-2">
          <div className="bg-green-600 p-2 rounded-lg">
            <SettingsIcon className="text-white" size={20} />
          </div>
          <h1 className="text-xl font-bold text-slate-800">Settings</h1>
        </div>
        
        <nav className="space-y-2">
          <button className="w-full flex items-center gap-3 px-4 py-3 bg-green-50 text-green-700 rounded-xl font-medium">
            <User size={20} /> Preferences
          </button>
          <button className="w-full flex items-center gap-3 px-4 py-3 text-slate-500 hover:bg-slate-50 rounded-xl transition-all">
            <Bell size={20} /> Notifications
          </button>
          <button className="w-full flex items-center gap-3 px-4 py-3 text-slate-500 hover:bg-slate-50 rounded-xl transition-all">
            <ShieldCheck size={20} /> Privacy
          </button>
        </nav>

        <div className="mt-auto">
          <button className="w-full flex items-center gap-3 px-4 py-3 text-red-500 hover:bg-red-50 rounded-xl transition-all font-medium">
            <LogOut size={20} /> Log Out
          </button>
        </div>
      </div>

      {/* 2. Main Content Area */}
      <div className="flex-1 overflow-y-auto p-4 md:p-10">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-3xl font-bold text-slate-800 mb-8">Account Preferences</h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* Translation & Voice Section */}
            <div className="space-y-6">
              <section className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
                <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                  <span className="w-1 h-6 bg-green-500 rounded-full"></span> Translation
                </h3>
                <div className="space-y-4">
                  <div>
                    <label className="text-sm text-slate-500 mb-1 block">Selected Language</label>
                    <select 
                      value={translation}
                      onChange={(e) => setTranslation(e.target.value)}
                      className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-green-500 outline-none"
                    >
                      <option>English (Saheeh Int.)</option>
                      <option>Urdu (Fateh Muhammad Jalandhari)</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-sm text-slate-500 mb-1 block flex items-center gap-1">
                      <Mic size={14}/> Translation Voice
                    </label>
                    <select 
                      value={translationVoice}
                      onChange={(e) => setTranslationVoice(e.target.value)}
                      className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-green-500 outline-none"
                    >
                      <option>No Voice</option>
                      <option>Male Voice</option>
                      <option>Female Voice</option>
                    </select>
                  </div>
                </div>
              </section>

              {/* Display Mode Section */}
              <section className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
                <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                  <span className="w-1 h-6 bg-blue-500 rounded-full"></span> Display Mode
                </h3>
                <div className="grid grid-cols-3 gap-3">
                  {['Arabic', 'Translation', 'Both'].map((mode) => (
                    <button 
                      key={mode}
                      onClick={() => setDisplayMode(mode)}
                      className={`p-3 rounded-xl border text-sm font-medium transition-all ${
                        displayMode === mode 
                        ? 'bg-blue-50 border-blue-200 text-blue-700 ring-2 ring-blue-100' 
                        : 'bg-slate-50 border-slate-100 text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      {mode === 'Both' ? 'Both' : mode}
                    </button>
                  ))}
                </div>
              </section>
            </div>

            {/* Interaction Modes Section */}
            <div className="space-y-6">
              <section className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 h-full">
                <h3 className="text-lg font-semibold mb-6 flex items-center gap-2">
                  <span className="w-1 h-6 bg-purple-500 rounded-full"></span> Interaction
                </h3>
                
                <div className="space-y-6">
                  {/* Voice Toggle */}
                  <div className="flex items-start justify-between gap-4 p-4 rounded-xl bg-slate-50 border border-slate-100">
                    <div>
                      <p className="font-bold text-slate-700 flex items-center gap-2">
                        <Mic size={16} className="text-purple-600" /> Enable Voice Commands
                      </p>
                      <p className="text-xs text-slate-500 mt-1 italic">"Play Surah Yaseen", "Open Quran"</p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input type="checkbox" checked={voiceCommands} onChange={() => setVoiceCommands(!voiceCommands)} className="sr-only peer" />
                      <div className="w-11 h-6 bg-slate-200 rounded-full peer peer-checked:after:translate-x-full peer-checked:bg-green-600 after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all"></div>
                    </label>
                  </div>

                  {/* Playback Toggle */}
                  <div className="flex items-start justify-between gap-4 p-4 rounded-xl bg-slate-50 border border-slate-100">
                    <div>
                      <p className="font-bold text-slate-700 flex items-center gap-2">
                        <Zap size={16} className="text-yellow-600" /> Continuous Playback
                      </p>
                      <p className="text-xs text-slate-500 mt-1 italic">Automatically play next Ayat</p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input type="checkbox" checked={continuousAudio} onChange={() => setContinuousAudio(!continuousAudio)} className="sr-only peer" />
                      <div className="w-11 h-6 bg-slate-200 rounded-full peer peer-checked:after:translate-x-full peer-checked:bg-green-600 after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all"></div>
                    </label>
                  </div>
                </div>

                <div className="mt-10 pt-6 border-t border-slate-100">
                  <button className="w-full bg-green-600 hover:bg-green-700 text-white font-bold py-4 rounded-xl shadow-lg shadow-green-200 transition-all flex items-center justify-center gap-2">
                    <Save size={20} /> Save Changes
                  </button>
                </div>
              </section>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
};

export default SettingsMain;