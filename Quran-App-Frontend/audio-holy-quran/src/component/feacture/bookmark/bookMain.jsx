import React, { useState, useEffect } from 'react';
import { useNavigate, useOutletContext, useLocation } from 'react-router-dom';
import { Bookmark, BookOpen, PlayCircle, Loader2, ChevronRight, ArrowLeft, Trash2, Mic2 } from 'lucide-react';

const BookmarksMain = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [view, setView] = useState(location.state?.view || 'categories');
  const [quranBookmarks, setQuranBookmarks] = useState([]);
  const [bayanBookmarks, setBayanBookmarks] = useState([]);
  const [surahList, setSurahList] = useState([]);
  const [loading, setLoading] = useState(false);
  const [darkMode] = useOutletContext();

  const API_BASE_URL = "http://127.0.0.1:8000";
  const user = JSON.parse(localStorage.getItem('user'));
  const userId = user?.id || 1;

  useEffect(() => {
    // Master Surah list fetch karein names mapping ke liye
    fetch(`${API_BASE_URL}/Surah`)
      .then(res => res.json())
      .then(data => { if (data.list) setSurahList(data.list); })
      .catch(err => console.error("Surah load error:", err));
  }, []);

  useEffect(() => {
    if (view === 'quran') fetchQuran();
    if (view === 'bayan') fetchBayan();
  }, [view, surahList]); // surahList dependency takay mapping ho sakay

  useEffect(() => {
    const handleVoiceTab = (e) => {
      if (e.detail) setView(e.detail);
    };
    window.addEventListener('voice-bookmark-tab', handleVoiceTab);
    return () => window.removeEventListener('voice-bookmark-tab', handleVoiceTab);
  }, []);

  // --- Bookmarks Updated Event Listener ---
  useEffect(() => {
    const handleUpdate = () => {
      if (view === 'quran') fetchQuran();
      if (view === 'bayan') fetchBayan();
    };
    window.addEventListener('bookmarks-updated', handleUpdate);
    return () => window.removeEventListener('bookmarks-updated', handleUpdate);
  }, [view, surahList]);

  const fetchQuran = async () => {
    setLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/getSurahbookmarks/${userId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({})
      });
      const result = await response.json();
      const rawBookmarks = result.bookmarks || result.data || [];

      // Merging names from surahList
      const merged = rawBookmarks.map(b => {
        const sId = b.surahid || b.surahID || b.SurahID || b.surah_id || b.surahNumber || b.SurahNumber;
        const surahInfo = surahList.find(s => Number(s.surahNumber) === Number(sId));
        return {
          ...b,
          NameEnglish: b.NameEnglish || b.nameenglish || surahInfo?.NameEnglish || `Surah ${sId}`,
          NameArabic: b.NameArabic || b.namearabic || surahInfo?.NameArabic || ""
        };
      });

      setQuranBookmarks(merged);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  const fetchBayan = async () => {
    setLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/getBayanBookmarks/${userId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });
      const result = await response.json();
      setBayanBookmarks(result.bookmarks || []);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  // --- FULL DELETE LOGIC FOR SURAH ---
  const handleDeleteSurah = async (id, name) => {
    console.log("Attempting to delete bookmark:", { id, name });
    if (!id) {
      alert("Error: Bookmark ID nahi mil raha.");
      return;
    }
    
    if (!window.confirm(`Khatam kar dein ${name || "is bookmark"}?`)) return;

    try {
      const url = `${API_BASE_URL}/deleteBookmark/${id}`;
      console.log("Delete URL:", url);
      
      const response = await fetch(url, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' }
      });

      console.log("Response status:", response.status);
      const result = await response.json();
      console.log("Delete result:", result);
      
      if (result.success) {
        setQuranBookmarks(prev => prev.filter(item => (item.bookmarkId || item.id || item.SurahBookmarkID || item.bookmarkid) != id));
      } else {
        alert("Delete failed: " + (result.message || result.detail || "Unknown error"));
      }
    } catch (err) { 
      console.error("Delete Exception:", err); 
      alert("Network error: " + err.message);
    }
  };

  // --- FULL DELETE LOGIC FOR BAYAN ---
  const handleDeleteBayan = async (id) => {
    console.log("Delete attempt:", { bayanId: id, userId: userId });
    
    if (!id || !userId) {
      alert(`Error: Bayan ID (${id}) ya UserID (${userId}) missing hai.`);
      return;
    }
    if (!window.confirm("Khatam kar dein is bayan ko library se?")) return;

    try {
      // Body ke zariye data bhej rahe hain takay URL saaf rahe
      const response = await fetch(`${API_BASE_URL}/deleteBayanBookmark`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bayanId: id, userId: userId })
      });

      const result = await response.json();
      console.log("Delete result:", result);

      if (result.success) {
        // UI se foran remove karein (Filter by bayanID because that's what we have)
        setBayanBookmarks(prev => prev.filter(item => (item.bayanID || item.BookmarkID || item.id) !== id));
      } else {
        const errorMsg = typeof result.detail === 'object' ? JSON.stringify(result.detail) : (result.message || result.detail || "Error");
        alert("Delete failed: " + errorMsg);
      }
    } catch (err) { 
      console.error("Bayan Delete Exception:", err); 
      alert("Network error: " + err.message);
    }
  };

  // --- VOICE COMMAND INTEGRATION ---
  useEffect(() => {
    const handleVoiceTab = (e) => {
      const targetView = e.detail;
      if (targetView === 'quran' || targetView === 'bayan' || targetView === 'categories') {
        setView(targetView);
      }
    };
    window.addEventListener('voice-bookmark-tab', handleVoiceTab);
    return () => window.removeEventListener('voice-bookmark-tab', handleVoiceTab);
  }, []);

  if (view === 'categories') {
    return (
      <div className="w-full pb-32">
        <div className="flex items-center gap-3 mb-10 pt-2 px-1">
          <div className="p-2.5 bg-green-500/10 rounded-2xl text-green-500"><Bookmark size={28} /></div>
          <div>
            <h1 className={`text-2xl md:text-3xl font-black ${darkMode ? 'text-white' : 'text-slate-900'}`}>My Library</h1>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Bookmarks</p>
          </div>
        </div>

        <div className="flex flex-col gap-4">
          <button onClick={() => setView('quran')} className={`flex items-center justify-between p-6 rounded-[2.5rem] border transition-all ${darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-100'}`}>
            <div className="flex items-center gap-6">
              <div className="p-4 bg-green-50 text-green-600 rounded-2xl"><BookOpen size={30} /></div>
              <span className={`text-xl font-black ${darkMode ? 'text-slate-200' : 'text-slate-800'}`}>Quran</span>
            </div>
            <ChevronRight size={28} />
          </button>

          <button onClick={() => setView('bayan')} className={`flex items-center justify-between p-6 rounded-[2.5rem] border transition-all ${darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-100'}`}>
            <div className="flex items-center gap-6">
              <div className="p-4 bg-blue-50 text-blue-600 rounded-2xl"><Mic2 size={30} /></div>
              <span className={`text-xl font-black ${darkMode ? 'text-slate-200' : 'text-slate-800'}`}>Bayans</span>
            </div>
            <ChevronRight size={28} />
          </button>
        </div>
      </div>
    );
  }

  const isQuran = view === 'quran';
  const data = isQuran ? quranBookmarks : bayanBookmarks;

  return (
    <div className="w-full pb-32">
      <button onClick={() => setView('categories')} className="flex items-center gap-2 text-slate-400 mb-8 font-black text-[10px] uppercase">
        <ArrowLeft size={16} /> Back
      </button>

      {loading ? (
        <div className="flex justify-center py-20"><Loader2 className="animate-spin text-green-500" size={40} /></div>
      ) : (
        <div className="flex flex-col gap-3">
          {data.map((item, idx) => {
            let isSpecific = false;
            let ayatsCount = 0;
            let titleText = "";
            let surahName = "";
            let surahInfo = null;
            let totalAyats = 0;
            let start = 1;
            let end = 0;

            if (isQuran) {
              const sId = item.surahid ?? item.surahID ?? item.SurahID ?? item.surah_id ?? item.surahNumber ?? item.SurahNumber;
              surahInfo = surahList.find(s => Number(s.surahNumber) === Number(sId));
              if (!surahInfo && item.NameEnglish) {
                surahInfo = surahList.find(s => s.NameEnglish.toLowerCase().trim() === item.NameEnglish.toLowerCase().trim());
              }

              surahName = item.NameEnglish ?? item.nameenglish ?? (surahInfo ? surahInfo.NameEnglish : `Surah ${sId || idx + 1}`);
              titleText = item.title ?? item.Title ?? surahName;

              totalAyats = item.TotalAyats ?? item.totalayats ?? surahInfo?.TotalAyat ?? surahInfo?.totalayats ?? surahInfo?.totalAyats ?? 0;

              // Get start and end, defaulting to 1 and totalAyats ONLY if absolutely undefined
              start = item.startayat ?? item.startAyat ?? item.FromAyat ?? item.start_ayat;
              end = item.endayat ?? item.endAyat ?? item.ToAyat ?? item.To ?? item.end_ayat;

              // Fallback: extract from title if backend defaulted to 999, 7, 0, or missing
              if (end === 999 || end === 7 || end === 0 || end === undefined || end === null || start === undefined || start === null) {
                const match = String(titleText).match(/Ayat\s*(\d+)(?:\s*-\s*(\d+))?/i);
                if (match) {
                  start = parseInt(match[1]);
                  end = match[2] ? parseInt(match[2]) : start;
                }
              }

              start = start !== undefined && start !== null ? Number(start) : 1;
              // If end is still 0 after regex (e.g. regex didn't match), fallback to totalAyats. If totalAyats is 0, keep it 0 to avoid NaN, but we'll fix it later when data loads.
              end = end !== undefined && end !== null && end !== 999 && end !== 0 ? Number(end) : (totalAyats > 0 ? totalAyats : 0);

              ayatsCount = (end - start) + 1;
              if (ayatsCount < 1) ayatsCount = 1; // Prevent 0 AYAHS bug

              // Determine if this is a specific ayat bookmark
              let titleWithoutAyat1 = String(titleText).replace(/\s*-\s*Ayat\s+1$/i, "").trim();
              let cleanSurahName = String(surahName).trim();

              if (titleText.trim() !== cleanSurahName || start > 1 || end < totalAyats) {
                isSpecific = true;
              }

              // Legacy bug fix: catch full surahs that suffered from the 'end=7' or 'end=0' bugs, and backend appended '- Ayat 1'
              if ((titleText.trim() === cleanSurahName || titleWithoutAyat1 === cleanSurahName) && start === 1 && (end === 7 || end === 0 || end === 1 || end >= totalAyats)) {
                isSpecific = false;
                end = totalAyats; // Fix display
                ayatsCount = totalAyats;
              }
            }

            return (
              <div key={idx} className={
                isQuran && !isSpecific
                  ? `flex items-center justify-between p-3 md:p-4 rounded-2xl border transition-all cursor-pointer group w-full ${darkMode ? 'bg-slate-900 border-slate-800 hover:bg-slate-800/80 hover:border-green-900' : 'bg-white border-slate-100 shadow-sm hover:shadow-md hover:border-green-100'}`
                  : `flex items-center justify-between p-4 rounded-[2rem] border ${darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-100 shadow-sm'}`
              }>
                <div className="flex items-center gap-4">
                  {isQuran && !isSpecific ? (
                    <div className={`w-10 h-10 md:w-12 md:h-12 rounded-xl flex items-center justify-center font-bold text-sm md:text-base transition-all ${darkMode ? 'bg-slate-800 text-green-500' : 'bg-green-50 text-green-700 group-hover:bg-green-600 group-hover:text-white'}`}>
                      {surahInfo ? surahInfo.surahNumber : idx + 1}
                    </div>
                  ) : (
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center font-black text-xs ${darkMode ? 'bg-slate-800 text-slate-400' : 'bg-slate-50 text-slate-500'}`}>
                      {idx + 1}
                    </div>
                  )}
                  <div>
                    {isQuran ? (
                      isSpecific ? (
                        <>
                          <h3 className={`text-sm font-black ${darkMode ? 'text-slate-200' : 'text-slate-800'}`}>
                            {titleText}
                          </h3>
                          <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-0.5">
                            {ayatsCount} Ayahs • {surahName}
                          </p>
                        </>
                      ) : (
                        <>
                          <h3 className={`text-sm md:text-base font-bold ${darkMode ? 'text-slate-200' : 'text-slate-800'} group-hover:text-green-600 transition-colors`}>
                            {surahName}
                          </h3>
                          <p className={`text-[10px] md:text-xs font-medium ${darkMode ? 'text-slate-500' : 'text-slate-400'}`}>
                            {surahInfo?.NameArabic || item.NameArabic || ""} • {totalAyats} Verses
                          </p>
                        </>
                      )
                    ) : (
                      <>
                        <h3 className={`text-sm font-black ${darkMode ? 'text-slate-200' : 'text-slate-800'}`}>
                          {item.title || "Lecture"}
                        </h3>
                        <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-0.5">
                          {item.scholarName || "Bayan"}
                        </p>
                      </>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {/* DELETE BUTTON */}
                  <button
                    onClick={() => {
                      // Quran aur Bayan dono ke liye BookmarkID use kar rahe hain
                      const bId = item.BookmarkID || item.bookmarkId || item.id || item.SurahBookmarkID || item.bookmarkid || item.bayanID;
                      
                      if (isQuran) {
                        handleDeleteSurah(bId, item.NameEnglish || item.nameenglish);
                      } else {
                        handleDeleteBayan(bId);
                      }
                    }}
                    className="p-2.5 text-slate-300 hover:text-red-500 transition-colors"
                  >
                    <Trash2 size={20} />
                  </button>
                  <PlayCircle
                    size={32}
                    className="text-slate-200 hover:text-green-500 cursor-pointer"
                    onClick={() => {
                      const navSId = item.surahid || item.surahID || item.SurahID || item.surah_id || item.surahNumber || item.SurahNumber || surahInfo?.surahNumber;
                      const bId = item.bayanID || item.BayanID;
                      if (isQuran) {
                        navigate(`/surah/${navSId}`, { state: { autoPlay: true, fromAyat: start, toAyat: end } });
                      } else {
                        navigate(`/bayan-player/${bId}`, { state: { autoPlay: true } });
                      }
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default BookmarksMain;