import React, { useState } from 'react';
import { Mail, Lock, ArrowRight, BookOpen, User } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';

const Signup = () => {
  const [formData, setFormData] = useState({ name: '', email: '', password: '' });
  const navigate = useNavigate();

  const handleSignup = async (e) => {
    e.preventDefault();
    try {
      const response = await fetch('http://127.0.0.1:8000/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });
      
      const result = await response.json();

      if (result.success) {
        alert("Account Created Successfully!");
        navigate('/login');
      } else {
        alert(result.message || "Signup Failed");
      }
    } catch (error) {
      alert("Error: Backend server is not running!");
    }
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-[#f8fafc] p-4 font-sans">
      <div className="w-full max-w-[400px] bg-white rounded-[3rem] shadow-2xl shadow-slate-200 overflow-hidden flex flex-col border border-slate-100 p-8">
        
        <div className="flex flex-col items-center mb-10">
          <div className="w-20 h-20 bg-green-500 rounded-[2rem] flex items-center justify-center mb-6 shadow-xl shadow-green-100">
            <BookOpen className="text-white w-10 h-10" />
          </div>
          <h1 className="text-3xl font-black text-slate-800 tracking-tight">Create Account</h1>
          <p className="text-slate-400 text-sm mt-2 font-medium text-center">Join the journey of Quran & Bayan</p>
        </div>

        <form className="space-y-5" onSubmit={handleSignup}>
          {/* Name Field */}
          <div className="space-y-1">
            <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400 ml-1">Full Name</label>
            <div className="relative group">
              <User className="absolute left-4 top-4 text-slate-300 w-5 h-5 group-focus-within:text-green-500 transition-colors" />
              <input 
                required
                type="text" 
                placeholder="Farhan Noor" 
                className="w-full pl-12 pr-5 py-4 bg-slate-50 rounded-2xl border-2 border-transparent focus:border-green-500 focus:bg-white outline-none transition-all text-sm"
                onChange={(e) => setFormData({...formData, name: e.target.value})}
              />
            </div>
          </div>

          {/* Email Field */}
          <div className="space-y-1">
            <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400 ml-1">Email</label>
            <div className="relative group">
              <Mail className="absolute left-4 top-4 text-slate-300 w-5 h-5 group-focus-within:text-green-500 transition-colors" />
              <input 
                required
                type="email" 
                placeholder="farhan@email.com" 
                className="w-full pl-12 pr-5 py-4 bg-slate-50 rounded-2xl border-2 border-transparent focus:border-green-500 focus:bg-white outline-none transition-all text-sm"
                onChange={(e) => setFormData({...formData, email: e.target.value})}
              />
            </div>
          </div>

          {/* Password Field */}
          <div className="space-y-1">
            <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400 ml-1">Password</label>
            <div className="relative group">
              <Lock className="absolute left-4 top-4 text-slate-300 w-5 h-5 group-focus-within:text-green-500 transition-colors" />
              <input 
                required
                type="password" 
                placeholder="••••••••" 
                className="w-full pl-12 pr-5 py-4 bg-slate-50 rounded-2xl border-2 border-transparent focus:border-green-500 focus:bg-white outline-none transition-all text-sm"
                onChange={(e) => setFormData({...formData, password: e.target.value})}
              />
            </div>
          </div>

          <button type="submit" className="w-full bg-[#00a852] hover:bg-green-700 text-white font-bold py-4.5 rounded-2xl flex items-center justify-center gap-2 transition-all shadow-lg shadow-green-100 mt-6 active:scale-95">
            SIGN UP <ArrowRight size={20} />
          </button>
        </form>

        <div className="mt-10 text-center">
          <p className="text-slate-400 text-sm font-medium">
            Already a member? <Link to="/login" className="text-green-600 font-bold ml-1 hover:underline">Log In</Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Signup;