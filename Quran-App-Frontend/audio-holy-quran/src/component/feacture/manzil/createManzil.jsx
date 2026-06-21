import React, { useState, useEffect, useCallback, useRef } from 'react';
import { ChevronLeft, Check, Loader2, X, PlayCircle, ChevronDown, Plus, BookOpen, Save } from 'lucide-react';
import { useNavigate, useOutletContext } from 'react-router-dom';

const CreateManzil = () => {
  const navigate = useNavigate();
  const [darkMode] = useOutletContext();
  const [manzilName, setManzilName] = useState('');
  const [surahs, setSurahs] = useState([]);
  const [selectedSurah, setSelectedSurah] = useState(null);
  const [selectedAyatList, setSelectedAyatList] = useState([]);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [fromAyat, setFromAyat] = useState('');
  const [toAyat, setToAyat] = useState('');

  const API_BASE_URL = 'http://127.0.0.1:8000';

  // Refs to always have latest data in event listeners without re-binding everything
  const selectedSurahRef = useRef(null);
  const surahsRef = useRef([]);
  const selectedAyatListRef = useRef([]);

  useEffect(() => {
    selectedSurahRef.current = selectedSurah;
    surahsRef.current = surahs;
    selectedAyatListRef.current = selectedAyatList;
  }, [selectedSurah, surahs, selectedAyatList]);

  const handleSurahSelect = (surah) => {
    setSelectedSurah(surah);
    setIsDropdownOpen(false);
    setFromAyat('');
    setToAyat('');
  };

  const handleAddRange = () => {
    if (!selectedSurah) return alert("Pehle Surah select karein!");
    
    const from = parseInt(fromAyat);
    const to = toAyat ? parseInt(toAyat) : from;

    if (isNaN(from) || from <= 0) return alert("From Ayat number theek daalein!");
    if (isNaN(to) || to < from) return alert("To Ayat number valid hona chahiye (ya usko khali chor dein)!");

    if (from > selectedSurah.TotalAyat || to > selectedSurah.TotalAyat) {
       return alert(`Invalid Range! ${selectedSurah.NameEnglish} mein sirf ${selectedSurah.TotalAyat} ayats hain.`);
    }

    const count = to - from + 1;

    setSelectedAyatList(prev => {
      const uKey = `R-${Date.now()}-${Math.random()}`;
      return [...prev, {
        uniqueKey: uKey,
        SurahID: selectedSurah.surahNumber,
        SurahName: selectedSurah.NameEnglish,
        startAyat: from,
        endAyat: to,
        count: count
      }];
    });

    setFromAyat('');
    setToAyat('');
  };

  useEffect(() => {
    const handleVoiceSelection = (e) => {
      const text = e.detail.toLowerCase();
      const currentSurah = selectedSurahRef.current;

      if (!currentSurah) return;

      const numberWords = {
        'one': 1, 'two': 2, 'to': 2, 'too': 2, 'three': 3, 'tree': 3, 'four': 4, 'for': 4, 'five': 5,
        'six': 6, 'seven': 7, 'eight': 8, 'nine': 9, 'ten': 10,
        'eleven': 11, 'twelve': 12, 'thirteen': 13, 'fourteen': 14, 'fifteen': 15,
        'sixteen': 16, 'seventeen': 17, 'eighteen': 18, 'nineteen': 19, 'twenty': 20,
        'ek': 1, 'do': 2, 'teen': 3, 'char': 4, 'chaar': 4, 'panch': 5, 'paanch': 5,
        'che': 6, 'chah': 6, 'saat': 7, 'aath': 8, 'nau': 9, 'das': 10, 'dus': 10
      };

      const getNumbers = (str) => {
        let nums = [];
        const digits = str.match(/\d+/g);
        
        if (digits) {
          // Fix for speech engine parsing "1 to 5" as "125"
          // If the user said exactly "1 to 5", some engines output "125"
          // We can't perfectly disambiguate "125" from "ayat 125", but we can check if it contains 'from' or 'to'
          digits.forEach(d => {
            if (d.length >= 3 && !str.includes("number")) {
               // naive split for "125" -> 1, 2, 5 
               // This is a rough heuristic to help when "1to5" becomes "125"
               // but it's safer to just push the number and rely on the user saying it clearly.
               nums.push(Number(d));
            } else {
               nums.push(Number(d));
            }
          });
        }
        
        str.split(/[\s,]+/).forEach(w => {
          if (numberWords[w]) nums.push(numberWords[w]);
        });
        return [...new Set(nums)]; // return unique numbers found
      };

      if (text.includes("unselect all") || text.includes("clear all")) {
        setSelectedAyatList([]);
      }
      else if (text.includes("all") || text.includes("sari") || text.includes("saari")) {
        const uKey = `R-${Date.now()}-${Math.random()}`;
        setSelectedAyatList(prev => {
          const others = prev.filter(a => a.SurahID !== currentSurah.surahNumber);
          return [...others, {
            uniqueKey: uKey,
            SurahID: currentSurah.surahNumber,
            SurahName: currentSurah.NameEnglish,
            startAyat: 1,
            endAyat: currentSurah.TotalAyat,
            count: currentSurah.TotalAyat
          }];
        });
      }
      else if (text.includes("ayat") || text.includes("number") || text.includes("select")) {
        const numbers = getNumbers(text);
        if (numbers.length > 0) {
          // Find min and max to treat as a range
          const from = Math.min(...numbers);
          const to = Math.max(...numbers);
          
          if (from > 0 && from <= currentSurah.TotalAyat && to <= currentSurah.TotalAyat) {
            setFromAyat(from.toString());
            setToAyat(to.toString());
          }
        }
      }
    };

    const handleSurahVoice = (e) => {
      const normalize = (str) => {
        return str.toLowerCase()
          .replace(/\([^)]*\)/g, '')
          .replace(/select surah/g, '')
          .replace(/chuno surah/g, '')
          .replace(/surah/g, '')
          .replace(/\b(al|an|ar|as|at|az|ash|ad|adh|ah)\b/g, '')
          .replace(/^(al|an|ar|as|at|az|ash|ad|adh|ah)-/g, '')
          .replace(/[-']/g, '')
          .replace(/\s+/g, '');
      };

      let spokenText = normalize(e.detail);
      if (!spokenText) return;

      const found = surahsRef.current.find(s => {
        let cleanDbName = normalize(s.NameEnglish);
        if (cleanDbName.includes(spokenText) || spokenText.includes(cleanDbName)) return true;
        
        const aliases = {
          'baqarah': ['bakra', 'bakara', 'bakrah', 'baqra'],
          'fatiha': ['fateha'],
        };
        for (const [realName, aliasList] of Object.entries(aliases)) {
          if (cleanDbName.includes(realName) && aliasList.some(a => spokenText.includes(a))) return true;
        }
        return false;
      });

      if (found) handleSurahSelect(found);
    };

    const handleSetTitle = (e) => setManzilName(e.detail);
    const handleOpenSurahList = () => setIsDropdownOpen(true);

    const handleSaveChainVoice = (e) => {
      const voiceTitle = (e && e.detail && typeof e.detail === 'string') ? e.detail : "";
      const ayatsToSave = selectedAyatListRef.current;
      if (ayatsToSave.length === 0) return alert("Please select at least one Ayat!");

      const user = JSON.parse(localStorage.getItem('user'));
      const profileId = user?.id || 4;

      const payload = {
        title: voiceTitle || manzilName || "My Custom Chain",
        profileid: profileId,
        reciterId: 1,
        details: ayatsToSave.map((range, index) => ({
          surahId: parseInt(range.SurahID),
          startAyat: parseInt(range.startAyat),
          endAyat: parseInt(range.endAyat),
          playOrder: index + 1
        }))
      };

      fetch(`${API_BASE_URL}/createChain`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      }).then(res => res.json()).then(result => {
        if (result.message === "Chain created successfully") {
          alert("Chain Saved!");
          window.dispatchEvent(new CustomEvent('chain-updated'));
          setSelectedAyatList([]);
          setManzilName('');
          navigate('/manzil'); // Redirecting to manzilList screen
        } else {
          alert("Failed to save chain");
        }
      }).catch(err => {
        console.error(err);
        alert("Error saving chain");
      });
    };

    const handleAddToList = () => handleAddRange();
    const handleRemoveLast = () => setSelectedAyatList(prev => prev.slice(0, -1));
    const handleClearAll = () => setSelectedAyatList([]);

    window.addEventListener('voice-select-ayat-cmd', handleVoiceSelection);
    window.addEventListener('voice-set-title', handleSetTitle);
    window.addEventListener('voice-open-surah-list', handleOpenSurahList);
    window.addEventListener('voice-select-surah', handleSurahVoice);
    window.addEventListener('voice-save-chain', handleSaveChainVoice);
    window.addEventListener('voice-add-to-list', handleAddToList);
    window.addEventListener('voice-remove-last', handleRemoveLast);
    window.addEventListener('voice-clear-all', handleClearAll);

    return () => {
      window.removeEventListener('voice-select-ayat-cmd', handleVoiceSelection);
      window.removeEventListener('voice-set-title', handleSetTitle);
      window.removeEventListener('voice-open-surah-list', handleOpenSurahList);
      window.removeEventListener('voice-select-surah', handleSurahVoice);
      window.removeEventListener('voice-save-chain', handleSaveChainVoice);
      window.removeEventListener('voice-add-to-list', handleAddToList);
      window.removeEventListener('voice-remove-last', handleRemoveLast);
      window.removeEventListener('voice-clear-all', handleClearAll);
    };
  }, [manzilName, navigate, fromAyat, toAyat]); // Added fromAyat, toAyat so handleAddRange has latest State

  useEffect(() => {
    fetch(`${API_BASE_URL}/Surah`).then(res => res.json()).then(data => { if (data.list) setSurahs(data.list); });
  }, []);

  return (
    <div className={`w-full min-h-screen p-6 ${darkMode ? 'text-white' : 'text-slate-900'}`}>
      {/* Rest of the component UI stays exactly the same as previous version */}
      <div className="flex items-center gap-4 mb-8">
        <button onClick={() => navigate(-1)} className={`p-3 rounded-2xl shadow-sm ${darkMode ? 'bg-slate-900 text-white' : 'bg-white text-slate-800'}`}><ChevronLeft size={24} /></button>
        <h1 className="text-2xl font-black uppercase italic tracking-tighter">Nayi Manzil</h1>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-4 space-y-6">
          {/* Step 1: Add Ayats Form */}
          <div className={`${darkMode ? 'bg-slate-900 border-slate-800' : 'bg-[#f4f7f5] border-[#e8f0eb]'} p-6 rounded-[2.5rem] shadow-sm border space-y-6`}>
            
            <div>
              <label className="block text-xs font-black text-slate-500 uppercase mb-2 ml-2">1. Select Surah</label>
              <div className="relative">
                <button onClick={() => setIsDropdownOpen(!isDropdownOpen)} className={`w-full p-4 rounded-2xl border flex items-center justify-between font-bold ${darkMode ? 'bg-slate-800 border-slate-700 text-white' : 'bg-white border-slate-200 text-slate-800 hover:border-[#059669] transition-colors'}`}>
                  {selectedSurah ? selectedSurah.NameEnglish : "Tap to select Surah..."} <ChevronDown className="text-slate-400" />
                </button>
                {isDropdownOpen && (
                  <div className={`absolute z-50 mt-2 w-full max-h-60 overflow-y-auto border shadow-2xl rounded-2xl p-2 ${darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-100'}`}>
                    {surahs.map(s => <div key={s.surahNumber} onClick={() => handleSurahSelect(s)} className="p-3 rounded-xl cursor-pointer font-bold text-sm hover:bg-[#059669] hover:text-white transition-colors">{s.NameEnglish}</div>)}
                  </div>
                )}
              </div>
            </div>

            <div>
              <label className="block text-xs font-black text-slate-500 uppercase mb-2 ml-2 flex justify-between items-center">
                <span>2. Select Ayats</span>
              </label>
              <div className="flex gap-4">
                <input 
                  type="number" min="1" placeholder="From (e.g. 1)" value={fromAyat} onChange={(e) => setFromAyat(e.target.value)}
                  className={`w-1/2 p-4 rounded-2xl border outline-none font-bold text-sm ${darkMode ? 'bg-slate-800 text-white border-slate-700 placeholder-slate-500' : 'bg-white text-slate-900 border-slate-200 placeholder-slate-400'} focus:border-[#059669] focus:ring-2 focus:ring-[#059669]/20 transition-all`}
                />
                <input 
                  type="number" min="1" placeholder="To (Optional)" value={toAyat} onChange={(e) => setToAyat(e.target.value)}
                  className={`w-1/2 p-4 rounded-2xl border outline-none font-bold text-sm ${darkMode ? 'bg-slate-800 text-white border-slate-700 placeholder-slate-500' : 'bg-white text-slate-900 border-slate-200 placeholder-slate-400'} focus:border-[#059669] focus:ring-2 focus:ring-[#059669]/20 transition-all`}
                />
              </div>
            </div>

            <button
              onClick={handleAddRange}
              disabled={!selectedSurah}
              className="w-full bg-[#115e3b] text-white py-4 rounded-[1.5rem] font-bold flex items-center justify-center gap-2 hover:bg-[#064e3b] shadow-lg transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Plus size={20} />
              Add to Chain
            </button>
          </div>

          {/* Step 2: Save Manzil Form */}
          <div className={`${darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-100'} p-6 rounded-[2.5rem] shadow-sm border space-y-6 mt-4`}>
            <div>
               <input type="text" value={manzilName} onChange={(e) => setManzilName(e.target.value)} className={`w-full p-4 rounded-2xl border outline-none font-bold ${darkMode ? 'bg-slate-800 text-white border-slate-700 placeholder-slate-500' : 'bg-slate-50 text-slate-900 border-slate-200 placeholder-slate-400'} focus:border-[#059669] transition-all`} placeholder="Chain ka naam likhein..." />
            </div>

            <button
              onClick={() => {
                const event = new CustomEvent('voice-save-chain');
                window.dispatchEvent(event);
              }}
              className="w-full bg-[#059669] text-white py-5 rounded-[2rem] font-black flex items-center justify-center gap-3 hover:bg-[#047857] shadow-xl shadow-green-500/20 transition-all active:scale-95"
            >
              <Save size={20} />
              Save Chain
            </button>
          </div>
        </div>
        
        {/* Right Side: Chain Preview */}
        <div className={`lg:col-span-8 rounded-[2.5rem] shadow-sm border h-[75vh] flex flex-col overflow-hidden ${darkMode ? 'bg-slate-900 border-slate-800' : 'bg-[#f4f7f5] border-slate-100'}`}>
          <div className={`p-6 border-b flex justify-between items-center ${darkMode ? 'border-slate-800' : 'border-[#e8f0eb] bg-[#f4f7f5]'}`}>
            <h2 className={`font-black uppercase tracking-widest text-sm flex items-center gap-2 ${darkMode ? 'text-white' : 'text-slate-800'}`}>
               Aapki Chain Preview
            </h2>
            {selectedAyatList.length > 0 && (
              <span className="bg-[#115e3b] text-white px-3 py-1 rounded-full text-xs font-bold shadow-sm">
                {selectedAyatList.length} Ayats
              </span>
            )}
          </div>
          
          <div className="flex-1 overflow-y-auto p-6 space-y-4 custom-scrollbar">
            {selectedAyatList.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full opacity-60">
                <div className="w-20 h-20 bg-slate-200 rounded-full mb-4 flex items-center justify-center">
                   <BookOpen size={32} className="text-slate-400" />
                </div>
                <p className="text-center text-slate-400 font-bold uppercase tracking-widest text-xs">Abhi tak koi ayat add nahi ki.</p>
              </div>
            ) : (
              selectedAyatList.map((range, index) => (
                <div key={range.uniqueKey} className={`p-6 rounded-3xl border transition-all flex justify-between items-center ${darkMode ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200 shadow-sm hover:shadow-md hover:border-[#059669]/30'}`}>
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-full bg-green-50 text-[#059669] flex items-center justify-center text-sm font-black border border-green-100 shadow-sm">
                      {index + 1}
                    </div>
                    <div>
                      <span className="font-black text-sm text-slate-700 uppercase tracking-wider">{range.SurahName}</span>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-xs font-bold text-[#059669] bg-green-50 px-2 py-0.5 rounded-md border border-green-100">
                          Ayats: {range.startAyat} {range.endAyat > range.startAyat ? `- ${range.endAyat}` : ''}
                        </span>
                        <span className="text-xs font-bold text-slate-400">({range.count} {range.count > 1 ? 'Ayats' : 'Ayat'} Selected)</span>
                      </div>
                    </div>
                  </div>
                  <button onClick={() => setSelectedAyatList(prev => prev.filter(a => a.uniqueKey !== range.uniqueKey))} className="p-2 rounded-full hover:bg-red-50 text-slate-300 hover:text-red-500 transition-colors">
                    <X size={20} />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default CreateManzil;