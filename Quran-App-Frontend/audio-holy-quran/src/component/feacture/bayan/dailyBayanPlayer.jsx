import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Play, Pause, SkipBack, SkipForward, Volume2, VolumeX, Loader2, Mic, ArrowLeft } from 'lucide-react';
import { useNavigate, useParams, useLocation } from 'react-router-dom';

const DailyBayanPlayer = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const location = useLocation();
  const audioRef = useRef(null);

  const [bayan, setBayan] = useState(null);
  const [allBayans, setAllBayans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [playbackSpeed, setPlaybackSpeed] = useState(1);  // Speed: 1x, 1.25x, 1.5x, 1.75x, 2x

  const API_BASE_URL = "http://127.0.0.1:8000";

  const formatTime = (time) => {
    if (!time || isNaN(time)) return "0:00";
    const minutes = Math.floor(time / 60);
    const seconds = Math.floor(time % 60);
    return `${minutes}:${seconds < 10 ? '0' : ''}${seconds}`;
  };

  const togglePlay = useCallback(() => {
    if (!audioRef.current) return;
    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      audioRef.current.play()
        .then(() => setIsPlaying(true))
        .catch(e => console.error("Playback failed:", e));
    }
  }, [isPlaying]);

  const handleNext = useCallback(() => {
    const currentId = isNaN(Number(id)) ? id : Number(id);
    const currentIndex = allBayans.findIndex(b => b.BayanID === currentId || Number(b.BayanID) === currentId);
    if (currentIndex !== -1 && currentIndex < allBayans.length - 1) {
      navigate(`/daily-bayan/${allBayans[currentIndex + 1].BayanID}`, { state: { autoPlay: true } });
    }
  }, [id, allBayans, navigate]);

  const handlePrevious = useCallback(() => {
    const currentId = isNaN(Number(id)) ? id : Number(id);
    const currentIndex = allBayans.findIndex(b => b.BayanID === currentId || Number(b.BayanID) === currentId);
    if (currentIndex !== -1 && currentIndex > 0) {
      navigate(`/daily-bayan/${allBayans[currentIndex - 1].BayanID}`, { state: { autoPlay: true } });
    }
  }, [id, allBayans, navigate]);

  // 1. Fetch Data
  useEffect(() => {
    const fetchBayanData = async () => {
      setLoading(true);
      
      let currentBayan = null;
      if (location.state?.bayanData) {
        currentBayan = location.state.bayanData;
        setBayan(currentBayan);
        if (location.state?.autoPlay) {
          setIsPlaying(true);
        }
      }

      try {
        const response = await fetch(`${API_BASE_URL}/AllBayan`);
        const result = await response.json();
        const list = result.Bayans || [];
        
        if (!currentBayan) {
          const currentId = isNaN(Number(id)) ? id : Number(id);
          currentBayan = list.find(b => b.BayanID === currentId || Number(b.BayanID) === currentId);
          setBayan(currentBayan);
          if (location.state?.autoPlay) {
            setIsPlaying(true);
          }
        }

        if (currentBayan && currentBayan.SurahName) {
          // Filter by SurahName so that playlist only contains bayans of the same Surah
          const filtered = list.filter(b => b.SurahName === currentBayan.SurahName);
          setAllBayans(filtered);
          setBayan(currentBayan);
        } else {
          setAllBayans(list);
        }
      } catch (error) { 
        console.error("Fetch error:", error); 
      } finally { 
        setLoading(false); 
      }
    };
    fetchBayanData();
  }, [id, location.state]);

  // 2. CRITICAL AUTOPLAY FIX: Jab audio load ho jaye aur isPlaying true ho
  useEffect(() => {
    if (!loading && audioRef.current && isPlaying) {
      audioRef.current.playbackRate = playbackSpeed;  // Apply current speed
      const playPromise = audioRef.current.play();
      if (playPromise !== undefined) {
        playPromise
          .then(() => {
            console.log("Daily Bayan Autoplay started successfully");
          })
          .catch(error => {
            console.log("Daily Bayan Autoplay blocked by browser. User interaction needed.");
            setIsPlaying(false);
          });
      }
    }
  }, [loading, bayan, isPlaying, playbackSpeed]);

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

  // 3. Voice Control Listener
  useEffect(() => {
    const handleVoiceCommand = (e) => {
      const action = e.detail;
      const cmd = typeof action === 'string' ? action : action.action;

      if (cmd === "play") togglePlay();
      else if (cmd === "pause" || cmd === "stop") { audioRef.current?.pause(); setIsPlaying(false); }
      else if (cmd === "next") handleNext();
      else if (cmd === "previous") handlePrevious();
      else if (cmd === "repeat") {
        if (audioRef.current) {
          audioRef.current.currentTime = 0;
          audioRef.current.play().then(() => setIsPlaying(true)).catch(err => console.error(err));
        }
      }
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
      else if (cmd === "skip_forward") {
        if (audioRef.current) {
          const skipSec = action.skipSeconds || (action.skipMinutes ? action.skipMinutes * 60 : 10);
          audioRef.current.currentTime = Math.min(audioRef.current.currentTime + skipSec, duration);
          if (!isPlaying) {
            audioRef.current.play().then(() => setIsPlaying(true)).catch(err => console.error(err));
          }
        }
      }
      else if (cmd === "skip_backward") {
        if (audioRef.current) {
          const skipSec = action.skipSeconds || (action.skipMinutes ? action.skipMinutes * 60 : 10);
          audioRef.current.currentTime = Math.max(audioRef.current.currentTime - skipSec, 0);
          if (!isPlaying) {
            audioRef.current.play().then(() => setIsPlaying(true)).catch(err => console.error(err));
          }
        }
      }
    };
    window.addEventListener('voice-control', handleVoiceCommand);
    return () => window.removeEventListener('voice-control', handleVoiceCommand);
  }, [togglePlay, handleNext, handlePrevious, playbackSpeed, duration, isPlaying]);

  useEffect(() => {
    if (audioRef.current) audioRef.current.volume = isMuted ? 0 : volume;
  }, [volume, isMuted]);

  const getCorrectAudioUrl = () => {
    if (!bayan?.AudioUrl) return "";
    return bayan.AudioUrl.replace(/http:\/\/192\.168\.[0-9]+\.[0-9]+:8000/, API_BASE_URL);
  };

  if (loading) return (
    <div className="flex flex-col h-screen items-center justify-center text-green-500 bg-slate-950">
      <Loader2 className="animate-spin" size={50} />
      <p className="mt-4 font-black uppercase tracking-widest text-white">Preparing Daily Bayan...</p>
    </div>
  );

  return (
    <div className="w-full max-w-5xl mx-auto p-4 md:p-10 min-h-screen flex flex-col justify-center">
      <div className="bg-[#071313] rounded-[3.5rem] shadow-[0_20px_50px_rgba(0,0,0,0.5)] p-8 relative border border-white/10">
        
        {/* Back Button */}
        <button
          onClick={() => navigate(-1)}
          className="absolute top-8 left-8 p-3 bg-green-500 hover:bg-green-600 rounded-full text-[#071313] hover:scale-105 active:scale-95 shadow-lg shadow-green-500/20 transition-all z-10 flex items-center justify-center cursor-pointer"
        >
          <ArrowLeft size={24} strokeWidth={2.5} />
        </button>

        <audio
          ref={audioRef}
          src={getCorrectAudioUrl()}
          onTimeUpdate={() => {
            setCurrentTime(audioRef.current.currentTime);
            setProgress((audioRef.current.currentTime / audioRef.current.duration) * 100);
          }}
          onLoadedMetadata={() => {
            setDuration(audioRef.current.duration);
          }}
          onEnded={handleNext}
        />

        <div className="flex flex-col items-center py-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-green-500/10 border border-green-500/20 rounded-full mb-6">
            <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span>
            <span className="text-[10px] font-black text-green-400 uppercase tracking-widest">Daily Bayan Mode</span>
          </div>

          <div className="w-48 h-48 bg-white/5 rounded-[3rem] flex items-center justify-center mb-8 border border-white/10 shadow-inner">
            <Mic size={60} className="text-green-400" />
          </div>
          <h2 className="text-3xl font-black text-white text-center leading-tight">{bayan?.Title}</h2>
          <p className="text-green-400 font-bold mt-3 tracking-widest uppercase text-sm italic">{bayan?.ScholarName || "Dr. Israr Ahmed"}</p>
        </div>

        <div className="flex justify-between text-white/50 text-xs mb-2 font-bold px-2">
          <span>{formatTime(currentTime)}</span>
          <span>{formatTime(duration)}</span>
        </div>

        {/* Clickable Progress Bar - click anywhere to seek */}
        <div className="w-full bg-white/10 h-2 rounded-full mb-10 overflow-hidden cursor-pointer group"
          onClick={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const pct = x / rect.width;
            if (audioRef.current && duration) {
              audioRef.current.currentTime = pct * duration;
              if (!isPlaying) {
                audioRef.current.play().then(() => setIsPlaying(true)).catch(err => console.error(err));
              }
            }
          }}
        >
          <div className="bg-green-500 h-full rounded-full transition-all duration-300 pointer-events-none" style={{ width: `${progress}%` }}></div>
        </div>

        <div className="flex items-center justify-between pb-6">
          <button onClick={() => setIsMuted(!isMuted)} className="text-white/30 hover:text-white transition-all">
            {isMuted || volume === 0 ? <VolumeX size={24} /> : <Volume2 size={24} />}
          </button>

          <div className="flex items-center gap-10">
            <button 
              onClick={handlePrevious} 
              className="text-white/30 hover:text-white transition-all disabled:opacity-10"
              disabled={allBayans.findIndex(b => b.BayanID === bayan?.BayanID) === 0}
            >
              <SkipBack size={38} fill="currentColor" />
            </button>
            <button onClick={togglePlay} className="w-24 h-24 bg-white rounded-full flex items-center justify-center shadow-xl hover:scale-105 active:scale-95 transition-all">
              {isPlaying ? <Pause size={35} className="text-[#071313]" fill="currentColor" /> : <Play size={35} className="text-[#071313] ml-2" fill="currentColor" />}
            </button>
            <button 
              onClick={handleNext} 
              className="text-white/30 hover:text-white transition-all disabled:opacity-10"
              disabled={allBayans.findIndex(b => b.BayanID === bayan?.BayanID) === allBayans.length - 1}
            >
              <SkipForward size={38} fill="currentColor" />
            </button>
          </div>

          <div className="w-24 hidden md:block">
            <input type="range" min="0" max="1" step="0.1" value={volume} onChange={(e) => setVolume(parseFloat(e.target.value))} className="w-full accent-green-500 h-1" />
          </div>

          {/* Speed Control Button - cycles through 1x, 1.25x, 1.5x, 1.75x, 2x */}
          <button 
            onClick={cycleSpeed}
            className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/10 text-green-400 font-black text-sm tracking-wide transition-all active:scale-95 hover:border-green-500/30"
          >
            {playbackSpeed}x
          </button>
        </div>
      </div>
    </div>
  );
};

export default DailyBayanPlayer;
