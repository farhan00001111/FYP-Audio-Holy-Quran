import React, { useState, useEffect } from 'react';
import { Book, Zap, Link as ChainIcon, Bookmark as BookmarkIcon, Clock, ChevronRight } from 'lucide-react';
import { useNavigate, useOutletContext } from 'react-router-dom';

const HomeMain = () => {
  const navigate = useNavigate();
  const [darkMode] = useOutletContext();
  const [currentTime, setCurrentTime] = useState(new Date());
  const [recentHistory, setRecentHistory] = useState([]);

  const API_BASE_URL = "http://127.0.0.1:8000";
  const PROFILE_ID = 1;

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // NEW: Fetch History for Recently Played
  useEffect(() => {
    fetch(`${API_BASE_URL}/last_played/${PROFILE_ID}?limit=5`)
      .then(res => res.json())
      .then(data => {
        if (data.status === "success") {
          setRecentHistory(data.items);
        }
      })
      .catch(err => console.error("History fetch error:", err));
  }, []);

  const timeString = currentTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  return (
    <div className="flex flex-col gap-10 py-4 max-w-6xl mx-auto">
      
      {/* 1. Prayer Hero Section */}
      <div className="bg-[#064e3b] rounded-[2.5rem] p-8 md:p-12 text-white shadow-2xl shadow-green-900/20 relative overflow-hidden flex flex-col justify-between min-h-[220px]">
        <div className="relative z-10">
          <div className="flex items-center gap-2 opacity-80 mb-3">
            <Clock size={18} />
            <span className="text-xs font-bold uppercase tracking-[0.2em]">Current Time</span>
          </div>
          <h1 className="text-5xl md:text-7xl font-black tracking-tighter mb-2">{timeString}</h1>
        </div>
        
        <div className="relative z-10 flex justify-between items-end border-t border-white/10 pt-8 mt-4">
          <div>
            <p className="text-green-300 text-[10px] md:text-xs font-bold uppercase tracking-widest mb-1">Next Prayer</p>
            <p className="text-2xl md:text-4xl font-black">MAGHRIB</p>
          </div>
          <div className="text-right">
            <p className="text-sm md:text-lg font-bold bg-white/10 px-6 py-3 rounded-2xl backdrop-blur-md border border-white/5">06:15 PM</p>
          </div>
        </div>
        <div className="absolute -right-10 -top-10 w-64 h-64 bg-white/5 rounded-full blur-3xl"></div>
        <div className="absolute left-1/2 top-0 w-32 h-32 bg-green-400/10 rounded-full blur-2xl"></div>
      </div>

      {/* 2. Main Sections (Quran, Bayan, Chain) */}
      <section>
        <div className="flex items-center gap-3 mb-8">
          <div className="w-2 h-6 bg-green-600 rounded-full"></div>
          <h3 className={`text-xl font-black uppercase tracking-widest ${darkMode ? 'text-slate-200' : 'text-slate-800'}`}>Explore Sections</h3>
        </div>
        
        <div className="grid grid-cols-3 gap-6 md:gap-12">
          <AppCard icon={Book} title="Quran" color="bg-green-500" darkMode={darkMode} onClick={() => navigate('/quran')} />
          <AppCard icon={Zap} title="Bayan" color="bg-orange-500" darkMode={darkMode} onClick={() => navigate('/bayan')} />
          <AppCard icon={ChainIcon} title="Chain" color="bg-blue-500" darkMode={darkMode} onClick={() => navigate('/manzil')} />
        </div>
      </section>

      {/* 3. Recent Activity - Redirection Fixed */}
      <section className="pb-10">
        <div className="flex items-center gap-3 mb-8">
          <div className="w-2 h-6 bg-orange-500 rounded-full"></div>
          <h3 className={`text-xl font-black uppercase tracking-widest ${darkMode ? 'text-slate-200' : 'text-slate-800'}`}>Recent Activity</h3>
        </div>
        
        <div className="flex flex-col gap-4">
          {/* Quran Bookmarks Redirect */}
          <ActionItem 
            label="Quran Bookmarks" 
            darkMode={darkMode} 
            count="12" 
            iconColor="text-green-600" 
            onClick={() => navigate('/bookmarks')} 
          />
          
          {/* Recent Bayans Redirect */}
          <ActionItem 
            label="Recent Bayans" 
            darkMode={darkMode} 
            count="05" 
            iconColor="text-orange-600" 
            onClick={() => navigate('/bookmarks')} 
          />
          
          {/* Daily Chain Redirect */}
          <ActionItem 
            label="Daily Chain" 
            darkMode={darkMode} 
            count="Updated" 
            iconColor="text-blue-600" 
            onClick={() => navigate('/manzil')} 
          />
        </div>
      </section>

      {/* NEW: Continue Listening (History API) */}
      <section className="pb-10">
        <div className="flex items-center gap-3 mb-8">
          <div className="w-2 h-6 bg-purple-500 rounded-full"></div>
          <h3 className={`text-xl font-black uppercase tracking-widest ${darkMode ? 'text-slate-200' : 'text-slate-800'}`}>Continue Listening</h3>
        </div>
        
        {recentHistory.length > 0 ? (
          <div className="flex gap-4 overflow-x-auto pb-4 snap-x" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
            {recentHistory.map((item, index) => (
              <HistoryCard key={index} item={item} darkMode={darkMode} navigate={navigate} />
            ))}
          </div>
        ) : (
          <div className={`p-6 rounded-[2rem] border border-dashed ${darkMode ? 'border-slate-700 text-slate-500' : 'border-slate-300 text-slate-400'} flex items-center justify-center text-center`}>
            <p className="font-bold uppercase tracking-widest text-sm">No recent history yet. Start listening to see it here!</p>
          </div>
        )}
      </section>
      {/* END NEW: Continue Listening */}

    </div>
  );
};

