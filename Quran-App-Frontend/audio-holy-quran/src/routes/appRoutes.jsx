import React from "react";
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";



// Auth Components

import Login from "../component/auth/login";

import Signup from "../component/auth/signup";



// Dashboard/Layout

import Layout from "../component/common/dashboradLayout";

import Home from "../pages/home";

import Settings from "../pages/settings";



// Quran/Bayan Features

import SurahList from "../component/feacture/quran/surahList";

import VoiceSearch from "../component/common/voiceSearch";

import SurahPlayer from "../component/feacture/quran/surahPlayer";

import BayanList from "../component/feacture/bayan/bayanList";

import BayanPlayer from "../component/feacture/bayan/bayanPlayer";

import BookmarksMain from "../component/feacture/bookmark/bookMain";

import ManzilList from "../component/feacture/manzil/ManzilList";

import CreateManzil from "../component/feacture/manzil/createManzil";

import Profile from "../component/feacture/profile/profile";

import DailyQuranPlayer from "../component/feacture/quran/dailyQuranPlayer";

import DailyBayanPlayer from "../component/feacture/bayan/dailyBayanPlayer";



const AppRoutes = () => {

  const isLoggedIn = localStorage.getItem('isLoggedIn') === 'true';



  return (

    <Router>

      <Routes>

        {/* --- Public Routes --- */}

        {/* Agar user pehle se login hai, toh login/signup pe na jane do, seedha dashboard bhej do */}

        <Route path="/login" element={isLoggedIn ? <Navigate to="/dashboard" /> : <Login />} />

        <Route path="/signup" element={isLoggedIn ? <Navigate to="/dashboard" /> : <Signup />} />

       

        {/* Root path '/' ko automatically handle karein */}

        <Route path="/" element={<Navigate to={isLoggedIn ? "/dashboard" : "/login"} />} />



        {/* --- Private Dashboard Routes --- */}

        {/* Agar user login nahi hai aur dashboard kholne ki koshish kare, toh login bhej do */}

        <Route element={isLoggedIn ? <Layout /> : <Navigate to="/login" />}>

          <Route path="/dashboard" element={<Home />} />

          <Route path="/quran" element={<SurahList />} />

          <Route path="/surah/:id" element={<SurahPlayer />} />

          <Route path="/bayan" element={<BayanList />} />

          <Route path="/bayan-player/:id" element={<BayanPlayer />} />

          <Route path="/settings" element={<Settings />} />

          <Route path="/voice-search" element={<VoiceSearch />} />

          <Route path="/bookmarks" element={<BookmarksMain />} />

          <Route path="/manzil" element={<ManzilList />} />

          <Route path="/create-manzil" element={<CreateManzil />} />

          <Route path="/surah/chain/:id" element={<SurahPlayer />} />

          <Route path="/daily-quran" element={<DailyQuranPlayer />} />

          <Route path="/daily-bayan/:id" element={<DailyBayanPlayer />} />

          <Route path="/profile" element={<Profile />} />

        </Route>



        {/* 404 */}

        <Route path="*" element={

          <div className="flex flex-col items-center justify-center h-screen bg-slate-50">

            <h1 className="text-4xl font-bold text-green-600">404</h1>

            <p className="text-slate-500">Opps! Page not found.</p>

          </div>

        } />

      </Routes>

    </Router>

  );

};



export default AppRoutes;