import React, { useEffect, useState, useRef } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Home, Book, Zap, Bookmark, Settings, User, Sun, Moon, Mic, LogOut, Link as LinkIcon, ArrowLeft } from 'lucide-react';

const Layout = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem('theme') === 'dark');
  const [user] = useState(() => JSON.parse(localStorage.getItem('user')) || { name: 'Farhan Rajpoot' });
  const [isListening, setIsListening] = useState(false);
  const [bayanList, setBayanList] = useState([]);
  const [chainList, setChainList] = useState([]);
  const [surahList, setSurahList] = useState([]);
  const recognitionRef = useRef(null);
  const userId = user?.id || 1;
  var namazid =0;

  const handleLogout = () => {
    localStorage.clear();
    window.location.href = '/login';
  };

  useEffect(() => {
    const loadGlobalData = async () => {
      try {
        const surahRes = await fetch("http://127.0.0.1:8000/Surah");
        const surahData = await surahRes.json();
        setSurahList(surahData.list || []);
      } catch (err) { console.error("Surah Fetch Error:", err); }

      try {
        const bayanRes = await fetch("http://127.0.0.1:8000/AllBayan");
        const bayanData = await bayanRes.json();
        setBayanList(bayanData.Bayans || []);
      } catch (err) { console.error("Bayan Fetch Error:", err); }

      try {
        const chainRes = await fetch(`http://127.0.0.1:8000/getChains/${userId}`);
        const chainData = await chainRes.json();
        if (chainData.chains) setChainList(chainData.chains);
      } catch (err) { console.error("Chain Fetch Error:", err); }
    };
    loadGlobalData();
    window.addEventListener('chain-updated', loadGlobalData);
    return () => window.removeEventListener('chain-updated', loadGlobalData);
  }, [user, userId]);

  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.lang = 'en-US';
      recognition.interimResults = false;

      recognition.onresult = (event) => {
        const transcript = event.results[event.results.length - 1][0].transcript.toLowerCase().trim();
        console.log("Voice Command Captured:", transcript);
        handleVoiceAPI(transcript);
      };
      recognition.onerror = (e) => console.error("Speech Error:", e.error);
      recognition.onend = () => { if (isListening) recognition.start(); };
      recognitionRef.current = recognition;
    }
  }, [isListening]);

  useEffect(() => {
    const handleVoiceBookmarkSurah = async (e) => {
      const detail = e.detail;
      if (!detail || surahList.length === 0) return;

      let spokenName = typeof detail === 'string' ? detail : detail.surahName;
      let fromAyat = typeof detail === 'object' ? detail.fromAyat : null;
      let toAyat = typeof detail === 'object' ? detail.toAyat : null;
      let customTitle = typeof detail === 'object' ? detail.customTitle : null;

      if (!spokenName) return;

      const foundSurah = surahList.find(s => {
        const cleanName = s.NameEnglish.toLowerCase().replace(/al-/g, "").replace(/an-/g, "").replace(/'/g, "").trim();
        const searchName = spokenName.toLowerCase().trim();
        return cleanName.includes(searchName) || searchName.includes(cleanName);
      });

      if (foundSurah) {
        const sId = Number(foundSurah.surahNumber);
        const startAyat = fromAyat ? fromAyat : 1;
        const endAyat = toAyat ? toAyat : (foundSurah.TotalAyat || foundSurah.totalayats || foundSurah.totalAyats || 7);
        const title = customTitle ? customTitle : foundSurah.NameEnglish;

        try {
          const res = await fetch("http://127.0.0.1:8000/surahBookmark", {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              profileid: userId,
              surahid: foundSurah.surahNumber,
              reciterid: 1,
              startayat: startAyat,
              endayat: endAyat,
              title: title
            })
          });
          const result = await res.json();
          if (result.already_exists) {
            alert(result.message);
          } else {
            alert(`Voice Bookmark Saved: ${title}`);
            window.dispatchEvent(new CustomEvent('bookmarks-updated'));
          }
        } catch (error) {
          console.error("Voice bookmark surah save error:", error);
        }
      } else {
        console.log("Surah not found for spoken name:", spokenName);
      }
    };

    window.addEventListener('voice-bookmark-surah', handleVoiceBookmarkSurah);
    return () => window.removeEventListener('voice-bookmark-surah', handleVoiceBookmarkSurah);
  }, [surahList, userId]);

  useEffect(() => {
    const handleVoiceBookmarkBayan = async (e) => {
      const spokenText = e.detail;
      if (!spokenText || bayanList.length === 0) return;

      let targetBayan = null;
      let searchQuery = spokenText.trim().toLowerCase();

      // Normalize common spelling mistakes helper
      const normalizeName = (str) => {
        if (!str) return "";
        return str.toLowerCase()
          .replace(/\bfatihah\b/gi, "fatiha")
          .replace(/\bfatiah\b/gi, "fatiha")
          .replace(/\bfatiha\b/gi, "fatiha")
          .replace(/\bbakra\b/gi, "baqarah")
          .replace(/\bbaqra\b/gi, "baqarah");
      };

      // Clean common words like "surah"
      searchQuery = searchQuery.replace(/\bsurah\b/gi, "").trim();

      // Extract search query for Surah match by stripping ayat/aayat and numbers
      let surahSearchQuery = searchQuery
        .replace(/(?:ayat|aayat)\s*\d+/gi, "")
        .replace(/\b\d+\b/g, "")
        .trim();

      surahSearchQuery = normalizeName(surahSearchQuery);

      // Let's first try to find a matching Surah name in surahList
      let matchedSurahNumber = null;
      if (surahList && surahList.length > 0) {
        const foundSurah = surahList.find(s => {
          const cleanName = normalizeName(
            s.NameEnglish.toLowerCase()
              .replace(/\s*\(.*\)/g, "") // Remove parentheses like (The Opening)
              .replace(/al-/g, "")
              .replace(/an-/g, "")
              .replace(/'/g, "")
              .trim()
          );
          return cleanName.includes(surahSearchQuery) || surahSearchQuery.includes(cleanName);
        });
        if (foundSurah) {
          matchedSurahNumber = Number(foundSurah.surahNumber);
        }
      }

      console.log("handleVoiceBookmarkBayan -> Matched Surah Number:", matchedSurahNumber, "SurahQuery:", surahSearchQuery);

      // Now filter the bayanList
      let candidates = [];
      if (matchedSurahNumber !== null) {
        // If we matched a Surah, find bayans for that Surah by comparing SurahName or matching title
        candidates = bayanList.filter(b => {
          if (b.SurahName) {
            const cleanSurahName = normalizeName(
              b.SurahName.toLowerCase()
                .replace(/\s*\(.*\)/g, "")
                .replace(/al-/g, "")
                .replace(/an-/g, "")
                .replace(/'/g, "")
                .trim()
            );
            const surahNameFromList = normalizeName(
              surahList.find(s => Number(s.surahNumber) === matchedSurahNumber)?.NameEnglish.toLowerCase()
                .replace(/\s*\(.*\)/g, "")
                .replace(/al-/g, "")
                .replace(/an-/g, "")
                .replace(/'/g, "")
                .trim()
            );
            if (cleanSurahName === surahNameFromList) return true;
          }
          const cleanTitle = b.Title ? normalizeName(b.Title.toLowerCase().replace(/al-/g, "").replace(/an-/g, "").replace(/'/g, "").trim()) : "";
          const surahNameFromList = normalizeName(
            surahList.find(s => Number(s.surahNumber) === matchedSurahNumber)?.NameEnglish.toLowerCase()
              .replace(/\s*\(.*\)/g, "")
              .replace(/al-/g, "")
              .replace(/an-/g, "")
              .replace(/'/g, "")
              .trim()
          );
          return cleanTitle.includes(surahNameFromList) || surahNameFromList.includes(cleanTitle);
        });
      }

      // If no candidates matched via Surah mapping, fallback to title search directly
      if (candidates.length === 0) {
        candidates = bayanList.filter(b =>
          b.Title && (normalizeName(b.Title).includes(surahSearchQuery) || surahSearchQuery.includes(normalizeName(b.Title)))
        );
      }

      // Sort candidates so that those whose Title contains the searchQuery (or matches it closely) come first
      candidates.sort((a, b) => {
        const cleanA = a.Title ? normalizeName(a.Title.toLowerCase().replace(/al-/g, "").replace(/an-/g, "").replace(/'/g, "").trim()) : "";
        const cleanB = b.Title ? normalizeName(b.Title.toLowerCase().replace(/al-/g, "").replace(/an-/g, "").replace(/'/g, "").trim()) : "";

        const aMatches = cleanA.includes(surahSearchQuery) || surahSearchQuery.includes(cleanA);
        const bMatches = cleanB.includes(surahSearchQuery) || surahSearchQuery.includes(cleanB);

        if (aMatches && !bMatches) return -1;
        if (!aMatches && bMatches) return 1;
        return 0;
      });

      // Check if user specified an ayat number in spokenText (handling both ayat and aayat)
      let spokenAyat = null;
      const ayatMatch = spokenText.match(/(?:ayat|aayat)\s*(\d+)/i);
      if (ayatMatch) {
        spokenAyat = parseInt(ayatMatch[1], 10);
      }

      console.log("handleVoiceBookmarkBayan -> Candidates count:", candidates.length, "Spoken Ayat:", spokenAyat);

      if (candidates.length > 0) {
        if (spokenAyat !== null) {
          // Find the candidate whose ayat range covers the spoken ayat
          const matchedBayan = candidates.find(b => {
            const start = b.StartAyatID !== null && b.StartAyatID !== undefined ? Number(b.StartAyatID) : null;
            const end = b.EndAyatID !== null && b.EndAyatID !== undefined ? Number(b.EndAyatID) : null;
            if (start !== null && end !== null) {
              return spokenAyat >= start && spokenAyat <= end;
            }
            return false;
          });
          if (matchedBayan) {
            targetBayan = matchedBayan;
          }
        }

        if (!targetBayan) {
          // If no specific ayat matched or specified, default to index or first candidate
          let targetIndex = null;
          const indexMatch = spokenText.match(/(\d+)$/);
          if (indexMatch) {
            const num = parseInt(indexMatch[1], 10);
            if (num !== spokenAyat) {
              targetIndex = num;
            }
          }

          if (targetIndex !== null && targetIndex > 0 && targetIndex <= candidates.length) {
            targetBayan = candidates[targetIndex - 1];
          } else {
            targetBayan = candidates[0];
          }
        }
      }

      console.log("Selected Target Bayan:", targetBayan?.Title);

      if (targetBayan) {
        const bId = Number(targetBayan.BayanID);
        try {
          const res = await fetch("http://127.0.0.1:8000/AddbayanBookmark", {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              profileid: userId,
              bayanid: bId
            })
          });
          const result = await res.json();
          if (result.message && result.message.includes("already Bookmarked")) {
            alert(result.message);
          } else {
            alert(`Voice Bookmark Saved: ${targetBayan.Title}`);
            window.dispatchEvent(new CustomEvent('bookmarks-updated'));
          }
        } catch (error) {
          console.error("Voice bookmark bayan save error:", error);
        }
      } else {
        alert(`Bayan not found for: ${spokenText}`);
      }
    };

    window.addEventListener('voice-bookmark-bayan', handleVoiceBookmarkBayan);
    return () => window.removeEventListener('voice-bookmark-bayan', handleVoiceBookmarkBayan);
  }, [bayanList, surahList, userId]);

  const handleVoiceAPI = async (text) => {
    const cleanText = text.toLowerCase().trim();

    // --- HARDCODED FRONTEND COMMANDS (Immediate Navigation) ---
    if (cleanText.includes("open surah list") || cleanText.includes("surah list") || cleanText.includes("list of surah")) {
      navigate('/quran');
      return;
    }
    if (cleanText.includes("open bayan list") || cleanText.includes("bayan list") || cleanText.includes("list of bayan")) {
      navigate('/bayan');
      return;
    }
    if (cleanText.includes("open bookmarks") || cleanText.includes("show bookmarks") || cleanText.includes("nishan list")) {
      navigate('/bookmarks');
      return;
    }
    if (cleanText.includes("go home") || cleanText.includes("open dashboard") || cleanText.includes("main screen")) {
      navigate('/dashboard');
      return;
    }
    if (cleanText.includes("open profile") || cleanText.includes("my profile")) {
      navigate('/profile');
      return;
    }
    // --------------------------------------------------------

    try {
      const response = await fetch("http://127.0.0.1:8000/voice/command", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: text }),
      });
      const data = await response.json();
      if (data.status === "success") {
        executeTokenAction(data.token, text);
      }
    } catch (error) {
      console.error("Voice API Error:", error);
    }
  };

  const executeTokenAction = (token, rawText) => {
    const text = rawText.toLowerCase().trim();
    console.log("Voice Engine -> Executing Token:", token);

    // 0. GLOBAL OVERRIDES (Highest Priority)
    const saveCmds = ["save chain", "chain save", "mehfooz chain", "store chain", "save manzil", "manzil save"];
    if (token.player === "save_chain" || saveCmds.some(cmd => text.includes(cmd))) {
      let title = token.title || text;
      saveCmds.forEach(cmd => title = title.replace(cmd, ""));
      title = title.trim();
      window.dispatchEvent(new CustomEvent('voice-save-chain', { detail: title }));
      return;
    }

    // Play Bookmark Override
    if (text.includes("play bookmark")) {
      const isBayan = text.includes("bayan");
      let searchQuery = text.replace(/play bookmark|play|bookmark|surah|bayan/g, "").trim();

      // Normalize spelling helper
      const normalizeName = (str) => {
        if (!str) return "";
        return str.toLowerCase()
          .replace(/\bfatihah\b/gi, "fatiha")
          .replace(/\bfatiah\b/gi, "fatiha")
          .replace(/\bfatiha\b/gi, "fatiha")
          .replace(/\bbakra\b/gi, "baqarah")
          .replace(/\bbaqra\b/gi, "baqarah");
      };

      let spokenAyat = null;
      const ayatMatch = text.match(/(?:ayat|aayat)\s*(\d+)/i);
      if (ayatMatch) {
        spokenAyat = parseInt(ayatMatch[1], 10);
      }

      let surahSearchQuery = searchQuery
        .replace(/(?:ayat|aayat)\s*\d+/gi, "")
        .replace(/\b\d+\b/g, "")
        .trim();

      surahSearchQuery = normalizeName(surahSearchQuery);

      console.log("Play Bookmark Voice Triggered -> isBayan:", isBayan, "SurahQuery:", surahSearchQuery, "Ayat:", spokenAyat);

      if (isBayan) {
        // Fetch Bayan Bookmarks dynamically
        fetch(`http://127.0.0.1:8000/getBayanBookmarks/${userId}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({})
        })
          .then(res => res.json())
          .then(result => {
            const list = result.bookmarks || [];
            console.log("Play Bookmark Bayan -> Active bookmarks:", list);

            // Find matching bayan for matched surah
            const candidates = list.filter(b => {
              const bTitle = normalizeName((b.title || b.Title || "").toLowerCase().replace(/al-/g, "").replace(/an-/g, "").replace(/'/g, "").trim());
              return bTitle.includes(surahSearchQuery) || surahSearchQuery.includes(bTitle);
            });

            console.log("Play Bookmark Bayan -> Candidates count:", candidates.length);

            if (candidates.length === 0) {
              alert(`Aap ne ${searchQuery.replace(/(?:ayat|aayat)\s*\d+/gi, "").trim()} ka bayan bookmark nahi kiya hai.`);
              return;
            }

            let target = null;
            if (spokenAyat !== null) {
              target = candidates.find(b => {
                const start = b.startAyat !== null && b.startAyat !== undefined ? Number(b.startAyat) : (b.StartAyatID !== null && b.StartAyatID !== undefined ? Number(b.StartAyatID) : null);
                const end = b.endAyat !== null && b.endAyat !== undefined ? Number(b.endAyat) : (b.EndAyatID !== null && b.EndAyatID !== undefined ? Number(b.EndAyatID) : null);
                if (start !== null && end !== null) {
                  return spokenAyat >= start && spokenAyat <= end;
                }
                return false;
              });

              if (!target) {
                alert(`Aap ne is bayan ke andar Ayat ${spokenAyat} wala hissa bookmark nahi kiya hai.`);
                return;
              }
            } else {
              target = candidates[0]; // default to first candidate if no ayat specified
            }

            if (target) {
              const bId = target.bayanID || target.BayanID;
              console.log("Play Bookmark Bayan -> Playing BayanID:", bId);
              navigate(`/bayan-player/${bId}`, { state: { autoPlay: true } });
            }
          })
          .catch(err => console.error("Error fetching bayan bookmarks for play:", err));
      } else {
        // Fetch Quran Bookmarks dynamically
        fetch(`http://127.0.0.1:8000/getSurahbookmarks/${userId}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({})
        })
          .then(res => res.json())
          .then(result => {
            const list = result.bookmarks || [];
            console.log("Play Bookmark Quran -> Active bookmarks:", list);

            const candidates = list.filter(item => {
              // Find surahInfo in master list by matching NameEnglish
              const surahInfo = surahList.find(s => {
                const cleanSName = normalizeName(s.NameEnglish.replace(/\s*\(.*\)/g, "").replace(/al-/g, "").replace(/an-/g, "").replace(/'/g, "").trim());
                const cleanItemName = normalizeName((item.NameEnglish || item.title || "").replace(/\s*\(.*\)/g, "").replace(/al-/g, "").replace(/an-/g, "").replace(/'/g, "").trim());
                return cleanSName.includes(cleanItemName) || cleanItemName.includes(cleanSName);
              });

              const sName = item.NameEnglish || item.title || (surahInfo ? surahInfo.NameEnglish : "");
              const cleanSurahName = normalizeName(sName.replace(/\s*\(.*\)/g, "").replace(/al-/g, "").replace(/an-/g, "").replace(/'/g, "").trim());
              return cleanSurahName.includes(surahSearchQuery) || surahSearchQuery.includes(cleanSurahName);
            });

            if (candidates.length === 0) {
              alert(`Aap ne ${searchQuery.replace(/(?:ayat|aayat)\s*\d+/gi, "").trim()} bookmark nahi ki hai.`);
              return;
            }

            let target = null;
            if (spokenAyat !== null) {
              target = candidates.find(item => {
                let start = item.startayat ?? item.startAyat ?? item.FromAyat ?? item.start_ayat ?? item.fromAyat ?? 1;
                let end = item.endayat ?? item.endAyat ?? item.ToAyat ?? item.To ?? item.end_ayat ?? item.toAyat;

                const sId = item.surahid ?? item.surahID ?? item.SurahID ?? item.surah_id ?? item.surahNumber ?? item.SurahNumber;
                const surahInfo = surahList.find(s => Number(s.surahNumber) === Number(sId));
                const totalAyats = item.TotalAyats ?? item.totalayats ?? surahInfo?.TotalAyat ?? surahInfo?.totalayats ?? surahInfo?.totalAyats ?? 0;

                if (end === 999 || end === 7 || end === 0 || end === undefined || end === null) {
                  end = totalAyats > 0 ? totalAyats : 7;
                }
                return spokenAyat >= start && spokenAyat <= end;
              });

              if (!target) {
                alert(`Aap ne is Surah ke andar Ayat ${spokenAyat} bookmark nahi ki hai.`);
                return;
              }
            } else {
              target = candidates[0];
            }

            if (target) {
              const surahInfo = surahList.find(s => {
                const cleanSName = normalizeName(s.NameEnglish.replace(/\s*\(.*\)/g, "").replace(/al-/g, "").replace(/an-/g, "").replace(/'/g, "").trim());
                const cleanItemName = normalizeName((target.NameEnglish || target.title || "").replace(/\s*\(.*\)/g, "").replace(/al-/g, "").replace(/an-/g, "").replace(/'/g, "").trim());
                return cleanSName.includes(cleanItemName) || cleanItemName.includes(cleanSName);
              });

              const navSId = target.surahid || target.surahID || target.SurahID || target.surah_id || target.surahNumber || target.SurahNumber || (surahInfo ? surahInfo.surahNumber : null);
              let start = target.startayat ?? target.startAyat ?? target.FromAyat ?? target.start_ayat ?? target.fromAyat ?? 1;
              let end = target.endayat ?? target.endAyat ?? target.ToAyat ?? target.To ?? target.end_ayat ?? target.toAyat;

              const totalAyats = target.TotalAyats ?? target.totalayats ?? surahInfo?.TotalAyat ?? surahInfo?.totalayats ?? surahInfo?.totalAyats ?? 0;

              if (end === 999 || end === 7 || end === 0 || end === undefined || end === null) {
                end = totalAyats > 0 ? totalAyats : 7;
              }

              console.log("Play Bookmark Quran -> Playing Surah:", navSId, "From:", start, "To:", end);
              if (navSId) {
                navigate(`/surah/${navSId}`, { state: { autoPlay: true, fromAyat: start, toAyat: end } });
              } else {
                alert(`Could not resolve Surah ID for: ${surahSearchQuery}`);
              }
            }
          })
      }
      return;
    }

    // Delete Bookmark Override
    if (text.includes("delete bookmark") || text.includes("khatam bookmark") || text.includes("remove bookmark")) {
      const isBayan = text.includes("bayan");
      let searchQuery = text.replace(/delete bookmark|khatam bookmark|remove bookmark|delete|khatam|remove|bookmark|surah|bayan/g, "").trim();

      // Normalize spelling helper
      const normalizeName = (str) => {
        if (!str) return "";
        return str.toLowerCase()
          .replace(/\bfatihah\b/gi, "fatiha")
          .replace(/\bfatiah\b/gi, "fatiha")
          .replace(/\bfatiha\b/gi, "fatiha")
          .replace(/\bbakra\b/gi, "baqarah")
          .replace(/\bbaqra\b/gi, "baqarah");
      };

      let spokenAyat = null;
      const ayatMatch = text.match(/(?:ayat|aayat)\s*(\d+)/i);
      if (ayatMatch) {
        spokenAyat = parseInt(ayatMatch[1], 10);
      }

      let surahSearchQuery = searchQuery
        .replace(/(?:ayat|aayat)\s*\d+/gi, "")
        .replace(/\b\d+\b/g, "")
        .trim();

      surahSearchQuery = normalizeName(surahSearchQuery);

      console.log("Delete Bookmark Voice Triggered -> isBayan:", isBayan, "SurahQuery:", surahSearchQuery, "Ayat:", spokenAyat);

      if (isBayan) {
        // Fetch Bayan Bookmarks dynamically to locate the ID to delete
        fetch(`http://127.0.0.1:8000/getBayanBookmarks/${userId}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({})
        })
          .then(res => res.json())
          .then(result => {
            const list = result.bookmarks || [];

            // Find matching bayan for matched surah
            const candidates = list.filter(b => {
              const bTitle = normalizeName((b.title || b.Title || "").toLowerCase().replace(/al-/g, "").replace(/an-/g, "").replace(/'/g, "").trim());
              return bTitle.includes(surahSearchQuery) || surahSearchQuery.includes(bTitle);
            });

            if (candidates.length === 0) {
              alert(`Bookmarked bayan not found for: ${surahSearchQuery}`);
              return;
            }

            let target = null;
            if (spokenAyat !== null) {
              target = candidates.find(b => {
                const start = b.startAyat !== null && b.startAyat !== undefined ? Number(b.startAyat) : (b.StartAyatID !== null && b.StartAyatID !== undefined ? Number(b.StartAyatID) : null);
                const end = b.endAyat !== null && b.endAyat !== undefined ? Number(b.endAyat) : (b.EndAyatID !== null && b.EndAyatID !== undefined ? Number(b.EndAyatID) : null);
                if (start !== null && end !== null) {
                  return spokenAyat >= start && spokenAyat <= end;
                }
                return false;
              });
            } else {
              target = candidates[0];
            }

            if (target) {
              const bId = target.bayanID || target.BayanID;
              if (window.confirm(`Kya aap "${target.title || 'is bayan'}" bookmark ko hatana chahte hain?`)) {
                fetch(`http://127.0.0.1:8000/deleteBayanBookmark`, {
                  method: 'DELETE',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ bayanId: bId, userId: userId })
                })
                  .then(res => res.json())
                  .then(delRes => {
                    if (delRes.success) {
                      alert(`Voice Bayan Bookmark Deleted: ${target.title}`);
                      window.dispatchEvent(new CustomEvent('bookmarks-updated'));
                    } else {
                      alert(`Failed to delete bayan bookmark: ${delRes.message || 'Error'}`);
                    }
                  })
                  .catch(err => console.error("Error deleting bayan bookmark:", err));
              }
            } else {
              alert(`Bookmarked bayan not found covering Ayat ${spokenAyat}.`);
            }
          })
          .catch(err => console.error("Error fetching bayan bookmarks for deletion:", err));
      } else {
        // Fetch Quran Bookmarks dynamically to locate the ID to delete
        fetch(`http://127.0.0.1:8000/getSurahbookmarks/${userId}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({})
        })
          .then(res => res.json())
          .then(result => {
            const list = result.bookmarks || [];

            const candidates = list.filter(item => {
              const surahInfo = surahList.find(s => {
                const cleanSName = normalizeName(s.NameEnglish.replace(/\s*\(.*\)/g, "").replace(/al-/g, "").replace(/an-/g, "").replace(/'/g, "").trim());
                const cleanItemName = normalizeName((item.NameEnglish || item.title || "").replace(/\s*\(.*\)/g, "").replace(/al-/g, "").replace(/an-/g, "").replace(/'/g, "").trim());
                return cleanSName.includes(cleanItemName) || cleanItemName.includes(cleanSName);
              });

              const sName = item.NameEnglish || item.title || (surahInfo ? surahInfo.NameEnglish : "");
              const cleanSurahName = normalizeName(sName.replace(/\s*\(.*\)/g, "").replace(/al-/g, "").replace(/an-/g, "").replace(/'/g, "").trim());
              return cleanSurahName.includes(surahSearchQuery) || surahSearchQuery.includes(cleanSurahName);
            });

            if (candidates.length === 0) {
              alert(`Bookmarked Surah not found for: ${surahSearchQuery}`);
              return;
            }

            let target = null;
            if (spokenAyat !== null) {
              target = candidates.find(item => {
                let start = item.startayat ?? item.startAyat ?? item.FromAyat ?? item.start_ayat ?? item.fromAyat ?? 1;
                let end = item.endayat ?? item.endAyat ?? item.ToAyat ?? item.To ?? item.end_ayat ?? item.toAyat;

                const sId = item.surahid ?? item.surahID ?? item.SurahID ?? item.surah_id ?? item.surahNumber ?? item.SurahNumber;
                const surahInfo = surahList.find(s => Number(s.surahNumber) === Number(sId));
                const totalAyats = item.TotalAyats ?? item.totalayats ?? surahInfo?.TotalAyat ?? surahInfo?.totalayats ?? surahInfo?.totalAyats ?? 0;

                if (end === 999 || end === 7 || end === 0 || end === undefined || end === null) {
                  end = totalAyats > 0 ? totalAyats : 7;
                }
                return spokenAyat >= start && spokenAyat <= end;
              });
            } else {
              target = candidates[0];
            }

            if (target) {
              const bId = target.BookmarkID || target.bookmarkId || target.id || target.SurahBookmarkID || target.bookmarkid || target.bayanID;
              const nameText = target.NameEnglish || target.title || "Surah";
              if (window.confirm(`Kya aap "${nameText}" bookmark ko hatana chahte hain?`)) {
                fetch(`http://127.0.0.1:8000/deleteBookmark/${bId}`, {
                  method: 'DELETE',
                  headers: { 'Content-Type': 'application/json' }
                })
                  .then(res => res.json())
                  .then(delRes => {
                    if (delRes.success) {
                      alert(`Voice Quran Bookmark Deleted: ${nameText}`);
                      window.dispatchEvent(new CustomEvent('bookmarks-updated'));
                    } else {
                      alert(`Failed to delete Quran bookmark: ${delRes.message || 'Error'}`);
                    }
                  })
                  .catch(err => console.error("Error deleting Quran bookmark:", err));
              }
            } else {
              alert(`Bookmarked Surah not found covering Ayat ${spokenAyat}.`);
            }
          })
          .catch(err => console.error("Error fetching Quran bookmarks for deletion:", err));
      }
      return;
    }

    // Delete Manzil Chain Override
    if (text.includes("delete chain") || text.includes("khatam chain") || text.includes("remove chain")) {
      let searchQuery = text.replace(/delete chain|khatam chain|remove chain|delete|khatam|remove|chain/g, "").trim();

      const normalizeName = (str) => {
        if (!str) return "";
        return str.toLowerCase().trim();
      };

      const chainSearchQuery = normalizeName(searchQuery);
      console.log("Delete Chain Voice Triggered -> Query:", chainSearchQuery);

      if (!chainSearchQuery) {
        alert("Please specify the chain name to delete.");
        return;
      }

      const profileId = 4; // Align with manzilList.jsx profileId

      // Fetch Saved Chains dynamically
      fetch(`http://127.0.0.1:8000/getChains/${profileId}`)
        .then(res => res.json())
        .then(result => {
          const list = result.data || [];
          console.log("Delete Chain Voice -> Active chains:", list);

          // Find matching chain by name
          const target = list.find(c => {
            const cTitle = normalizeName(c.title || "");
            return cTitle.includes(chainSearchQuery) || chainSearchQuery.includes(cTitle);
          });

          if (target) {
            const chainId = target.chainId;
            if (window.confirm(`Kya aap "${target.title || 'is chain'}" ko delete karna chahte hain?`)) {
              fetch(`http://127.0.0.1:8000/deleteChain/${chainId}`, {
                method: 'DELETE'
              })
                .then(res => res.json())
                .then(delRes => {
                  if (delRes.status === "success" || delRes.message?.includes("successfully")) {
                    alert(`Voice Chain Deleted: ${target.title}`);
                    // Trigger dynamic updates
                    window.dispatchEvent(new CustomEvent('bookmarks-updated'));
                    window.dispatchEvent(new CustomEvent('chains-updated'));
                  } else {
                    alert(`Failed to delete chain: ${delRes.message || 'Error'}`);
                  }
                })
                .catch(err => console.error("Error deleting chain:", err));
            }
          } else {
            alert(`Saved chain not found for: ${searchQuery}`);
          }
        })
        .catch(err => console.error("Error fetching chains for deletion:", err));
      return;
    }

    // NEW: Chain-specific repeat commands (driven by backend tokens)
    if (token.player === "repeat_chain") {
      window.dispatchEvent(new CustomEvent('voice-control', {
        detail: { action: "repeat_chain" }
      }));
      return;
    }

    if (token.player === "repeat_surah_from_chain") {
      window.dispatchEvent(new CustomEvent('voice-control', {
        detail: { action: "repeat_surah_from_chain", surahIndex: token.surahIndex, repeatCount: token.repeatCount || 1 }
      }));
      return;
    }

    // NEW: Repeat named surah N times (e.g. "repeat surah fatiha 3 times")
    if (token.player === "repeat_named_surah") {
      window.dispatchEvent(new CustomEvent('voice-control', {
        detail: { action: "repeat_named_surah", targetSurahId: token.surah, repeatCount: token.repeatCount || 1 }
      }));
      return;
    }

    // NEW: Repeat current surah N times (e.g. "repeat surah 3 times")
    if (token.player === "repeat_current_surah") {
      window.dispatchEvent(new CustomEvent('voice-control', {
        detail: { action: "repeat_current_surah", repeatCount: token.repeatCount || 1 }
      }));
      return;
    }

    if (token.player === "repeat" && token.type === "chain") {
      window.dispatchEvent(new CustomEvent('voice-control', {
        detail: {
          action: "repeat",
          targetSurahId: token.surah,
          targetAyat: token.targetAyat
        }
      }));
      return;
    }
    // END NEW


    // NEW: Speed control commands (driven by backend tokens)
    if (token.player === "set_speed") {
      window.dispatchEvent(new CustomEvent('voice-control', {
        detail: { action: "set_speed", speed: token.speed }
      }));
      return;
    }

    if (token.player === "speed_up") {
      window.dispatchEvent(new CustomEvent('voice-control', {
        detail: { action: "speed_up" }
      }));
      return;
    }

    if (token.player === "speed_down") {
      window.dispatchEvent(new CustomEvent('voice-control', {
        detail: { action: "speed_down" }
      }));
      return;
    }

    if (token.player === "normal_speed") {
      window.dispatchEvent(new CustomEvent('voice-control', {
        detail: { action: "normal_speed" }
      }));
      return;
    }
    // END NEW: Speed controls

    // NEW: Skip/Jump time commands (driven by backend tokens)
    if (token.player === "skip_forward") {
      const skipSeconds = (token.skipMinutes ? token.skipMinutes * 60 : 0) + (token.skipSeconds || 0);
      window.dispatchEvent(new CustomEvent('voice-control', {
        detail: { action: "skip_forward", skipSeconds }
      }));
      return;
    }

    if (token.player === "skip_backward") {
      const skipSeconds = (token.skipMinutes ? token.skipMinutes * 60 : 0) + (token.skipSeconds || 0);
      window.dispatchEvent(new CustomEvent('voice-control', {
        detail: { action: "skip_backward", skipSeconds }
      }));
      return;
    }
    // END NEW: Skip/Jump controls

    // 1. AUDIO CONTROLS (Play, Pause, Stop, Next, Previous, Repeat)
    const isNavigationCommand = token.surah || token.surahId || token.bayanIndex !== undefined;
    const isPlayerPage = window.location.pathname.includes('/surah/') || window.location.pathname.includes('/bayan-player/');

    // If it's a repeat command and we're on a player page, just repeat. Don't navigate.
    // BUT if a range is specified (e.g. "ayat 1 se 5"), we MUST navigate to update the range.
    const hasRange = text.match(/ayat (\d+)\s*(?:se|to|till|and|-)\s*(\d+)/i);
    const shouldDirectControl = ["play", "pause", "stop", "next", "previous", "resume", "repeat"].includes(token.player) &&
      (!isNavigationCommand || (token.player === "repeat" && isPlayerPage && !hasRange));

    if (token.player && shouldDirectControl) {
      const action = token.player === "stop" ? "pause" : (token.player === "resume" ? "play" : token.player);

      let detail = action;
      if (action === "repeat") {
        const ayatMatch = text.match(/ayat (\d+)/i);
        if (ayatMatch) {
          detail = { action: "repeat", targetAyat: parseInt(ayatMatch[1]) };
        }
      }

      window.dispatchEvent(new CustomEvent('voice-control', { detail: detail }));
      return;
    }

    // 2. BOOKMARKS (Intercept bookmarks before normal navigation)
    if (token.player === "bookmark" || token.player === "bookmark_surah" || token.player === "bookmark_bayan" || token.player === "bookmark_ayat" || token.player === "bookmark_with_title" || text.includes("bookmark")) {
      const isBayan = token.type === "bayan" || token.player === "bookmark_bayan" || (text.includes("bayan") && !text.includes("surah"));
      const eventName = isBayan ? 'voice-bookmark-bayan' : 'voice-bookmark-surah';

      let cleanText = text.replace(/bookmark|surah|bayan/g, "").trim();
      // Normalize common spelling mistakes
      cleanText = cleanText.replace(/\bbakra\b/gi, "baqarah");
      let passedDetail = cleanText;

      const resolvedName = token.surahName || token.title;
      if (resolvedName) {
        const match = cleanText.match(/([a-zA-Z\s]+)\s+(\d+)$/);
        if (match) {
          passedDetail = `${resolvedName} ${match[2]}`;
        } else {
          passedDetail = resolvedName;
        }
      }

      // --- NEW LOGIC FOR SURAH AYAT BOOKMARK ---
      // Keeping the old logic intact, we just append the ayat range and title if it's a surah
      if (!isBayan) {
        let fromAyat = null;
        let toAyat = null;
        let customTitle = null;

        const titleMatch = text.match(/(?:bookmark as|save as|nishan as|\bas\b)\s+(.+)$/i);
        if (titleMatch) {
          customTitle = titleMatch[1].trim();
        }

        const rangeMatch = text.match(/ayat (\d+)\s*(?:se|to|till|and|-)\s*(\d+)/i);
        if (rangeMatch) {
          fromAyat = parseInt(rangeMatch[1]);
          toAyat = parseInt(rangeMatch[2]);
        } else {
          const singleMatch = text.match(/ayat (\d+)/i);
          if (singleMatch) {
            fromAyat = parseInt(singleMatch[1]);
            toAyat = fromAyat;
          }
        }

        passedDetail = {
          surahName: passedDetail,
          fromAyat: fromAyat,
          toAyat: toAyat,
          customTitle: customTitle
        };
      }

      console.log("Voice Bookmark Dispatch -> Event:", eventName, "Detail:", passedDetail, "Token:", token);
      window.dispatchEvent(new CustomEvent(eventName, { detail: passedDetail }));
      return;
    }

    // NEW: DAILY QURAN VOICE COMMANDS
    if (token.player === "listen_quran") {
      navigate('/daily-quran', { state: { autoPlay: true, startFromBeginning: true } });
      return;
    }

    if (token.player === "save_quran_progress") {
      window.dispatchEvent(new CustomEvent('voice-daily-save'));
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
      return;
    }

    // NEW: RESUME RECENT / PLAY LAST PLAYED COMMAND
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
              navigate(`/surah/${item.content_id}`, { state: { autoPlay: true } });
            } else if (isBayan) {
              navigate(`/bayan-player/${item.content_id}`, { state: { autoPlay: true } });
            } else if (isChain) {
              navigate(`/surah/chain/${item.content_id}`, { state: { autoPlay: true } });
            }
          } else {
            console.log("No recent history found to resume.");
          }
        } catch (error) {
          console.error("Failed to fetch last played for resume", error);
        }
      };
      fetchLastPlayed();
      return;
    }

    // 3. QURAN / SURAH NAVIGATION
    if (token.type === "surah" && token.surah) {
      let fromAyat = null;
      let toAyat = null;

      // Extract range (e.g. "1 se 5", "1 to 5", "1-5")
      const rangeMatch = text.match(/ayat (\d+)\s*(?:se|to|till|and|-)\s*(\d+)/i);
      if (rangeMatch) {
        fromAyat = parseInt(rangeMatch[1]);
        toAyat = parseInt(rangeMatch[2]);
      } else {
        // Extract single ayat (e.g. "ayat 5")
        const singleMatch = text.match(/ayat (\d+)/i);
        if (singleMatch) {
          fromAyat = parseInt(singleMatch[1]);
        }
      }

      navigate(`/surah/${token.surah}`, {
        state: {
          autoPlay: true,
          voiceAction: token.player || 'play',
          fromAyat: fromAyat,
          toAyat: toAyat
        }
      });
      return;
    }

    // 3. BAYAN NAVIGATION
    if (token.type === "bayan") {
      const bId = token.bayanId || token.bayanIndex;
      const targetPlayer = token.isDailyBayan ? 'daily-bayan' : 'bayan-player';
      if (bId) {
        navigate(`/${targetPlayer}/${bId}`, {
          state: {
            autoPlay: true,
            voiceAction: token.player || 'play'
          }
        });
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
      return;
    }

    // 4. LIST NAVIGATION
    if (token.player === "show_list") {
      if (window.location.pathname.includes('create-manzil')) {
        window.dispatchEvent(new CustomEvent('voice-open-surah-list'));
        return;
      }
      if (token.type === "surah") navigate('/quran');
      else if (token.type === "bayan") navigate('/bayan');
      else if (token.type === "chain") navigate('/manzil');
      return;
    }

    // 5. BOOKMARKS
    if (token.player === "show_bookmarks") {
      let view = 'categories';
      if (token.type === "surah") view = 'quran';
      else if (token.type === "bayan") view = 'bayan';

      navigate('/bookmarks', { state: { view: view } });
      setTimeout(() => {
        window.dispatchEvent(new CustomEvent('voice-bookmark-tab', { detail: view }));
      }, 500);
      return;
    }

    // 6. CHAIN / MANZIL BUILDER
    if (token.player === "open_chain_builder" || token.player === "create_chain" || token.action === "create_chain") {
      navigate('/create-manzil');
      return;
    }

    // 7. CONTEXTUAL ACTIONS (Events)
    if (token.player === "set_title") {
      window.dispatchEvent(new CustomEvent('voice-set-title', { detail: token.title || token.chainName }));
      return;
    }

    if (token.player === "select_surah") {
      window.dispatchEvent(new CustomEvent('voice-select-surah', { detail: token.surahName }));
      return;
    }

    if (token.player === "select_ayat" || token.action === "select_ayat" || text.includes("ayat") || text.includes("select")) {
      window.dispatchEvent(new CustomEvent('voice-select-ayat-cmd', { detail: text }));
      return;
    }

    if (token.player === "add_to_list" || token.action === "add_to_list") {
      window.dispatchEvent(new CustomEvent('voice-add-to-list'));
      return;
    }

    if (token.player === "remove_last" || token.action === "remove_last") {
      window.dispatchEvent(new CustomEvent('voice-remove-last'));
      return;
    }

    if (token.player === "clear_all" || token.action === "clear_all") {
      window.dispatchEvent(new CustomEvent('voice-clear-all'));
      return;
    }

    if (token.player === "show_list" || token.action === "show_list") {
      window.dispatchEvent(new CustomEvent('voice-open-surah-list'));
      return;
    }

    if (token.player === "cancel_chain" || token.action === "cancel_chain") {
      navigate('/manzil');
      return;
    }



    if (token.player === "play_namaz" || text.includes("start reciting") || text.includes("play chain") || text.includes("play manzil")) {
      const title = token.title || token.chainName || text.replace(/start reciting|play chain|play manzil/g, "").trim();

      // Look for the chain globally
      if (chainList.length > 0) {
        let targetChain = chainList.find(c =>
          c.title && (c.title.toLowerCase() === title || c.title.toLowerCase().includes(title) || title.includes(c.title.toLowerCase()))
        );
        if (!targetChain) targetChain = chainList[chainList.length - 1]; // fallback to last

        if (targetChain) {
          navigate(`/surah/chain/${targetChain.chainId}`, { state: { autoPlay: true } });

          return;
        }
      }

      // Fallback event dispatch
      window.dispatchEvent(new CustomEvent('voice-start-reciting', { detail: title }));
      return;
    }
       


    

    if (token.player === "next" || text.includes("start reciting") || text.includes("play chain") || text.includes("play manzil")) {
      const title = token.title || token.chainName || text.replace(/start reciting|play chain|play manzil/g, "").trim();

      // Look for the chain globally
      if (chainList.length > 0) {
        namazid =namazid +1; 
        let targetChain = chainList.find(c =>
          c.title && (c.title.toLowerCase() === title || c.title.toLowerCase().includes(title) || title.includes(c.title.toLowerCase()))
        );
        if (!targetChain) targetChain = chainList[chainList.length - 1]; // fallback to last

        if (targetChain) {
          navigate(`/surah/chain/${namazid}`, { state: { autoPlay: true } });
          
          return;
        }
      }

      // Fallback event dispatch
      window.dispatchEvent(new CustomEvent('voice-start-reciting', { detail: title }));
      return;
    }


    // 8. GENERAL NAVIGATION FALLBACK (If token is generic)
    if (text.includes("dashboard")) { navigate('/dashboard'); return; }
    if (text.includes("settings")) { navigate('/settings'); return; }
    if (text.includes("profile")) { navigate('/profile'); return; }

    const chainListCmds = ["open chain list", "show chain list", "open manzil list", "show manzil list", "my chains", "my manzils"];
    if (chainListCmds.some(cmd => text.includes(cmd))) { navigate('/manzil'); return; }
  };

  const toggleMic = () => {
    if (isListening) { recognitionRef.current.stop(); setIsListening(false); }
    else { setIsListening(true); recognitionRef.current.start(); }
  };

  return (
    <div className={`min-h-screen w-full flex ${darkMode ? 'bg-slate-950 text-white' : 'bg-white text-slate-900'}`}>
      <aside className={`hidden md:flex w-64 flex-col border-r h-screen sticky top-0 ${darkMode ? 'bg-slate-900 border-slate-800' : 'bg-slate-50 border-slate-100'}`}>
        <div className="p-6 flex items-center gap-3">
          <div className="w-10 h-10 bg-green-600 rounded-xl flex items-center justify-center shadow-lg"><Book className="text-white" size={24} /></div>
          <h1 className="text-xl font-black italic text-green-600 uppercase tracking-tighter">Seek & Learn</h1>
        </div>
        <nav className="flex-1 px-4 space-y-2 mt-4">
          {[
            { icon: <Home size={20} />, label: 'Dashboard', path: '/dashboard' },
            { icon: <Book size={20} />, label: 'Quran', path: '/quran' },
            { icon: <Zap size={20} />, label: 'Bayan', path: '/bayan' },
            { icon: <LinkIcon size={20} />, label: 'Chains', path: '/manzil' },
            { icon: <Bookmark size={20} />, label: 'Bookmarks', path: '/bookmarks' },
            { icon: <User size={20} />, label: 'Profile', path: '/profile' },
            { icon: <Settings size={20} />, label: 'Settings', path: '/settings' }
          ].map((item) => (
            <Link key={item.path} to={item.path} className={`flex items-center gap-3 px-4 py-3 rounded-2xl transition-all ${location.pathname === item.path ? 'bg-green-600 text-white shadow-lg' : 'text-slate-400 hover:bg-green-50 hover:text-green-600'}`}>
              {item.icon} <span className="font-bold text-sm">{item.label}</span>
            </Link>
          ))}
          <button onClick={handleLogout} className="flex items-center gap-3 px-4 py-3 rounded-2xl text-red-500 hover:bg-red-50 transition-all w-full mt-10"><LogOut size={20} /> <span className="font-bold text-sm">Logout</span></button>
        </nav>
      </aside>

      <div className="flex-1 flex flex-col h-screen overflow-hidden">
        <header className="px-6 py-6 flex items-center justify-between border-b border-transparent">
          <div className="flex items-center gap-4">
            {location.pathname !== '/dashboard' && (
              <button
                onClick={() => navigate(-1)}
                className="p-2.5 bg-slate-100 hover:bg-green-600 hover:text-white rounded-xl transition-all shadow-sm"
              >
                <ArrowLeft size={20} />
              </button>
            )}
            <div>
              <h2 className="text-3xl font-black italic tracking-tight uppercase">Assalamu Alaikum!</h2>
              <p className="text-xs font-bold text-green-600 uppercase tracking-widest">{user.name}</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <button onClick={toggleMic} className={`p-3 rounded-2xl transition-all ${isListening ? 'bg-red-500 text-white animate-pulse shadow-lg' : 'bg-green-50 text-green-600 border border-green-100'}`}><Mic size={20} /></button>
            <button onClick={() => { setDarkMode(!darkMode); localStorage.setItem('theme', !darkMode ? 'dark' : 'light') }} className="p-3 rounded-2xl border border-slate-100">{darkMode ? <Sun size={20} /> : <Moon size={20} />}</button>
            <div className="w-12 h-12 bg-green-600 rounded-2xl flex items-center justify-center text-white shadow-md"><User size={22} /></div>
          </div>
        </header>
        <main className="flex-1 overflow-y-auto p-8"><Outlet context={[darkMode]} /></main>
      </div>
    </div>
  );
};

export default Layout;