// Sub-Component: AppCard
const AppCard = ({ icon: Icon, title, color, onClick, darkMode }) => (
  <div onClick={onClick} className="flex flex-col items-center gap-4 cursor-pointer group">
    <div className={`${color} w-full aspect-square max-w-[180px] rounded-[2.5rem] md:rounded-[3.5rem] flex items-center justify-center shadow-xl group-hover:shadow-2xl group-hover:-translate-y-2 transition-all duration-300`}>
      <Icon size={35} className="text-white md:scale-150" />
    </div>
    <span className={`text-[10px] md:text-sm font-black uppercase tracking-widest ${darkMode ? 'text-slate-400' : 'text-slate-600'}`}>{title}</span>
  </div>
);

// Sub-Component: ActionItem (Updated with onClick)
const ActionItem = ({ label, darkMode, count, iconColor, onClick }) => (
  <div 
    onClick={onClick} 
    className={`group w-full ${darkMode ? 'bg-slate-900 border-slate-800 hover:bg-slate-800' : 'bg-slate-50 border-slate-100 hover:bg-white'} p-6 rounded-[2rem] flex items-center justify-between border shadow-sm hover:shadow-lg transition-all cursor-pointer`}
  >
    <div className="flex items-center gap-5">
      <div className={`${darkMode ? 'bg-slate-800' : 'bg-white'} p-4 rounded-2xl shadow-sm ${iconColor} group-hover:scale-110 transition-transform`}>
        <BookmarkIcon size={24} className="fill-current" />
      </div>
      <div>
        <span className={`text-base md:text-xl font-black ${darkMode ? 'text-slate-100' : 'text-slate-800'}`}>{label}</span>
        <p className={`text-[10px] md:text-xs font-bold uppercase tracking-[0.2em] mt-1 ${darkMode ? 'text-slate-500' : 'text-slate-400'}`}>{count} Records Found</p>
      </div>
    </div>
    <div className={`p-3 rounded-full ${darkMode ? 'bg-slate-800' : 'bg-white'} text-slate-300 group-hover:text-green-500 transition-colors shadow-sm`}>
      <ChevronRight size={24} />
    </div>
  </div>
);

// NEW: Sub-Component: HistoryCard for Recently Played
const HistoryCard = ({ item, darkMode, navigate }) => {
  const isSurah = item.content_type === "surah";
  const isBayan = item.content_type === "bayan";
  const isChain = item.content_type === "chain";

  const handleResume = () => {
    if (isSurah) {
      navigate(`/surah/${item.content_id}`, { state: { autoPlay: true } });
    } else if (isBayan) {
      navigate(`/bayan-player/${item.content_id}`, { state: { autoPlay: true } });
    } else if (isChain) {
      navigate(`/surah/chain/${item.content_id}`, { state: { autoPlay: true } });
    }
  };

  const formatTime = (seconds) => {
    if (!seconds) return "0:00";
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  let progressText = "";
  if (isSurah || isChain) {
     progressText = `Ayat ${item.current_position}`;
  } else if (isBayan) {
     progressText = formatTime(item.current_position);
  }

  return (
    <div 
      onClick={handleResume}
      className={`min-w-[200px] sm:min-w-[240px] snap-center shrink-0 cursor-pointer group ${darkMode ? 'bg-slate-900 border-slate-800 hover:bg-slate-800' : 'bg-white border-slate-100 hover:bg-slate-50'} p-6 rounded-[2.5rem] border shadow-sm hover:shadow-lg transition-all flex flex-col justify-between`}
    >
      <div className="flex justify-between items-start mb-5">
        <div className={`p-4 rounded-[1.5rem] ${isSurah ? 'bg-green-100 text-green-600' : isBayan ? 'bg-orange-100 text-orange-600' : 'bg-blue-100 text-blue-600'} group-hover:scale-110 transition-transform`}>
          {isSurah ? <Book size={24} /> : isBayan ? <Zap size={24} /> : <ChainIcon size={24} />}
        </div>
        <span className={`text-[9px] sm:text-[10px] font-black uppercase tracking-[0.2em] px-3 py-1.5 rounded-full ${darkMode ? 'bg-slate-800 text-slate-400' : 'bg-slate-100 text-slate-500'}`}>
          {item.content_type}
        </span>
      </div>
      <div>
        <h4 className={`font-black text-xl truncate tracking-tight ${darkMode ? 'text-white' : 'text-slate-800'}`}>{item.name}</h4>
        {item.subtitle && <p className={`text-[10px] sm:text-xs font-bold mt-1 truncate uppercase tracking-widest ${darkMode ? 'text-slate-500' : 'text-slate-400'}`}>{item.subtitle}</p>}
      </div>
      <div className="mt-5 pt-4 border-t border-slate-200/20 flex justify-between items-center">
        <span className={`text-[9px] sm:text-[10px] font-bold tracking-[0.2em] ${darkMode ? 'text-slate-500' : 'text-slate-400'}`}>
          RESUME
        </span>
        <span className={`text-sm sm:text-base font-black ${darkMode ? 'text-purple-400' : 'text-purple-600'}`}>
          {progressText}
        </span>
      </div>
    </div>
  );
};

export default HomeMain;