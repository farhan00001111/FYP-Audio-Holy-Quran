import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Play, Pause, SkipBack, SkipForward, Loader2, ArrowLeft } from 'lucide-react';
import { useParams, useLocation, useNavigate } from 'react-router-dom';

const SurahPlayer = () => {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const audioRef = useRef(null);

  const [ayahsList, setAyahsList] = useState([]);
  const [surahInfo, setSurahInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [progress, setProgress] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [playbackSpeed, setPlaybackSpeed] = useState(1);  // Speed: 1x, 1.25x, 1.5x, 1.75x, 2x
  // NEW: Repeat N times tracking
  // repeatState = { surahStartIndex, surahEndIndex, totalRepeats, currentRepeat } or null
  const [repeatState, setRepeatState] = useState(null);

  const formatTime = (time) => {
    if (!time) return "0:00";
    const minutes = Math.floor(time / 60);
    const seconds = Math.floor(time % 60);
    return `${minutes}:${seconds < 10 ? '0' : ''}${seconds}`;
  };

  // Helper: find surah boundaries in the playlist
  const getSurahBoundaries = useCallback((surahId, list) => {
    const startIdx = list.findIndex(a => {
      const sId = a.surahId || a.SurahID || a.surah_id;
      return Number(sId) === Number(surahId);
    });
    let endIdx = startIdx;
    for (let i = startIdx + 1; i < list.length; i++) {
      const sId = list[i].surahId || list[i].SurahID || list[i].surah_id;
      if (Number(sId) !== Number(surahId)) break;
      endIdx = i;
    }
    return { startIdx, endIdx };
  }, []);

  const API_BASE_URL = "http://127.0.0.1:8000";
  const AUDIO_BASE_URL = `${API_BASE_URL}/audio/Al-Afasy/`;
  const PROFILE_ID = 1; // Used for bookmarks and history


  const handleNext = useCallback(() => {
    if (currentIndex < ayahsList.length - 1) {
      setCurrentIndex(prev => prev + 1);
      setIsPlaying(true);
    }
  }, [currentIndex, ayahsList.length]);

  const handlePrev = useCallback(() => {
    if (currentIndex > 0) {
      setCurrentIndex(prev => prev - 1);
      setIsPlaying(true);
    }
  }, [currentIndex]);

  const togglePlay = useCallback(() => {
    if (!audioRef.current) return;
    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    }
    else {
      audioRef.current.play().then(() => setIsPlaying(true)).catch(err => console.error(err));
    }
  }, [isPlaying]);

  // Voice Command Listener
  useEffect(() => {
    const handleVoiceCommand = (e) => {
      const action = e.detail;
      console.log("Player command received:", action);

      if (action === "play") {
        if (!isPlaying) togglePlay();
      }
      else if (action === "pause" || action === "stop") {
        audioRef.current?.pause();
        setIsPlaying(false);
      }
      else if (action === "next") {
        handleNext();
      }
      else if (action === "previous") {
        handlePrev();
      }
      else if (action === "repeat" || action.action === "repeat") {
        const targetAyat = action.targetAyat;
        const targetSurahId = action.targetSurahId;  // NEW: chain-specific surah target
        const repeatCount = action.repeatCount || 1;  // NEW: repeat N times support

        // NEW: If targetSurahId is specified, find that surah's position in the playlist
        if (targetSurahId) {
          let targetIndex = ayahsList.findIndex(a => {
            const sId = a.surahId || a.SurahID || a.surah_id;
            return Number(sId) === Number(targetSurahId);
          });
          if (targetIndex === -1) targetIndex = 0;

          // NEW: If also has targetAyat, refine to exact ayat within that surah
          if (targetAyat) {
            const ayatIndex = ayahsList.findIndex(a => {
              const sId = a.surahId || a.SurahID || a.surah_id;
              const aNum = a.ayatNumber || a.AyatNumber || a.number;
              return Number(sId) === Number(targetSurahId) && Number(aNum) === Number(targetAyat);
            });
            if (ayatIndex !== -1) targetIndex = ayatIndex;
          }

          setCurrentIndex(targetIndex);
        } else if (targetAyat) {
          // Existing: find ayat by number (no surah context)
          const index = ayahsList.findIndex(a =>
            (a.number === targetAyat || a.AyatNumber === targetAyat || a.ayat_number === targetAyat)
          );
          if (index !== -1) {
            setCurrentIndex(index);
          } else {
            setCurrentIndex(0);
          }
        } else {
          setCurrentIndex(0);
        }

        // NEW: Set repeat loop if repeatCount > 1 (works on standalone surah too)
        if (repeatCount > 1) {
          setRepeatState({
            surahStartIndex: 0,
            surahEndIndex: ayahsList.length - 1,
            totalRepeats: repeatCount,
            currentRepeat: 1
          });
          console.log(`🔁 Simple repeat with loop: ${repeatCount} times`);
        }

        if (audioRef.current) {
          audioRef.current.currentTime = 0;
          audioRef.current.play().then(() => setIsPlaying(true)).catch(err => console.error(err));
        }
      }
      // NEW: "repeat_chain" → restart entire chain from first ayat
      else if (action.action === "repeat_chain") {
        console.log("🔁 Repeat Chain: restarting from index 0");
        setCurrentIndex(0);
        if (audioRef.current) {
          audioRef.current.currentTime = 0;
          audioRef.current.play().then(() => setIsPlaying(true)).catch(err => console.error(err));
        }
      }
      // NEW: "repeat_surah_from_chain" → find Nth surah in chain and start from its first ayat (with optional repeatCount)
      else if (action.action === "repeat_surah_from_chain") {
        const surahIndex = action.surahIndex || 0;
        const repeatCount = action.repeatCount || 1;
        console.log("🔁 Repeat surah from chain: surahIndex =", surahIndex, "repeatCount =", repeatCount);

        // Count unique surahs in playlist order to find the Nth one
        const uniqueSurahs = [];
        ayahsList.forEach((a, i) => {
          const sId = a.surahId || a.SurahID || a.surah_id;
          if (!uniqueSurahs.find(s => s.id === Number(sId))) {
            uniqueSurahs.push({ id: Number(sId), firstIndex: i });
          }
        });

        if (surahIndex < uniqueSurahs.length) {
          const startIdx = uniqueSurahs[surahIndex].firstIndex;
          const endIdx = surahIndex + 1 < uniqueSurahs.length
            ? uniqueSurahs[surahIndex + 1].firstIndex - 1
            : ayahsList.length - 1;

          // Set repeat state if repeatCount > 1
          if (repeatCount > 1) {
            setRepeatState({
              surahStartIndex: startIdx,
              surahEndIndex: endIdx,
              totalRepeats: repeatCount,
              currentRepeat: 1
            });
            console.log(`🔁 Repeat loop set: ${repeatCount} times, ayats ${startIdx}-${endIdx}`);
          } else {
            setRepeatState(null);
          }
          setCurrentIndex(startIdx);
        } else {
          setCurrentIndex(0);
        }

        if (audioRef.current) {
          audioRef.current.currentTime = 0;
          audioRef.current.play().then(() => setIsPlaying(true)).catch(err => console.error(err));
        }
      }
      // NEW: "repeat_named_surah" → repeat a surah by name N times
      else if (action.action === "repeat_named_surah") {
        const targetSurahId = action.targetSurahId;
        const repeatCount = action.repeatCount || 1;
        console.log("🔁 Repeat named surah: surahId =", targetSurahId, "repeatCount =", repeatCount);

        let { startIdx, endIdx } = getSurahBoundaries(targetSurahId, ayahsList);

        // Fallback: if surahId fields missing (standalone surah), use entire playlist
        if (startIdx === -1) {
          console.log("ℹ️ SurahId not found in playlist fields, using entire playlist as surah");
          startIdx = 0;
          endIdx = ayahsList.length - 1;
        }

        if (repeatCount > 1) {
          setRepeatState({
            surahStartIndex: startIdx,
            surahEndIndex: endIdx,
            totalRepeats: repeatCount,
            currentRepeat: 1
          });
          console.log(`🔁 Repeat loop set: ${repeatCount} times, ayats ${startIdx}-${endIdx}`);
        } else {
          setRepeatState(null);
        }
        setCurrentIndex(startIdx);

        if (audioRef.current) {
          audioRef.current.currentTime = 0;
          audioRef.current.play().then(() => setIsPlaying(true)).catch(err => console.error(err));
        }
      }
      // NEW: "repeat_current_surah" → repeat currently playing surah N times (works on both chain & standalone)
      else if (action.action === "repeat_current_surah") {
        const repeatCount = action.repeatCount || 1;
        const currentAyahData = ayahsList[currentIndex];
        const currentSurahId = currentAyahData?.surahId || currentAyahData?.SurahID || currentAyahData?.surah_id;
        console.log("🔁 Repeat current surah: surahId =", currentSurahId, "repeatCount =", repeatCount);

        let startIdx, endIdx;

        if (currentSurahId) {
          // Chain mode: find this surah's boundaries
          const bounds = getSurahBoundaries(currentSurahId, ayahsList);
          startIdx = bounds.startIdx;
          endIdx = bounds.endIdx;
        } else {
          // Standalone surah mode: entire playlist is one surah
          console.log("ℹ️ Standalone surah mode — using entire playlist");
          startIdx = 0;
          endIdx = ayahsList.length - 1;
        }

        if (repeatCount > 1) {
          setRepeatState({
            surahStartIndex: startIdx,
            surahEndIndex: endIdx,
            totalRepeats: repeatCount,
            currentRepeat: 1
          });
          console.log(`🔁 Repeat loop set: ${repeatCount} times, ayats ${startIdx}-${endIdx}`);
        } else {
          setRepeatState(null);
        }
        setCurrentIndex(startIdx);

        if (audioRef.current) {
          audioRef.current.currentTime = 0;
          audioRef.current.play().then(() => setIsPlaying(true)).catch(err => console.error(err));
        }
      }
      // NEW: "repeat_current_ayat" -> repeat currently playing ayat N times
      else if (action.action === "repeat_current_ayat") {
        const repeatCount = action.repeatCount || 1;
        console.log(`🔁 Repeat current ayat: index ${currentIndex}, count ${repeatCount}`);
        
        if (repeatCount > 1) {
          setRepeatState({
            surahStartIndex: currentIndex,
            surahEndIndex: currentIndex,
            totalRepeats: repeatCount,
            currentRepeat: 1
          });
        } else {
          setRepeatState(null);
        }

        if (audioRef.current) {
          audioRef.current.currentTime = 0;
          audioRef.current.play().then(() => setIsPlaying(true)).catch(err => console.error(err));
        }
      }
      // NEW: Speed voice commands
      else if (action.action === "set_speed") {
        const newSpeed = action.speed || 1;
        setPlaybackSpeed(newSpeed);
        if (audioRef.current) audioRef.current.playbackRate = newSpeed;
        console.log("⏩ Speed set to:", newSpeed);
      }
      else if (action.action === "speed_up") {
        setPlaybackSpeed(prev => {
          const newSpeed = Math.min(prev + 0.25, 2);
          if (audioRef.current) audioRef.current.playbackRate = newSpeed;
          console.log("⏩ Speed up to:", newSpeed);
          return newSpeed;
        });
      }
      else if (action.action === "speed_down") {
        setPlaybackSpeed(prev => {
          const newSpeed = Math.max(prev - 0.25, 0.5);
          if (audioRef.current) audioRef.current.playbackRate = newSpeed;
          console.log("⏪ Speed down to:", newSpeed);
          return newSpeed;
        });
      }
      else if (action.action === "normal_speed") {
        setPlaybackSpeed(1);
        if (audioRef.current) audioRef.current.playbackRate = 1;
        console.log("▶️ Speed reset to 1x");
      }
      // END NEW: Speed voice commands
      // NEW: Skip/Jump time voice commands
      else if (action.action === "skip_forward") {
        if (audioRef.current) {
          audioRef.current.currentTime = Math.min(audioRef.current.currentTime + action.skipSeconds, audioRef.current.duration || Infinity);
          if (!isPlaying) {
            audioRef.current.play().then(() => setIsPlaying(true)).catch(err => console.error(err));
          }
        }
      }
      else if (action.action === "skip_backward") {
        if (audioRef.current) {
          audioRef.current.currentTime = Math.max(audioRef.current.currentTime - action.skipSeconds, 0);
          if (!isPlaying) {
            audioRef.current.play().then(() => setIsPlaying(true)).catch(err => console.error(err));
          }
        }
      }
      // END NEW: Skip/Jump commands
    };
    window.addEventListener('voice-control', handleVoiceCommand);
    return () => window.removeEventListener('voice-control', handleVoiceCommand);
  }, [handleNext, handlePrev, togglePlay, isPlaying, playbackSpeed, ayahsList, currentIndex, getSurahBoundaries]);

  // Load Data and Auto-Play Check
  useEffect(() => {
    const loadPlayerData = async () => {
      setLoading(true);
      try {
        let response, result;
        const isChain = location.pathname.includes('/chain/');

        if (isChain) {
          response = await fetch(`${API_BASE_URL}/getChainDetails/${id}`);
          result = await response.json();

          // Flexible check for data
          const chainData = result.data || result;
          if (chainData && Array.isArray(chainData)) {
            setAyahsList(chainData);
            setCurrentIndex(0);
          } else if (result.status === "success" && result.data) {
            setAyahsList(result.data);
            setCurrentIndex(0);
          }
        } else {
          response = await fetch(`${API_BASE_URL}/get_Surah_Ayats`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              surah_ID: parseInt(id),
              fromAyat: location.state?.fromAyat || null,
              toAyat: location.state?.toAyat || null,
              reciterid: 1
            })
          });
          result = await response.json();

          if (result.ayats) {
            setAyahsList(result.ayats);
            setCurrentIndex(0); // Reset to start whenever new data is loaded
          }
          if (result.surahInfo) {
            setSurahInfo(result.surahInfo);
          } else if (result.surah_name) {
            setSurahInfo({ NameEnglish: result.surah_name });
          }
        }

        // NEW: Fetch Resume Position (History API)
        // Only resume from saved position if this is NOT a fresh "play" command
        // "play fatiha" → voiceAction="play" → start from beginning
        // "resume" → voiceAction="resume" → continue from saved position
        // Normal navigation (no voiceAction) → continue from saved position
        const contentType = isChain ? 'chain' : 'surah';
        const voiceAction = location.state?.voiceAction;
        const isFreshPlay = voiceAction === 'play';
        let resumePos = 0;

        if (!isFreshPlay) {
          // Only fetch resume position for resume/continue commands or normal navigation
          try {
            const resumeRes = await fetch(`${API_BASE_URL}/resume/${PROFILE_ID}/${contentType}/${id}?range_start=${location.state?.fromAyat || 1}`);
            const resumeData = await resumeRes.json();
            if (resumeData.status === "success" && resumeData.position > 0) {
              resumePos = resumeData.position;
              setCurrentIndex(resumeData.position);
              console.log("📖 Resumed from saved position:", resumePos);
            }
          } catch (e) {
            console.error("Resume fetch failed:", e);
          }
        } else {
          console.log("▶️ Fresh play command — starting from beginning");
        }

        // Track Play now that we have the resume position
        try {
          await fetch(`${API_BASE_URL}/trackPlay`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              profileId: PROFILE_ID,
              content_type: contentType,
              content_id: parseInt(id),
              range_start: location.state?.fromAyat || 1,
              range_end: location.state?.toAyat || null,
              current_position: resumePos,
              voice_mode: 0,
              completed: 0,
              duration_seconds: 0
            })
          });
          console.log("▶️ Surah/Chain Play tracked with position:", resumePos);
        } catch (e) {
          console.error("Track play failed", e);
        }
        // END NEW: Resume Position

        // Auto-play trigger from navigation state
        if (location.state?.autoPlay) {
          setIsPlaying(true);
        }
      } catch (error) {
        console.error("Fetch error:", error);
      } finally {
        setLoading(false);
      }
    };
    loadPlayerData();
  }, [id, location.state, location.pathname]);

  // NEW: History APIs - Auto-save position when Ayat changes
  useEffect(() => {
    if (isPlaying && ayahsList.length > 0) {
      const isChain = location.pathname.includes('/chain/');
      
      const savePosition = async () => {
        try {
          await fetch(`${API_BASE_URL}/updatePlayPosition`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              profileId: PROFILE_ID,
              content_type: isChain ? 'chain' : 'surah',
              content_id: parseInt(id),
              current_position: currentIndex,
            })
          });
          console.log("💾 Position auto-saved:", currentIndex);
        } catch (error) {
          console.error("Error updating position:", error);
        }
      };
      
      savePosition();
    }
  }, [currentIndex, isPlaying, id, location.pathname, ayahsList.length]);

  const currentAyah = ayahsList[currentIndex];

  // Audio URL construction with multiple fallbacks
  const getAudioUrl = () => {
    if (!currentAyah) return "";
    const rawAudio = currentAyah.audio || currentAyah.AudioURL || currentAyah.audio_url || currentAyah.Audio;
    if (!rawAudio) return "";
    if (rawAudio.startsWith('http')) return rawAudio;
    return `${AUDIO_BASE_URL}${rawAudio}`;
  };

  const audioUrl = getAudioUrl();

  // Auto-play handler
  useEffect(() => {
    if (audioRef.current && isPlaying && audioUrl) {
      audioRef.current.playbackRate = playbackSpeed;  // Apply current speed
      audioRef.current.play().catch(err => {
        console.log("Playback blocked or error:", err);
        if (err.name === "NotAllowedError") setIsPlaying(false);
      });
    }
  }, [currentIndex, isPlaying, audioUrl, playbackSpeed]);

  // Cycle speed: 1 → 1.25 → 1.5 → 1.75 → 2 → 1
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
    <div className="flex flex-col items-center justify-center min-h-screen text-green-600 bg-[#0a1a1a]">
      <Loader2 className="animate-spin" size={50} />
      <p className="mt-4 font-bold text-white tracking-widest uppercase">Loading Surah...</p>
    </div>
  );

  if (!ayahsList || ayahsList.length === 0) return (
    <div className="flex flex-col items-center justify-center min-h-screen text-white bg-[#0a1a1a] p-8">
      <div className="w-20 h-20 bg-white/5 rounded-full flex items-center justify-center mb-6">
        <Loader2 className="text-red-500 opacity-50" size={40} />
      </div>
      <h2 className="text-2xl font-black mb-2">No Ayats Found</h2>
      <p className="text-slate-400 text-center max-w-xs mb-8">Hamein is chain ya surah ke liye koi ayats nahi milein. Please check karein ke data database mein mojood hai.</p>
      <button onClick={() => navigate(-1)} className="px-8 py-4 bg-green-600 rounded-2xl font-bold">Back to List</button>
    </div>
  );

  return (
    <div className="w-full max-w-5xl mx-auto p-4 min-h-screen flex flex-col justify-center">
      <div className="bg-[#0a1a1a] rounded-[2.5rem] overflow-hidden shadow-2xl border border-white/10 relative">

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
            onEnded={() => {
              // NEW: Check if we're in repeat mode and reached end of repeating surah
              if (repeatState && currentIndex === repeatState.surahEndIndex) {
                if (repeatState.currentRepeat < repeatState.totalRepeats) {
                  // More repeats needed — go back to start of this surah
                  console.log(`🔁 Repeat ${repeatState.currentRepeat + 1}/${repeatState.totalRepeats}`);
                  setRepeatState(prev => ({
                    ...prev,
                    currentRepeat: prev.currentRepeat + 1
                  }));
                  setCurrentIndex(repeatState.surahStartIndex);
                } else {
                  // All repeats done — clear state and continue chain normally
                  console.log("✅ All repeats done, continuing chain");
                  setRepeatState(null);
                  if (currentIndex < ayahsList.length - 1) handleNext();
                  else setIsPlaying(false);
                }
              } else {
                // Normal flow: next ayat
                if (currentIndex < ayahsList.length - 1) handleNext();
                else setIsPlaying(false);
              }
            }}
          />
        )}

        <div className="p-12 text-center border-b border-white/5">
          <h2 className="text-white text-3xl font-black tracking-tight mb-2">
            {surahInfo?.NameEnglish || currentAyah?.surahName || currentAyah?.SurahName || "Reciting..."}
          </h2>
          <div className="flex items-center justify-center gap-3">
            <span className="h-[1px] w-8 bg-green-500/30"></span>
            <p className="text-green-400 text-sm font-black uppercase tracking-[0.2em]">
              Ayat: {currentAyah?.number || currentAyah?.AyatNumber || (currentIndex + 1)}
            </p>
            <span className="h-[1px] w-8 bg-green-500/30"></span>
          </div>
        </div>

        <div className="px-8 py-20 text-center min-h-[400px] flex flex-col justify-center bg-gradient-to-b from-transparent to-black/20">
          <h1 className="text-5xl md:text-7xl font-arabic text-white mb-12 leading-[1.8] drop-shadow-2xl" style={{ direction: 'rtl' }}>
            {currentAyah?.arabic || currentAyah?.ArabicText || currentAyah?.TextArabic || currentAyah?.text_arabic}
          </h1>
          {/* <p className="text-2xl md:text-3xl text-green-400 font-medium leading-relaxed max-w-3xl mx-auto">
            {currentAyah?.urdu || currentAyah?.TranslationUrdu || currentAyah?.TextUrdu || currentAyah?.translationUrdu || currentAyah?.urduText}
          </p> */}
        </div>

        <div className="p-10 bg-black/40 backdrop-blur-md">
          <div className="max-w-xl mx-auto">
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
                disabled={currentIndex === 0}
              >
                <SkipBack size={45} fill="currentColor" />
              </button>

              <button
                onClick={togglePlay}
                className="w-24 h-24 bg-white text-black rounded-full flex items-center justify-center hover:scale-105 transition-all shadow-[0_0_50px_rgba(255,255,255,0.1)] active:scale-95"
              >
                {isPlaying ? <Pause size={40} fill="black" /> : <Play size={40} fill="black" className="ml-2" />}
              </button>

              <button
                onClick={handleNext}
                className="text-white/20 hover:text-white transition-all disabled:opacity-5 active:scale-90"
                disabled={currentIndex === ayahsList.length - 1}
              >
                <SkipForward size={45} fill="currentColor" />
              </button>
            </div>

            {/* NEW: Repeat Status Badge */}
            {repeatState && (
              <div className="mt-6 flex items-center justify-center">
                <div className="inline-flex items-center gap-2 px-5 py-2.5 bg-green-500/10 border border-green-500/30 rounded-2xl">
                  <span className="text-lg">🔁</span>
                  <span className="text-green-400 font-black text-sm tracking-wide">
                    Repeat {repeatState.currentRepeat} / {repeatState.totalRepeats}
                  </span>
                  <button
                    onClick={() => { setRepeatState(null); console.log("❌ Repeat cancelled"); }}
                    className="ml-2 text-red-400/60 hover:text-red-400 text-xs font-bold transition-all"
                    title="Cancel Repeat"
                  >
                    ✕
                  </button>
                </div>
              </div>
            )}
            {/* END NEW: Repeat Status Badge */}

            {/* Speed Control */}
            <div className="mt-4 flex justify-between items-center">
              <span className="text-[10px] font-black text-white/20 uppercase tracking-[0.3em]">Surah Index: {currentIndex + 1}</span>

              <button
                onClick={cycleSpeed}
                className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-green-400 font-black text-sm tracking-wide transition-all active:scale-95 hover:border-green-500/30"
              >
                {playbackSpeed}x
              </button>

              <span className="text-[10px] font-black text-white/20 uppercase tracking-[0.3em]">Total Ayats: {ayahsList.length}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SurahPlayer;
