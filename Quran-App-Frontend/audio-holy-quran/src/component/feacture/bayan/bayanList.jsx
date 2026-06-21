import React, { useState, useEffect } from 'react';
import { Heart, PlayCircle, Loader2 } from 'lucide-react';
import { useNavigate, useOutletContext } from 'react-router-dom';

const BayanList = () => {
  const navigate = useNavigate();
  const [bayans, setBayans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [bookmarkedIds, setBookmarkedIds] = useState([]);
  const [darkMode] = useOutletContext(); 

  const API_BASE_URL = 'http://127.0.0.1:8000';
  const user = JSON.parse(localStorage.getItem('user'));
  const userId = user?.id || 1;

  const fetchBookmarks = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/getBayanBookmarks/${userId}`, {
        method: 'POST', 
        headers: { 'Content-Type': 'application/json' }
      });
      const bData = await response.json();
      const savedIds = bData.bookmarks ? bData.bookmarks.map(b => Number(b.bayanID || b.BayanID)) : [];
      setBookmarkedIds(savedIds);
    } catch (err) { 
      console.error("Error fetching bookmarks:", err); 
    }
  };

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      try {
        // 1. Fetch All Bayans
        const res = await fetch(`${API_BASE_URL}/AllBayan`); 
        const data = await res.json();
        if (data.Bayans) setBayans(data.Bayans);

        // 2. Fetch Existing Bookmarks to highlight Hearts
        await fetchBookmarks();
      } catch (err) { 
        console.error("Data loading error:", err); 
      } finally { 
        setLoading(false); 
      }
    };
    loadData();
  }, [userId]);

  // --- Voice Bookmark Listener ---
  useEffect(() => {
    const handleUpdate = () => {
      fetchBookmarks();
    };
    window.addEventListener('bookmarks-updated', handleUpdate);
    return () => window.removeEventListener('bookmarks-updated', handleUpdate);
  }, [userId]);

  // --- Updated Bookmark Function ---
  const handleBayanBookmark = async (e, bayanId) => {
    if (e) { e.preventDefault(); e.stopPropagation(); }

    const bId = Number(bayanId);
    
    // Agar pehle se bookmark hai toh mazeed save na karein
    if (bookmarkedIds.includes(bId)) {
        alert("Pehle se bookmark hai!");
        return;
    }

    // UI update (Heart laal kar dein)
    setBookmarkedIds(prev => [...prev, bId]);

    try {
      const response = await fetch(`${API_BASE_URL}/AddbayanBookmark`, {
        method: 'POST', 
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
            profileid: userId, 
            bayanid: bId 
        })
      });

      if (!response.ok) {
          throw new Error("Failed to save");
      }

      const result = await response.json();
      console.log("Save Success:", result.message);

    } catch (error) { 
      console.error("Bookmark Error:", error);
      // Agar error aaye toh Heart ka color wapis purana kar dein
      setBookmarkedIds(prev => prev.filter(id => id !== bId)); 
      alert("Nahi bach saka! Connection check karein.");
    }
  };

  if (loading) return (
    <div className="flex flex-col items-center justify-center min-h-[50vh]">
      <Loader2 className="animate-spin text-green-600 mb-4" size={35} />
      <p className="text-sm font-bold text-slate-400 uppercase tracking-widest">Loading Bayans...</p>
    </div>
  );

  return (
    <div className="w-full pb-32 px-2">
      {/* Header Section */}
      <div className="flex justify-between items-end mb-8 pt-4">
        <div>
          <h2 className={`text-2xl md:text-3xl font-black ${darkMode ? 'text-white' : 'text-slate-900'}`}>
            Recent Bayans
          </h2>
          <p className="text-[10px] md:text-xs font-bold text-green-600 uppercase tracking-[0.2em] mt-1">
            Lectures for your Soul
          </p>
        </div>
        <button className="text-[10px] font-black text-green-600 uppercase tracking-wider bg-green-500/5 px-4 py-2 rounded-full hover:bg-green-600 hover:text-white transition-all">
          View All
        </button>
      </div>

      {/* Bayan List */}
      <div className="flex flex-col gap-3">
        {bayans.map((bayan, index) => {
          const isBookmarked = bookmarkedIds.includes(Number(bayan.BayanID));
          return (
            <div 
              key={bayan.BayanID} 
              onClick={() => navigate(`/bayan-player/${bayan.BayanID}`)}
              className={`flex items-center justify-between p-3 md:p-4 rounded-[2rem] border transition-all cursor-pointer group w-full
                ${darkMode 
                  ? 'bg-slate-900 border-slate-800 hover:bg-slate-800/80 hover:border-green-900/50' 
                  : 'bg-white border-slate-100 shadow-sm hover:shadow-md hover:border-green-100'}`}
            >
              <div className="flex items-center gap-4">
                <div className={`w-10 h-10 md:w-12 md:h-12 rounded-full flex items-center justify-center font-black text-sm md:text-base transition-all
                  ${darkMode 
                    ? 'bg-green-500/10 text-green-500 group-hover:bg-green-500 group-hover:text-white' 
                    : 'bg-green-50 text-green-600 group-hover:bg-green-600 group-hover:text-white'}`}>
                  {index + 1}
                </div>
                
                <div className="flex flex-col">
                  <h3 className={`text-sm md:text-base font-bold leading-tight ${darkMode ? 'text-slate-200' : 'text-slate-800'} group-hover:text-green-600 transition-colors`}>
                    {bayan.Title}
                  </h3>
                   <p className={`text-[10px] md:text-xs font-medium mt-1 uppercase tracking-widest ${darkMode ? 'text-slate-500' : 'text-slate-400'}`}>
                    {bayan.ScholarName}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1 md:gap-4">
                <button 
                  onClick={(e) => handleBayanBookmark(e, bayan.BayanID)} 
                  className={`p-2 rounded-xl transition-all ${darkMode ? 'hover:bg-slate-800' : 'hover:bg-red-50'}`}
                >
                  <Heart 
                    size={20} 
                    className={isBookmarked ? 'text-red-500 fill-red-500' : 'text-slate-300'} 
                  />
                </button>
                <div className={`${darkMode ? 'text-slate-700' : 'text-slate-100'} group-hover:text-green-600 group-hover:scale-110 transition-all`}>
                  <PlayCircle size={32} />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default BayanList;