import React, { useState, useEffect } from 'react';
import { Heart, Loader2, ChevronRight } from 'lucide-react';
import { useNavigate, useOutletContext } from 'react-router-dom';

const SurahList = () => {
  const [surahs, setSurahs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [bookmarkedIds, setBookmarkedIds] = useState([]);
  const [darkMode] = useOutletContext();
  const navigate = useNavigate();

  const API_BASE_URL = 'http://127.0.0.1:8000';
  const user = JSON.parse(localStorage.getItem('user'));
  const userId = user?.id || 1;

  const fetchBookmarks = async (currentSurahs = surahs) => {
    try {
      const response = await fetch(`${API_BASE_URL}/getSurahbookmarks/${userId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({})
      });
      const bData = await response.json();
      const bookmarksArray = bData.bookmarks || bData.data || [];
      const savedNames = bookmarksArray.map(b => b.NameEnglish || b.nameenglish);
      
      const listToUse = currentSurahs.length > 0 ? currentSurahs : [];
      if (listToUse.length > 0) {
        const savedIds = listToUse
          .filter(s => savedNames.includes(s.NameEnglish))
          .map(s => Number(s.surahNumber));
        setBookmarkedIds(savedIds);
      }
    } catch (err) {
      console.error("Error fetching bookmarks:", err);
    }
  };

  useEffect(() => {
    const loadInitialData = async () => {
      setLoading(true);
      try {
        const surahRes = await fetch(`${API_BASE_URL}/Surah`);
        const surahData = await surahRes.json();
        if (surahData.list) {
          setSurahs(surahData.list);
          await fetchBookmarks(surahData.list);
        }
      } catch (err) { console.error(err); }
      finally { setLoading(false); }
    };
    loadInitialData();
  }, [userId]);

  // --- Voice Bookmark Listener ---
  useEffect(() => {
    const handleUpdate = () => {
      fetchBookmarks();
    };
    window.addEventListener('bookmarks-updated', handleUpdate);
    return () => window.removeEventListener('bookmarks-updated', handleUpdate);
  }, [surahs, userId]);

  const handleBookmark = async (e, surah, fromAyat=null, toAyat=null, customTitle=null) => {
    if (e) { e.preventDefault(); e.stopPropagation(); }
    const sId = Number(surah.surahNumber);
    
    // Sirf us case mein alert show karein jahan specific ayats nahi hain, aur pehle se full surah bookmarked hai
    if (!fromAyat && bookmarkedIds.includes(sId)) {
      alert("Pehle se bookmark hai!");
      return;
    }
    
    // Agar full surah bookmark ho rahi hai ya pehli baar bookmark ho raha hai toh set bookmarkedIds update karein
    if (!fromAyat && !bookmarkedIds.includes(sId)) {
        setBookmarkedIds(prev => [...prev, sId]);
    }

    try {
      const startAyat = fromAyat ? fromAyat : 1;
      const endAyat = toAyat ? toAyat : (surah.TotalAyat || surah.totalayats || surah.totalAyats || 7);
      const title = customTitle ? customTitle : surah.NameEnglish;

      await fetch(`${API_BASE_URL}/surahBookmark`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
            profileid: userId, 
            surahid: surah.surahNumber, 
            reciterid: 1, 
            startayat: startAyat, 
            endayat: endAyat,
            title: title
        })
      });

      // Show success popup for custom ayat bookmark
      if (fromAyat) {
          alert(`Bookmark saved: ${title} (Ayat ${startAyat} to ${endAyat})`);
      }
    } catch (error) { 
        if (!fromAyat) {
            setBookmarkedIds(prev => prev.filter(id => id !== surah.surahNumber)); 
        }
        console.error(error); 
    }
  };

  if (loading) return (
    <div className="flex flex-col items-center justify-center min-h-[60vh]">
      <Loader2 className="animate-spin text-green-600 mb-4" size={35} />
      <p className={`text-sm font-bold ${darkMode ? 'text-slate-500' : 'text-slate-400'}`}>Loading Quran...</p>
    </div>
  );

  return (
    <div className="w-full pb-32">
      {/* Sleek Page Header */}
      <div className="mb-6 pt-2 px-1">
        <h2 className={`text-xl md:text-2xl font-black ${darkMode ? 'text-white' : 'text-slate-800'}`}>
          The Holy Quran
        </h2>
        <p className={`text-[10px] font-bold uppercase tracking-[0.2em] ${darkMode ? 'text-slate-500' : 'text-green-600'}`}>
          {surahs.length} Surahs
        </p>
      </div>

      {/* List Container */}
      <div className="flex flex-col gap-2.5">
        {surahs.map((surah) => (
          <div
            key={surah.surahNumber}
            onClick={() => navigate(`/surah/${surah.surahNumber}`)}
            className={`flex items-center justify-between p-3 md:p-4 rounded-2xl border transition-all cursor-pointer group w-full
              ${darkMode
                ? 'bg-slate-900 border-slate-800 hover:bg-slate-800/80 hover:border-green-900'
                : 'bg-white border-slate-100 shadow-sm hover:shadow-md hover:border-green-100'}`}
          >
            {/* Left Side */}
            <div className="flex items-center gap-4">
              <div className={`w-10 h-10 md:w-12 md:h-12 rounded-xl flex items-center justify-center font-bold text-sm md:text-base transition-all
                ${darkMode
                  ? 'bg-slate-800 text-green-500'
                  : 'bg-green-50 text-green-700 group-hover:bg-green-600 group-hover:text-white'}`}>
                {surah.surahNumber}
              </div>

              <div>
                <h3 className={`text-sm md:text-base font-bold ${darkMode ? 'text-slate-200' : 'text-slate-800'} group-hover:text-green-600 transition-colors`}>
                  {surah.NameEnglish}
                </h3>
                <p className={`text-[10px] md:text-xs font-medium ${darkMode ? 'text-slate-500' : 'text-slate-400'}`}>
                  {surah.NameArabic} • {surah.TotalAyat} Verses
                </p>
              </div>
            </div>

            {/* Right Side */}
            <div className="flex items-center gap-3">
              <button
                onClick={(e) => handleBookmark(e, surah)}
                className={`p-2 rounded-lg transition-all ${darkMode ? 'hover:bg-slate-700' : 'hover:bg-red-50'}`}
              >
                <Heart
                  size={18}
                  className={bookmarkedIds.includes(Number(surah.surahNumber)) ? 'text-red-500 fill-red-500' : 'text-slate-300'}
                />
              </button>
              <ChevronRight size={16} className={`text-slate-300 transition-transform group-hover:translate-x-1`} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default SurahList;