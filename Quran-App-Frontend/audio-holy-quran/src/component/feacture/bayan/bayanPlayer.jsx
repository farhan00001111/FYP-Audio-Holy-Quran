import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Play, Pause, SkipBack, SkipForward, Volume2, VolumeX, Loader2, Mic } from 'lucide-react';
import { useNavigate, useParams, useLocation } from 'react-router-dom';

const BayanPlayer = () => {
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
  const PROFILE_ID = 1; // Used for bookmarks and history
  const resumeAttempted = useRef(false);

  const formatTime = (time) => {
    if (!time) return "0:00";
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
    const currentIndex = allBayans.findIndex(b => b.BayanID === parseInt(id));
    if (currentIndex < allBayans.length - 1) {
      navigate(`/bayan-player/${allBayans[currentIndex + 1].BayanID}`, { state: { autoPlay: true } });
    }
  }, [id, allBayans, navigate]);

  const handlePrevious = useCallback(() => {
    const currentIndex = allBayans.findIndex(b => b.BayanID === parseInt(id));
    if (currentIndex > 0) {
      navigate(`/bayan-player/${allBayans[currentIndex - 1].BayanID}`, { state: { autoPlay: true } });
    }
  }, [id, allBayans, navigate]);

  // 1. Fetch Data
  useEffect(() => {
    const fetchBayanData = async () => {
      setLoading(true);

      // Agar direct bayan data aaya hai (e.g. from voice command)
      if (location.state?.bayanData) {
        setBayan(location.state.bayanData);
        setLoading(false);
        if (location.state?.autoPlay) {
          setIsPlaying(true);
        }
      }

      try {
        const response = await fetch(`${API_BASE_URL}/AllBayan`);
        const result = await response.json();
        const list = result.Bayans || [];
        setAllBayans(list);

        // Agar bayan pehle se set nahi hua state se
        if (!location.state?.bayanData) {
          const currentBayan = list.find(b => b.BayanID === parseInt(id));
          setBayan(currentBayan);

          if (location.state?.autoPlay) {
            setIsPlaying(true);
          }
        }
      } catch (error) { console.error("Fetch error:", error); }
      finally { setLoading(false); }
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
            console.log("Autoplay started successfully");
          })
          .catch(error => {
            console.log("Autoplay blocked by browser. User interaction needed.");
            setIsPlaying(false);
          });
      }
    }
  }, [loading, bayan, isPlaying, playbackSpeed]);

  // (The trackPlay effect was moved inside onLoadedMetadata to prevent race conditions with resume)

  // NEW: History APIs - Auto-save position every 5 seconds while playing
  useEffect(() => {
    let intervalId;
    if (isPlaying && bayan?.BayanID && !isNaN(Number(bayan.BayanID))) {
      intervalId = setInterval(async () => {
        if (audioRef.current) {
          try {
            await fetch(`${API_BASE_URL}/updatePlayPosition`, {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                profileId: PROFILE_ID,
                content_type: 'bayan',
                content_id: Number(bayan.BayanID),
                current_position: Math.floor(audioRef.current.currentTime),
              })
            });
            console.log("💾 Bayan position auto-saved:", Math.floor(audioRef.current.currentTime));
          } catch (error) {
            console.error("Error updating position:", error);
          }
        }
      }, 5000);
    }
    return () => clearInterval(intervalId);
  }, [isPlaying, bayan?.BayanID]);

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
      if (action === "play") togglePlay();
      else if (action === "pause") { audioRef.current?.pause(); setIsPlaying(false); }
      else if (action === "next") handleNext();
      else if (action === "previous") handlePrevious();
      else if (action === "repeat") {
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
      }
      else if (action.action === "speed_up") {
        setPlaybackSpeed(prev => {
          const newSpeed = Math.min(prev + 0.25, 2);
          if (audioRef.current) audioRef.current.playbackRate = newSpeed;
          return newSpeed;
        });
      }
      else if (action.action === "speed_down") {
        setPlaybackSpeed(prev => {
          const newSpeed = Math.max(prev - 0.25, 0.5);
          if (audioRef.current) audioRef.current.playbackRate = newSpeed;
          return newSpeed;
        });
      }
      else if (action.action === "normal_speed") {
        setPlaybackSpeed(1);
        if (audioRef.current) audioRef.current.playbackRate = 1;
      }
      // END NEW: Speed voice commands
      // NEW: Skip/Jump time voice commands
      else if (action.action === "skip_forward") {
        if (audioRef.current) {
          audioRef.current.currentTime = Math.min(audioRef.current.currentTime + action.skipSeconds, duration);
          if (!isPlaying) {
            audioRef.current.play().then(() => setIsPlaying(true)).catch(err => console.error(err));
          }
          console.log("⏩ Skipped forward:", action.skipSeconds, "seconds");
        }
      }
      else if (action.action === "skip_backward") {
        if (audioRef.current) {
          audioRef.current.currentTime = Math.max(audioRef.current.currentTime - action.skipSeconds, 0);
          if (!isPlaying) {
            audioRef.current.play().then(() => setIsPlaying(true)).catch(err => console.error(err));
          }
          console.log("⏪ Skipped backward:", action.skipSeconds, "seconds");
        }
      }
      // END NEW: Skip/Jump commands
    };
    window.addEventListener('voice-control', handleVoiceCommand);
    return () => window.removeEventListener('voice-control', handleVoiceCommand);
  }, [togglePlay, handleNext, handlePrevious, playbackSpeed]);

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
      <p className="mt-4 font-black uppercase tracking-widest">Loading Bayan...</p>
    </div>
  );

  return (
    <div className="w-full max-w-5xl mx-auto p-4 md:p-10">
      <div className="bg-[#064e3b] rounded-[3.5rem] shadow-2xl p-8 relative border border-white/10">
        <audio
          ref={audioRef}
          src={getCorrectAudioUrl()}
          onTimeUpdate={() => {
            setCurrentTime(audioRef.current.currentTime);
            setProgress((audioRef.current.currentTime / audioRef.current.duration) * 100);
          }}
          onLoadedMetadata={() => {
            setDuration(audioRef.current.duration);
            // NEW: Fetch and apply Resume position
            if (!resumeAttempted.current && bayan?.BayanID && !isNaN(Number(bayan.BayanID))) {
              resumeAttempted.current = true;
              const voiceAction = location.state?.voiceAction;
              const isFreshPlay = voiceAction === 'play';

              if (!isFreshPlay) {
                fetch(`${API_BASE_URL}/resume/${PROFILE_ID}/bayan/${Number(bayan.BayanID)}`)
                  .then(res => res.json())
                  .then(data => {
                    let resumePos = 0;
                    if (data.status === "success" && data.position > 0) {
                      audioRef.current.currentTime = data.position;
                      resumePos = data.position;
                      console.log("📖 Resumed from:", data.position);
                    }

                    // Track Play now that we have the resume position
                    fetch(`${API_BASE_URL}/trackPlay`, {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({
                        profileId: PROFILE_ID,
                        content_type: 'bayan',
                        content_id: Number(bayan.BayanID),
                        current_position: Math.floor(resumePos),
                        voice_mode: 0,
                        completed: 0,
                        duration_seconds: Math.floor(audioRef.current.duration)
                      })
                    }).catch(e => console.error("Track play failed", e));
                  })
                  .catch(e => console.error("Resume error", e));
              } else {
                console.log("▶️ Fresh play command for Bayan — starting from beginning");
                // Track Play at 0 since it is a fresh play
                fetch(`${API_BASE_URL}/trackPlay`, {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({
                    profileId: PROFILE_ID,
                    content_type: 'bayan',
                    content_id: Number(bayan.BayanID),
                    current_position: 0,
                    voice_mode: 0,
                    completed: 0,
                    duration_seconds: Math.floor(audioRef.current.duration)
                  })
                }).catch(e => console.error("Track play failed", e));
              }
            }
          }}
          onEnded={handleNext}
        />

        <div className="flex flex-col items-center py-10">
          <div className="w-48 h-48 bg-white/5 rounded-[3rem] flex items-center justify-center mb-8 border border-white/10 shadow-inner">
            <Mic size={60} className="text-green-400" />
          </div>
          <h2 className="text-3xl font-black text-white text-center leading-tight">{bayan?.Title}</h2>
          <p className="text-green-400 font-bold mt-3 tracking-widest uppercase text-sm italic">{bayan?.ScholarName}</p>
        </div>

        <div className="flex justify-between text-white/50 text-xs mb-2 font-bold px-2">
          <span>{formatTime(currentTime)}</span>
          <span>{formatTime(duration)}</span>
        </div>
        {/* NEW: Clickable Progress Bar - click anywhere to seek */}
        <div className="w-full bg-white/10 h-2 rounded-full mb-10 overflow-hidden cursor-pointer"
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
        {/* END NEW: Clickable Progress Bar */}

        <div className="flex items-center justify-between pb-6">
          <button onClick={() => setIsMuted(!isMuted)} className="text-white/30 hover:text-white transition-all">
            {isMuted || volume === 0 ? <VolumeX size={24} /> : <Volume2 size={24} />}
          </button>

          <div className="flex items-center gap-10">
            <button onClick={handlePrevious} className="text-white/30 hover:text-white transition-all"><SkipBack size={38} fill="currentColor" /></button>
            <button onClick={togglePlay} className="w-24 h-24 bg-white rounded-full flex items-center justify-center shadow-xl hover:scale-105 active:scale-95 transition-all">
              {isPlaying ? <Pause size={35} className="text-[#064e3b]" fill="currentColor" /> : <Play size={35} className="text-[#064e3b] ml-2" fill="currentColor" />}
            </button>
            <button onClick={handleNext} className="text-white/30 hover:text-white transition-all"><SkipForward size={38} fill="currentColor" /></button>
          </div>

          <div className="w-24 hidden md:block">
            <input type="range" min="0" max="1" step="0.1" value={volume} onChange={(e) => setVolume(parseFloat(e.target.value))} className="w-full accent-green-500 h-1" />
          </div>

          {/* NEW: Speed Control Button - cycles through 1x, 1.25x, 1.5x, 1.75x, 2x */}
          <button
            onClick={cycleSpeed}
            className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/10 text-green-400 font-black text-sm tracking-wide transition-all active:scale-95 hover:border-green-500/30"
          >
            {playbackSpeed}x
          </button>
          {/* END NEW: Speed Control Button */}
        </div>
      </div>
    </div>
  );
};

export default BayanPlayer;