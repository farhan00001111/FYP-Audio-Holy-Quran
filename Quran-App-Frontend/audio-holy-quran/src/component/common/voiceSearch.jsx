import React, { useState, useEffect, useRef } from 'react';
import { Mic, ArrowLeft, Trash2, Square, Globe, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const VoiceSearch = ({ isModal, closeModal }) => {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [lang, setLang] = useState('en-US'); // Web Speech ke liye English set karein, Whisper handle kar lega
  const navigate = useNavigate();
  const recognitionRef = useRef(null);

  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = false;
      recognitionRef.current.interimResults = true;
      recognitionRef.current.lang = lang;

      recognitionRef.current.onresult = (event) => {
        const current = Array.from(event.results).map(result => result[0].transcript).join('');
        setTranscript(current);
      };

      recognitionRef.current.onend = () => {
        setIsSpeaking(false);
        if (transcript) processVoiceCommand(transcript);
      };
    }
  }, [lang, transcript]);

  const processVoiceCommand = async (text) => {
    try {
      const response = await fetch("http://127.0.0.1:8000/voice/command", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: text }),
      });
      const data = await response.json();

      if (data.status === "success") {
        handleNavigation(data.token);
      }
    } catch (error) {
      console.error("Voice API Error:", error);
    }
  };

  const handleNavigation = (token) => {
    console.log("Voice Search -> Navigating with Token:", token);

    // NEW: DAILY QURAN VOICE COMMANDS
    if (token.player === "listen_quran") {
      navigate('/daily-quran', { state: { autoPlay: true, startFromBeginning: true } });
      if (isModal) closeModal();
      return;
    }

    if (token.player === "save_quran_progress") {
      window.dispatchEvent(new CustomEvent('voice-daily-save'));
      if (isModal) closeModal();
      return;
    }

    if (token.player === "continue_quran") {
      const fetchDailyProgress = async () => {
        try {
          const res = await fetch(`http://127.0.0.1:8000/daily/quran/1`);
          const data = await res.json();
          if (data.status === "success") {
            navigate('/daily-quran', {
              state: {
                autoPlay: true,
                resumeDaily: true,
                surahId: data.current_surah_id,
                ayatIndex: data.current_ayat_index
              }
            });
          } else {
            navigate('/daily-quran', { state: { autoPlay: true, startFromBeginning: true } });
          }
        } catch (e) {
          console.error("Failed to fetch daily quran progress", e);
          navigate('/daily-quran', { state: { autoPlay: true, startFromBeginning: true } });
        }
      };
      fetchDailyProgress();
      if (isModal) closeModal();
      return;
    }

    // NEW: RESUME RECENT / PLAY LAST PLAYED COMMAND
    const isPlayerPage = window.location.pathname.includes('/surah/') || window.location.pathname.includes('/bayan-player/');
    if (token.player === "resume_recent" || token.player === "play_last_played" || (token.player === "resume" && !isPlayerPage)) {
      const fetchLastPlayed = async () => {
        try {
          let url = `http://127.0.0.1:8000/last_played/1?limit=1`;
          const contentType = token.content_type || token.contentType;
          if (contentType) {
            url += `&content_type=${contentType}`;
          }
          const res = await fetch(url);
          const data = await res.json();
          if (data.status === "success" && data.items && data.items.length > 0) {
            const item = data.items[0];
            const isSurah = item.content_type === "surah";
            const isBayan = item.content_type === "bayan";
            const isChain = item.content_type === "chain";

            if (isSurah) {
              navigate(`/surah/${item.content_id}`, { state: { autoPlay: true, voiceAction: 'resume' } });
            } else if (isBayan) {
              navigate(`/bayan-player/${item.content_id}`, { state: { autoPlay: true, voiceAction: 'resume' } });
            } else if (isChain) {
              navigate(`/surah/chain/${item.content_id}`, { state: { autoPlay: true, voiceAction: 'resume' } });
            }
          } else {
            console.log("No recent history found to resume.");
          }
        } catch (error) {
          console.error("Failed to fetch last played for resume", error);
        }
      };
      fetchLastPlayed();
      if (isModal) closeModal();
      return;
    }

    // 1. QURAN / SURAH
    if (token.type === "surah" && token.surah) {
      navigate(`/surah/${token.surah}`, { state: { autoPlay: true, voiceAction: token.player || 'play' } });
    }
    // 2. BAYAN
    else if (token.type === "bayan") {
      const bId = token.bayanId || token.bayanIndex;
      const targetPlayer = token.isDailyBayan ? 'daily-bayan' : 'bayan-player';
      if (bId) {
        navigate(`/${targetPlayer}/${bId}`, { state: { autoPlay: true } });
      } else if (token.url || token.bayanUrl || token.audioUrl) {
        const audioUrl = token.url || token.bayanUrl || token.audioUrl;
        const title = token.title || token.bayanTitle || "Voice Command Bayan";
        navigate(`/${targetPlayer}/voice-bayan`, {
          state: {
            autoPlay: true,
            voiceAction: token.player || 'play',
            bayanData: {
              BayanID: "voice-bayan",
              Title: title,
              AudioUrl: audioUrl,
              ScholarName: "Dr. Israr Ahmed"
            }
          }
        });
      } else {
        navigate('/bayan');
      }
    }
    // 3. SHOW LISTS
    else if (token.player === "show_list") {
      if (token.type === "surah") navigate('/quran');
      else if (token.type === "bayan") navigate('/bayan');
      else if (token.type === "chain") navigate('/manzil');
    }
    // 4. AUDIO CONTROLS (If already on a player)
    else if (token.player) {
      const action = token.player === "pause" ? "stop" : (token.player === "resume" ? "play" : token.player);
      window.dispatchEvent(new CustomEvent('voice-control', { detail: action }));
    }

    if (isModal) closeModal();
  };

  const startListening = () => {
    if (recognitionRef.current && !isSpeaking) {
      setTranscript("");
      setIsSpeaking(true);
      recognitionRef.current.start();
    }
  };

  const stopListening = () => {
    if (recognitionRef.current && isSpeaking) {
      recognitionRef.current.stop();
      setIsSpeaking(false);
    }
  };

  return (
    <div className={`flex flex-col items-center justify-between py-8 px-6 bg-white rounded-[2.5rem] shadow-2xl border border-slate-100 ${isModal ? 'h-auto' : 'h-full min-h-[500px]'}`}>
      <div className="text-center mb-8">
        <h2 className="text-3xl font-black text-slate-800 tracking-tight">Voice Control</h2>
        <p className="text-slate-400 text-xs font-bold mt-2 uppercase tracking-widest">Say 'Play Surah Rahman' or 'Pause'</p>
      </div>

      <div className="w-full max-w-md min-h-[100px] p-6 bg-slate-50 rounded-[2rem] border-2 border-dashed border-slate-200 flex items-center justify-center text-center mb-8">
        <p className="text-xl font-bold text-slate-700 italic">
          {transcript ? `"${transcript}"` : "Listening for commands..."}
        </p>
      </div>

      <div className="relative flex items-center justify-center h-40 w-full mb-8">
        {isSpeaking && <div className="absolute w-32 h-32 bg-green-500/20 rounded-full animate-ping"></div>}
        <button
          onClick={isSpeaking ? stopListening : startListening}
          className={`relative z-10 p-10 rounded-full transition-all shadow-2xl ${isSpeaking ? 'bg-red-600' : 'bg-green-600'}`}
        >
          <Mic size={45} color="white" />
        </button>
      </div>

      <button onClick={isModal ? closeModal : () => navigate(-1)} className="text-slate-400 font-bold hover:text-slate-800">
        CANCEL
      </button>
    </div>
  );
};

export default VoiceSearch;