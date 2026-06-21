import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Trash2, PlayCircle, Plus, Loader2 } from 'lucide-react';

const ManzilList = () => {
  const navigate = useNavigate();
  const [chains, setChains] = useState([]);
  const [loading, setLoading] = useState(true);

  const profileId = 1; // Aapka profile ID
  const API_BASE_URL = "http://127.0.0.1:8000";

  // --- 1. Fetch Chains Logic ---
  const fetchChains = async () => {
    setLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/getChains/${profileId}`);
      const result = await response.json();

      // FIX: Backend 'status' nahi bhej raha, sirf data check karein
      if (result.data && Array.isArray(result.data)) {
        console.log("Fetched Chains:", result.data);
        setChains(result.data);
      } else {
        setChains([]);
      }
    } catch (error) {
      console.error("Error fetching chains:", error);
      setChains([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchChains();

    const handleUpdate = () => {
      fetchChains();
    };
    window.addEventListener('chains-updated', handleUpdate);
    window.addEventListener('bookmarks-updated', handleUpdate);
    return () => {
      window.removeEventListener('chains-updated', handleUpdate);
      window.removeEventListener('bookmarks-updated', handleUpdate);
    };
  }, [profileId]);

  // --- Voice Command Listener ---
  useEffect(() => {
    const handleVoiceStart = (e) => {
      if (chains.length === 0) return;
      const spokenText = e.detail;
      let targetChain = null;

      if (spokenText) {
        // Find by name
        targetChain = chains.find(c =>
          c.title && (c.title.toLowerCase() === spokenText || c.title.toLowerCase().includes(spokenText) || spokenText.includes(c.title.toLowerCase()))
        );
      }

      // If not found by name or no name provided, just start the most recently added chain (which is often the last in the array, or first depending on sort).
      // Since it's a list, the safest fallback is just starting the first one.
      if (!targetChain) targetChain = chains[chains.length - 1]; // Let's default to the last one as it is the most recent in the screenshot

      if (targetChain) {
        navigate(`/surah/chain/${targetChain.chainId}`, { state: { autoPlay: true } });
      }
    };

    window.addEventListener('voice-start-reciting', handleVoiceStart);
    return () => window.removeEventListener('voice-start-reciting', handleVoiceStart);
  }, [chains, navigate]);

  // --- 2. Delete Chain Logic ---
  const handleDelete = async (chainId) => {
    if (!window.confirm("Kya aap waqai is Manzil ko delete karna chahte hain?")) return;

    try {
      const response = await fetch(`${API_BASE_URL}/deleteChain/${chainId}`, {
        method: 'DELETE',
      });
      const result = await response.json();

      // Flexible check for success
      if (response.ok || result.message?.includes("successfully")) {
        setChains(prev => prev.filter(c => c.chainId !== chainId));
        alert("Manzil delete ho gayi!");
      }
    } catch (error) {
      alert("Delete nahi ho paya.");
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-[400px]">
        <Loader2 className="animate-spin text-green-600" size={40} />
      </div>
    );
  }

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="flex justify-between items-center mb-10">
        <div>
          <h1 className="text-3xl font-black text-slate-800">My Chains</h1>
          <p className="text-slate-500 font-medium">Aapki Mehfooz Karda Manzilein</p>
        </div>
        <button
          onClick={() => navigate('/create-manzil')}
          className="flex items-center gap-2 bg-green-600 hover:bg-green-700 text-white px-6 py-3 rounded-2xl font-bold shadow-lg transition-all"
        >
          <Plus size={20} /> NEW
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {chains.length > 0 ? (
          chains.map((item) => (
            <div
              key={item.chainId}
              className="bg-white rounded-[2rem] p-6 shadow-xl border border-slate-100 hover:shadow-2xl transition-shadow relative group"
            >
              <button
                onClick={() => handleDelete(item.chainId)}
                className="absolute top-6 right-6 p-2 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-full transition-colors"
              >
                <Trash2 size={20} />
              </button>

              <div className="mb-8">
                <div className="w-12 h-12 bg-green-100 text-green-600 rounded-2xl flex items-center justify-center mb-4">
                  <PlayCircle size={24} />
                </div>
                <h3 className="text-2xl font-bold text-slate-800 capitalize mb-1">
                  {item.title || "Untitled Chain"}
                </h3>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                  CHAIN ID: {item.chainId}
                </p>
              </div>

              <button
                onClick={() => navigate(`/surah/chain/${item.chainId}`, { state: { autoPlay: true } })}
                className="w-full py-4 bg-slate-50 hover:bg-green-600 group-hover:bg-green-600 text-slate-800 group-hover:text-white rounded-2xl font-bold flex items-center justify-center gap-3 transition-all border border-slate-100"
              >
                <PlayCircle size={20} />
                START RECITING
              </button>
            </div>
          ))
        ) : (
          <div className="col-span-full text-center py-20 bg-slate-50 rounded-[3rem] border-2 border-dashed border-slate-200">
            <p className="text-slate-400 font-bold">Koi Manzil nahi mili. Nayi banayein!</p>
            <p className="text-xs text-slate-300 mt-2">Checking for Profile ID: {profileId}</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default ManzilList;