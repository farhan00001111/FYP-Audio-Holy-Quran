import React, { useState } from 'react';
import { Mail, Lock, ArrowRight, BookOpen } from 'lucide-react';
import { Link } from 'react-router-dom';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const response = await fetch('http://127.0.0.1:8000/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      const result = await response.json();

      if (result.success && result.data) {
        // 1. User ka sara data (ID, Name, Pic) store karein
        localStorage.setItem('user', JSON.stringify(result.data));
        
        // 2. Login status ko true karein
        localStorage.setItem('isLoggedIn', 'true');
        
        // 3. Theme default set karein agar nahi hai
        if (!localStorage.getItem('theme')) {
          localStorage.setItem('theme', 'light');
        }

        // 4. Redirect to Dashboard
        // Hum window.location.href use kar rahe hain taake AppRoutes refresh ho kar state check karle
        window.location.href = '/dashboard'; 
      } else {
        alert(result.message || "Ghalat Email ya Password!");
      }
    } catch (error) {
      console.error("Login Error:", error);
      alert("Backend server se rabta nahi ho pa raha!");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-[#f8fafc] p-4 font-sans">
      <div className="w-full max-w-[400px] bg-white rounded-[3rem] shadow-2xl shadow-slate-200 overflow-hidden flex flex-col border border-slate-100 p-8">
        
        {/* Logo Section */}
        <div className="flex flex-col items-center mb-10">
          <div className="w-20 h-20 bg-green-500 rounded-[2rem] flex items-center justify-center mb-6 shadow-xl shadow-green-100">
            <BookOpen className="text-white w-10 h-10" />
          </div>
          <h1 className="text-3xl font-black text-slate-800 tracking-tight text-center uppercase italic">Seek & Learn</h1>
          <p className="text-slate-400 text-sm mt-2 font-medium italic">Your spiritual journey starts here.</p>
        </div>

        {/* Form Section */}
        <form className="space-y-6" onSubmit={handleLogin}>
          <div className="space-y-2">
            <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400 ml-1">Email Address</label>
            <div className="relative group">
              <Mail className="absolute left-4 top-4 text-slate-300 w-5 h-5 group-focus-within:text-green-500 transition-colors" />
              <input 
                required
                type="email" 
                placeholder="farhan@email.com" 
                className="w-full pl-12 pr-5 py-4 bg-slate-50 rounded-2xl border-2 border-transparent focus:border-green-500 focus:bg-white outline-none transition-all text-sm text-slate-700"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400 ml-1">Password</label>
            <div className="relative group">
              <Lock className="absolute left-4 top-4 text-slate-300 w-5 h-5 group-focus-within:text-green-500 transition-colors" />
              <input 
                required
                type="password" 
                placeholder="••••••••" 
                className="w-full pl-12 pr-5 py-4 bg-slate-50 rounded-2xl border-2 border-transparent focus:border-green-500 focus:bg-white outline-none transition-all text-sm text-slate-700"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
          </div>

          <button 
            type="submit" 
            disabled={loading}
            className={`w-full bg-[#00a852] hover:bg-green-700 text-white font-bold py-4.5 rounded-2xl flex items-center justify-center gap-2 transition-all shadow-lg shadow-green-100 mt-8 active:scale-95 ${loading ? 'opacity-70 cursor-not-allowed' : ''}`}
          >
            {loading ? "Logging in..." : "CONTINUE JOURNEY"} <ArrowRight size={20} />
          </button>
        </form>

        {/* Footer Section */}
        <div className="mt-12 text-center">
          <p className="text-slate-400 text-sm font-medium">
            Naya account banana hai? 
            <Link to="/signup" className="text-green-600 font-bold ml-1 hover:underline underline-offset-4">Sign Up Karein</Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Login;