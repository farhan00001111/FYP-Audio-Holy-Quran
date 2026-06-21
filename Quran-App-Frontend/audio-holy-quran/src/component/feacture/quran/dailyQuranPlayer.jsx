import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Play, Pause, SkipBack, SkipForward, Loader2, ArrowLeft, Bookmark } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';

const DailyQuranPlayer = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const audioRef = useRef(null);

  const [currentSurahId, setCurrentSurahId] = useState(1);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [ayahsList, setAyahsList] = useState([]);
  const [surahInfo, setSurahInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [playbackSpeed, setPlaybackSpeed] = useState(1);
  const [saveStatus, setSaveStatus] = useState(""); // Confirmation message when saved

  const formatTime = (time) => {
    if (!time) return "0:00";
    const minutes = Math.floor(time / 60);
    const seconds = Math.floor(time % 60);
    return `${minutes}:${seconds < 10 ? '0' : ''}${seconds}`;
  };

  const API_BASE_URL = "http://127.0.0.1:8000";
  const AUDIO_BASE_URL = `${API_BASE_URL}/audio/Al-Afasy/`;
  const PROFILE_ID = 1;

  // 1. Fetch Ayats for current Surah
  const loadSurah = useCallback(async (surahId, startFromIndex = 0) => {
    setLoading(true);
    setSaveStatus("");
    try {
      const response = await fetch(`${API_BASE_URL}/get_Surah_Ayats`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          surah_ID: parseInt(surahId),
          fromAyat: null,
          toAyat: null,
          reciterid: 1
        })
      });
      const result = await response.json();

      if (result.ayats && result.ayats.length > 0) {
        setAyahsList(result.ayats);
        setCurrentIndex(startFromIndex < result.ayats.length ? startFromIndex : 0);
      }
      if (result.surahInfo) {
        setSurahInfo(result.surahInfo);
      } else if (result.surah_name) {
        setSurahInfo({ NameEnglish: result.surah_name });
      }
    } catch (error) {
      console.error("Error loading Surah ayats:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  // 2. Save Progress to Backend API
  const saveProgress = useCallback(async (silent = false) => {
    if (!silent) setSaveStatus("Saving progress...");
    try {
      const response = await fetch(`${API_BASE_URL}/daily/quran`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          profileId: PROFILE_ID,
          current_surah_id: currentSurahId,
          current_ayat_index: currentIndex
        })
      });
      const result = await response.json();
      if (result.status === "success") {
        if (!silent) {
          setSaveStatus("Progress saved successfully!");
          setTimeout(() => setSaveStatus(""), 4000);
        }
        console.log("💾 Daily Quran progress saved:", currentSurahId, currentIndex);
      }
    } catch (e) {
      console.error("Failed to save progress:", e);
      if (!silent) setSaveStatus("Save failed! Please try again.");
    }
  }, [currentSurahId, currentIndex]);

  // 3. Navigation State Initialization on Mount
  useEffect(() => {
    const startSurah = location.state?.surahId || 1;
    const startIndex = location.state?.ayatIndex || 0;
    setCurrentSurahId(startSurah);
    loadSurah(startSurah, startIndex);

    if (location.state?.autoPlay) {
      setIsPlaying(true);
    }
  }, [location.state, loadSurah]);

  // 4. Handle Next / Prev Ayat (Continuous or boundary limited)
  const handleNext = useCallback(async () => {
    if (currentIndex < ayahsList.length - 1) {
      setCurrentIndex(prev => prev + 1);
      setIsPlaying(true);
    } else {
      // End of current Surah -> Load next Surah!
      const nextSurah = currentSurahId + 1;
      if (nextSurah <= 114) {
        setCurrentSurahId(nextSurah);
        await loadSurah(nextSurah, 0);
        setIsPlaying(true);
      } else {
        setIsPlaying(false);
      }
    }
  }, [currentIndex, ayahsList.length, currentSurahId, loadSurah]);

  const handlePrev = useCallback(async () => {
    if (currentIndex > 0) {
      setCurrentIndex(prev => prev - 1);
      setIsPlaying(true);
    } else {
      // Load previous Surah
      const prevSurah = currentSurahId - 1;
      if (prevSurah >= 1) {
        setCurrentSurahId(prevSurah);
        // Load the previous Surah at its last index
        try {
          setLoading(true);
          const response = await fetch(`${API_BASE_URL}/get_Surah_Ayats`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              surah_ID: parseInt(prevSurah),
              fromAyat: null,
              toAyat: null,
              reciterid: 1
            })
          });
          const result = await response.json();
          if (result.ayats && result.ayats.length > 0) {
            setAyahsList(result.ayats);
            setCurrentIndex(result.ayats.length - 1);
            setIsPlaying(true);
          }
          if (result.surahInfo) setSurahInfo(result.surahInfo);
        } catch (e) {
          console.error(e);
        } finally {
          setLoading(false);
        }
      }
    }
  }, [currentIndex, currentSurahId]);

  const togglePlay = useCallback(() => {
    if (!audioRef.current) return;
    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      audioRef.current.play().then(() => setIsPlaying(true)).catch(err => console.error(err));
    }
  }, [isPlaying]);

  // 5. Voice Command Events Integration
  useEffect(() => {
    const handleVoiceCommand = (e) => {
      const action = e.detail;
      const cmd = typeof action === 'string' ? action : action.action;

      console.log("Daily player voice command received:", cmd, action);

      if (cmd === "play") {
        if (!isPlaying) togglePlay();
      }
      else if (cmd === "pause" || cmd === "stop") {
        audioRef.current?.pause();
        setIsPlaying(false);
      }
      else if (cmd === "next") {
        handleNext();
      }
      else if (cmd === "previous") {
        handlePrev();
      }
      else if (cmd === "save_quran_progress") {
        audioRef.current?.pause();
        setIsPlaying(false);
        saveProgress();
      }
      // Speed commands
      else if (cmd === "set_speed") {
        const newSpeed = action.speed || 1;
        setPlaybackSpeed(newSpeed);
        if (audioRef.current) audioRef.current.playbackRate = newSpeed;
      }
      else if (cmd === "speed_up") {
        setPlaybackSpeed(prev => {
          const newSpeed = Math.min(prev + 0.25, 2);
          if (audioRef.current) audioRef.current.playbackRate = newSpeed;
          return newSpeed;
        });
      }
      else if (cmd === "speed_down") {
        setPlaybackSpeed(prev => {
          const newSpeed = Math.max(prev - 0.25, 0.5);
          if (audioRef.current) audioRef.current.playbackRate = newSpeed;
          return newSpeed;
        });
      }
      else if (cmd === "normal_speed") {
        setPlaybackSpeed(1);
        if (audioRef.current) audioRef.current.playbackRate = 1;
      }
      // Time skips
      else if (cmd === "skip_forward") {
        if (audioRef.current) {
          audioRef.current.currentTime = Math.min(audioRef.current.currentTime + action.skipSeconds, audioRef.current.duration || Infinity);
        }
      }
      else if (cmd === "skip_backward") {
        if (audioRef.current) {
          audioRef.current.currentTime = Math.max(audioRef.current.currentTime - action.skipSeconds, 0);
        }
      }
    };

    window.addEventListener('voice-control', handleVoiceCommand);
    return () => window.removeEventListener('voice-control', handleVoiceCommand);
  }, [handleNext, handlePrev, togglePlay, isPlaying, saveProgress]);

  // Listen for global daily-save custom events triggered outside player
  useEffect(() => {
    const handleDailySaveEvent = () => {
      audioRef.current?.pause();
      setIsPlaying(false);
      saveProgress();
    };
    window.addEventListener('voice-daily-save', handleDailySaveEvent);
    return () => window.removeEventListener('voice-daily-save', handleDailySaveEvent);
  }, [saveProgress]);

  // 6. Audio Auto-Play Hook
  const currentAyah = ayahsList[currentIndex];

  const getAudioUrl = () => {
    if (!currentAyah) return "";
    const rawAudio = currentAyah.audio || currentAyah.AudioURL || currentAyah.audio_url || currentAyah.Audio;
    if (!rawAudio) return "";
    if (rawAudio.startsWith('http')) return rawAudio;
    return `${AUDIO_BASE_URL}${rawAudio}`;
  };

  const audioUrl = getAudioUrl();

  useEffect(() => {
    if (audioRef.current && isPlaying && audioUrl) {
      audioRef.current.playbackRate = playbackSpeed;
      audioRef.current.play().catch(err => {
        console.log("Playback error:", err);
        if (err.name === "NotAllowedError") setIsPlaying(false);
      });
    }
  }, [currentIndex, isPlaying, audioUrl, playbackSpeed]);

  const cycleSpeed = () => {
    const speeds = [1, 1.25, 1.5, 1.75, 2];
    const currentIdx = speeds.indexOf(playbackSpeed);
    const nextSpeed = speeds[(currentIdx + 1) % speeds.length];
    setPlaybackSpeed(nextSpeed);
    if (audioRef.current) {
      audioRef.current.playbackRate = nextSpeed;
    }
  };

  if (loading) return (
    <div className="flex flex-col items-center justify-center min-h-screen text-green-600 bg-[#071313]">
      <Loader2 className="animate-spin" size={50} />
      <p className="mt-4 font-bold text-white tracking-widest uppercase">Loading Daily Quran...</p>
    </div>
  );

  return (
    <div className="w-full max-w-5xl mx-auto p-4 min-h-screen flex flex-col justify-center">
      <div className="bg-[#071313] rounded-[2.5rem] overflow-hidden shadow-[0_20px_50px_rgba(0,0,0,0.5)] border border-white/10 relative">

        {/* Back Button */}
        <button
          onClick={() => navigate(-1)}
          className="absolute top-8 left-8 p-3 bg-white/5 hover:bg-white/10 rounded-full text-white transition-all z-10"
        >
          <ArrowLeft size={24} />
        </button>

        {audioUrl && (
          <audio
            key={audioUrl}
            ref={audioRef}
            src={audioUrl}
            onTimeUpdate={() => {
              if (audioRef.current) {
                setCurrentTime(audioRef.current.currentTime);
                setProgress((audioRef.current.currentTime / audioRef.current.duration) * 100);
              }
            }}
            onLoadedMetadata={() => {
              if (audioRef.current) {
                setDuration(audioRef.current.duration);
              }
            }}
            onEnded={handleNext}
          />
        )}

        {/* Top Header */}
        <div className="p-12 text-center border-b border-white/5">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-green-500/10 border border-green-500/20 rounded-full mb-3">
            <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span>
            <span className="text-[10px] font-black text-green-400 uppercase tracking-widest">Daily Quran Mode</span>
          </div>
          <h2 className="text-white text-3xl font-black tracking-tight mb-2">
            {surahInfo?.NameEnglish || currentAyah?.surahName || "Surah Loading..."}
          </h2>
          <div className="flex items-center justify-center gap-3">
            <span className="h-[1px] w-8 bg-green-500/30"></span>
            <p className="text-green-400 text-sm font-black uppercase tracking-[0.2em]">
              Ayat: {currentAyah?.number || currentAyah?.AyatNumber || (currentIndex + 1)}
            </p>
            <span className="h-[1px] w-8 bg-green-500/30"></span>
          </div>
        </div>

        {/* Main Arabic Recitation Display */}
        <div className="px-8 py-20 text-center min-h-[400px] flex flex-col justify-center bg-gradient-to-b from-transparent to-black/20">
          <h1 className="text-5xl md:text-7xl font-arabic text-white mb-12 leading-[1.8] drop-shadow-2xl" style={{ direction: 'rtl' }}>
            {currentAyah?.arabic || currentAyah?.ArabicText || currentAyah?.TextArabic || currentAyah?.text_arabic}
          </h1>
        </div>

        {/* Interactive Controls & Bottom Panel */}
        <div className="p-10 bg-black/40 backdrop-blur-md">
          <div className="max-w-xl mx-auto">

            {/* Save Status Banner */}
            {saveStatus && (
              <div className="mb-6 flex justify-center">
                <div className="inline-flex items-center gap-2 px-4 py-2 bg-green-500/20 border border-green-500/30 text-green-400 rounded-2xl text-sm font-bold animate-bounce shadow-lg">
                  <Bookmark size={18} fill="currentColor" />
                  {saveStatus}
                </div>
              </div>
            )}

            {/* Time display above progress bar */}
            <div className="flex justify-between text-white/50 text-xs mb-2 font-bold px-2">
              <span>{formatTime(currentTime)}</span>
              <span>{formatTime(duration)}</span>
            </div>

            {/* Progress Bar */}
            <div className="mb-10 bg-white/5 h-2 rounded-full overflow-hidden relative cursor-pointer group"
              onClick={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                const x = e.clientX - rect.left;
                const pct = (x / rect.width);
                audioRef.current.currentTime = pct * audioRef.current.duration;
              }}>
              <div className="bg-green-500 h-full transition-all duration-300 relative" style={{ width: `${progress}%` }}>
                <div className="absolute right-0 top-1/2 -translate-y-1/2 w-4 h-4 bg-white rounded-full shadow-lg scale-0 group-hover:scale-100 transition-transform"></div>
              </div>
            </div>

            {/* Controls */}
            <div className="flex items-center justify-between">
              <button
                onClick={handlePrev}
                className="text-white/20 hover:text-white transition-all disabled:opacity-5 active:scale-90"
                disabled={currentSurahId === 1 && currentIndex === 0}
              >
                <SkipBack size={45} fill="currentColor" />
              </button>

              <button
                onClick={togglePlay}
                className="w-24 h-24 bg-white text-black rounded-full flex items-center justify-center hover:scale-105 transition-all shadow-[0_0_50px_rgba(255,255,255,0.15)] active:scale-95"
              >
                {isPlaying ? <Pause size={40} fill="black" /> : <Play size={40} fill="black" className="ml-2" />}
              </button>

              <button
                onClick={handleNext}
                className="text-white/20 hover:text-white transition-all disabled:opacity-5 active:scale-90"
                disabled={currentSurahId === 114 && currentIndex === ayahsList.length - 1}
              >
                <SkipForward size={45} fill="currentColor" />
              </button>
            </div>

            {/* Action Bar (Manual Save Button & Speed Selector) */}
            <div className="mt-8 flex justify-between items-center gap-4 border-t border-white/5 pt-6">
              <button
                onClick={() => saveProgress()}
                className="flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-green-600 hover:bg-green-500 text-white font-black text-xs uppercase tracking-widest transition-all active:scale-95 shadow-md shadow-green-950/20"
              >
                <Bookmark size={14} />
                Save Progress
              </button>

              <button
                onClick={cycleSpeed}
                className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-green-400 font-black text-sm tracking-wide transition-all active:scale-95 hover:border-green-500/30"
              >
                {playbackSpeed}x
              </button>
            </div>

          </div>
        </div>

      </div>
    </div>
  );
};

export default DailyQuranPlayer;
