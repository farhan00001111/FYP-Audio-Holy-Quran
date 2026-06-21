// // // // import React, { useState, useEffect } from 'react';
// // // // import { 
// // // //   User, 
// // // //   Mail, 
// // // //   ChevronLeft, 
// // // //   Settings, 
// // // //   Camera, 
// // // //   IdCard,
// // // //   CheckCircle
// // // // } from 'lucide-react';
// // // // import { useNavigate, useOutletContext } from 'react-router-dom';

// // // // const Profile = () => {
// // // //   const navigate = useNavigate();
// // // //   const [darkMode] = useOutletContext();
  
// // // //   // Local storage se user data nikalna
// // // //   const user = JSON.parse(localStorage.getItem('user')) || {
// // // //     name: "Farhan Noor",
// // // //     email: "user@quranapp.com",
// // // //     id: "02063221687969487921"
// // // //   };

// // // //   const [fullName, setFullName] = useState(user.name || user.Name);
// // // //   const [isSaved, setIsSaved] = useState(false);

// // // //   const handleSave = () => {
// // // //     setIsSaved(true);
// // // //     setTimeout(() => setIsSaved(false), 3000);
// // // //     // Yahan aap API call kar sakte hain profile update ke liye
// // // //     console.log("Profile Updated:", fullName);
// // // //   };

// // // //   return (
// // // //     <div className={`min-h-screen ${darkMode ? 'bg-slate-950' : 'bg-[#f1f8f1]'} p-4 md:p-10`}>
// // // //       <div className="max-w-2xl mx-auto">
        
// // // //         {/* Header Navigation */}
// // // //         <div className="flex items-center justify-between mb-8">
// // // //           <button 
// // // //             onClick={() => navigate(-1)} 
// // // //             className={`p-2 rounded-full ${darkMode ? 'bg-slate-900 text-white' : 'bg-white text-slate-600 shadow-sm'}`}
// // // //           >
// // // //             <ChevronLeft size={24} />
// // // //           </button>
// // // //           <h1 className={`text-xl font-black ${darkMode ? 'text-white' : 'text-slate-800'}`}>User Profile</h1>
// // // //           <div className="w-10"></div>
// // // //         </div>

// // // //         {/* 1. Profile Info Card */}
// // // //         <div className={`${darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-white'} rounded-[2.5rem] p-8 shadow-xl shadow-green-900/5 mb-6 text-center border relative overflow-hidden`}>
// // // //           {/* Large User Icon */}
// // // //           <div className="relative w-32 h-32 mx-auto mb-6">
// // // //             <div className={`w-full h-full rounded-full flex items-center justify-center ${darkMode ? 'bg-slate-800 text-green-500' : 'bg-green-50 text-green-600'}`}>
// // // //               <User size={60} />
// // // //             </div>
// // // //             <button className="absolute bottom-1 right-1 p-2 bg-green-600 text-white rounded-full border-4 border-white shadow-lg">
// // // //               <Camera size={16} />
// // // //             </button>
// // // //           </div>

// // // //           <h2 className={`text-2xl font-black ${darkMode ? 'text-white' : 'text-slate-800'}`}>{fullName}</h2>
// // // //           <p className="text-slate-400 font-bold text-sm mb-6">{user.email}</p>

// // // //           {/* Unique ID Box */}
// // // //           <div className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-[10px] font-bold ${darkMode ? 'bg-slate-800 text-slate-400' : 'bg-slate-100 text-slate-500'}`}>
// // // //             <IdCard size={14} />
// // // //             <span>Your Unique ID: {user.id || 'N/A'}</span>
// // // //           </div>
// // // //         </div>

// // // //         {/* 2. Edit Details Form */}
// // // //         <div className={`${darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-white'} rounded-[2.5rem] p-8 shadow-xl shadow-green-900/5 border`}>
// // // //           <div className="flex items-center gap-2 text-green-600 font-black uppercase tracking-widest text-xs mb-8">
// // // //             <Settings size={18} />
// // // //             <span>Edit Details</span>
// // // //           </div>

// // // //           <div className="space-y-6">
// // // //             {/* Full Name Input */}
// // // //             <div>
// // // //               <label className={`text-[10px] font-black uppercase tracking-widest mb-2 block ${darkMode ? 'text-slate-500' : 'text-slate-400'}`}>
// // // //                 <div className="flex items-center gap-1">
// // // //                   <User size={12} /> Full Name
// // // //                 </div>
// // // //               </label>
// // // //               <input 
// // // //                 type="text" 
// // // //                 value={fullName}
// // // //                 onChange={(e) => setFullName(e.target.value)}
// // // //                 className={`w-full p-4 rounded-2xl border font-bold focus:ring-2 focus:ring-green-500 outline-none transition-all ${
// // // //                   darkMode ? 'bg-slate-800 border-slate-700 text-white' : 'bg-white border-slate-100 text-slate-800'
// // // //                 }`}
// // // //                 placeholder="Enter your name"
// // // //               />
// // // //             </div>

// // // //             {/* Email Input (Read Only) */}
// // // //             <div>
// // // //               <label className={`text-[10px] font-black uppercase tracking-widest mb-2 block ${darkMode ? 'text-slate-500' : 'text-slate-400'}`}>
// // // //                 <div className="flex items-center gap-1">
// // // //                   <Mail size={12} /> Email Address (Read Only)
// // // //                 </div>
// // // //               </label>
// // // //               <input 
// // // //                 type="email" 
// // // //                 value={user.email}
// // // //                 readOnly
// // // //                 className={`w-full p-4 rounded-2xl border font-bold opacity-60 cursor-not-allowed ${
// // // //                   darkMode ? 'bg-slate-950 border-slate-800 text-slate-500' : 'bg-slate-50 border-slate-100 text-slate-500'
// // // //                 }`}
// // // //               />
// // // //             </div>

// // // //             {/* Save Button */}
// // // //             <button 
// // // //               onClick={handleSave}
// // // //               className={`w-full py-5 rounded-2xl font-black text-lg shadow-lg transition-all flex items-center justify-center gap-2 active:scale-95 ${
// // // //                 isSaved 
// // // //                 ? 'bg-blue-600 text-white' 
// // // //                 : 'bg-green-600 text-white hover:bg-green-700 shadow-green-200'
// // // //               }`}
// // // //             >
// // // //               {isSaved ? (
// // // //                 <>
// // // //                   <CheckCircle size={24} /> Profile Saved!
// // // //                 </>
// // // //               ) : (
// // // //                 'Save Profile'
// // // //               )}
// // // //             </button>
// // // //           </div>
// // // //         </div>

// // // //       </div>
// // // //     </div>
// // // //   );
// // // // };

// // // // export default Profile;
// // // import React, { useState } from 'react';
// // // import { User, Mail, ChevronLeft, Settings, Camera, IdCard, CheckCircle } from 'lucide-react';
// // // import { useNavigate, useOutletContext } from 'react-router-dom';

// // // const Profile = () => {
// // //   const navigate = useNavigate();
// // //   const [darkMode] = useOutletContext();
// // //   const user = JSON.parse(localStorage.getItem('user'));
// // //   const [fullName, setFullName] = useState(user?.name || '');
// // //   const [isSaved, setIsSaved] = useState(false);

// // //   const handleSave = async () => {
// // //     try {
// // //       const response = await fetch(`http://127.0.0.1:8000/update-profile/${user.profileid}`, {
// // //         method: 'PUT',
// // //         headers: { 'Content-Type': 'application/json' },
// // //         body: JSON.stringify({ name: fullName }),
// // //       });
// // //       if (response.ok) {
// // //         localStorage.setItem('user', JSON.stringify({ ...user, name: fullName }));
// // //         setIsSaved(true);
// // //         setTimeout(() => setIsSaved(false), 2000);
// // //       }
// // //     } catch (err) { alert("Save failed!"); }
// // //   };

// // //   return (
// // //     <div className={`min-h-screen ${darkMode ? 'bg-slate-950' : 'bg-[#f1f8f1]'} p-4 md:p-10`}>
// // //       <div className="max-w-2xl mx-auto">
// // //         <div className="flex items-center justify-between mb-8">
// // //           <button onClick={() => navigate(-1)} className="p-2 rounded-full bg-white shadow-sm"><ChevronLeft /></button>
// // //           <h1 className="text-xl font-black">User Profile</h1>
// // //           <div className="w-10"></div>
// // //         </div>

// // //         <div className="bg-white rounded-[2.5rem] p-8 shadow-xl text-center mb-6 border">
// // //           <div className="w-32 h-32 bg-green-50 rounded-full flex items-center justify-center mx-auto mb-4 border-4 border-green-500">
// // //             <User size={60} className="text-green-600" />
// // //           </div>
// // //           <h2 className="text-2xl font-black">{fullName}</h2>
// // //           <p className="text-slate-400 font-bold">{user?.email}</p>
// // //           <div className="mt-4 bg-slate-100 p-2 rounded-xl text-[10px] font-bold">Your Unique ID: {user?.profileid}</div>
// // //         </div>

// // //         <div className="bg-white rounded-[2.5rem] p-8 shadow-xl border">
// // //           <h3 className="text-green-600 font-black mb-6">EDIT DETAILS</h3>
// // //           <div className="space-y-4">
// // //             <input className="w-full p-4 border rounded-2xl font-bold" value={fullName} onChange={(e) => setFullName(e.target.value)} />
// // //             <input className="w-full p-4 border rounded-2xl bg-slate-50 opacity-60" value={user?.email} readOnly />
// // //             <button onClick={handleSave} className={`w-full py-5 rounded-2xl font-black text-white ${isSaved ? 'bg-blue-600' : 'bg-green-600'}`}>
// // //               {isSaved ? "Saved!" : "Save Profile"}
// // //             </button>
// // //           </div>
// // //         </div>
// // //       </div>
// // //     </div>
// // //   );
// // // };

// // // export default Profile;
// // import React, { useState, useRef } from 'react';
// // import { User, Mail, ChevronLeft, Settings, Camera, IdCard, CheckCircle } from 'lucide-react';
// // import { useNavigate, useOutletContext } from 'react-router-dom';

// // const Profile = () => {
// //   const navigate = useNavigate();
// //   const fileInputRef = useRef(null); // File picker ko trigger karne ke liye
// //   const [darkMode] = useOutletContext();
// //   const user = JSON.parse(localStorage.getItem('user'));
  
// //   const [fullName, setFullName] = useState(user?.name || '');
// //   const [profilePic, setProfilePic] = useState(user?.profilepic || null); // DB se pic url
// //   const [isSaved, setIsSaved] = useState(false);

// //   // 1. Name Update Function
// //   const handleSave = async () => {
// //     try {
// //       const response = await fetch(`http://127.0.0.1:8000/update-profile/${user.profileid}`, {
// //         method: 'PUT',
// //         headers: { 'Content-Type': 'application/json' },
// //         body: JSON.stringify({ name: fullName }),
// //       });
// //       if (response.ok) {
// //         localStorage.setItem('user', JSON.stringify({ ...user, name: fullName }));
// //         setIsSaved(true);
// //         setTimeout(() => setIsSaved(false), 2000);
// //       }
// //     } catch (err) { alert("Save failed!"); }
// //   };

// //   // 2. Profile Pic Upload Function
// //   const handleImageUpload = async (e) => {
// //     const file = e.target.files[0];
// //     if (!file) return;

// //     const formData = new FormData();
// //     formData.append('file', file);

// //     try {
// //       const response = await fetch(`http://127.0.0.1:8000/upload-profile-pic/${user.profileid}`, {
// //         method: 'POST',
// //         body: formData,
// //       });
// //       const result = await response.json();

// //       if (result.success) {
// //         setProfilePic(result.profilepic);
// //         // Local storage update taake reload pe pic na jaye
// //         localStorage.setItem('user', JSON.stringify({ ...user, profilepic: result.profilepic }));
// //         alert("Picture Updated!");
// //       }
// //     } catch (err) {
// //       alert("Upload failed!");
// //     }
// //   };

// //   return (
// //     <div className={`min-h-screen ${darkMode ? 'bg-slate-950' : 'bg-[#f1f8f1]'} p-4 md:p-10`}>
// //       <div className="max-w-2xl mx-auto">
        
// //         {/* Hidden File Input */}
// //         <input 
// //           type="file" 
// //           ref={fileInputRef} 
// //           className="hidden" 
// //           accept="image/*" 
// //           onChange={handleImageUpload} 
// //         />

// //         <div className="flex items-center justify-between mb-8">
// //           <button onClick={() => navigate(-1)} className="p-2 rounded-full bg-white shadow-sm text-slate-600"><ChevronLeft /></button>
// //           <h1 className={`text-xl font-black ${darkMode ? 'text-white' : 'text-slate-800'}`}>User Profile</h1>
// //           <div className="w-10"></div>
// //         </div>

// //         {/* Profile Card - Design Same Rakha Hai */}
// //         <div className={`${darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-white'} rounded-[2.5rem] p-8 shadow-xl text-center mb-6 border`}>
// //           <div className="relative w-32 h-32 mx-auto mb-4">
// //             <div className="w-full h-full rounded-full flex items-center justify-center mx-auto border-4 border-green-500 overflow-hidden bg-green-50">
// //               {profilePic ? (
// //                 <img src={profilePic} alt="Profile" className="w-full h-full object-cover" />
// //               ) : (
// //                 <User size={60} className="text-green-600" />
// //               )}
// //             </div>
// //             {/* Camera Button added on top of pic */}
// //             <button 
// //               onClick={() => fileInputRef.current.click()}
// //               className="absolute bottom-0 right-0 p-2 bg-green-600 text-white rounded-full border-4 border-white shadow-md hover:bg-green-700 transition-all"
// //             >
// //               <Camera size={16} />
// //             </button>
// //           </div>
          
// //           <h2 className={`text-2xl font-black ${darkMode ? 'text-white' : 'text-slate-800'}`}>{fullName}</h2>
// //           <p className="text-slate-400 font-bold">{user?.email}</p>
// //           <div className={`mt-4 ${darkMode ? 'bg-slate-800 text-slate-400' : 'bg-slate-100 text-slate-500'} p-2 rounded-xl text-[10px] font-bold`}>
// //             Your Unique ID: {user?.profileid}
// //           </div>
// //         </div>

// //         {/* Edit Details - Design Same Rakha Hai */}
// //         <div className={`${darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-white'} rounded-[2.5rem] p-8 shadow-xl border`}>
// //           <h3 className="text-green-600 font-black mb-6 uppercase tracking-widest text-xs">Edit Details</h3>
// //           <div className="space-y-4">
// //             <input 
// //               className={`w-full p-4 border rounded-2xl font-bold outline-none focus:border-green-500 ${darkMode ? 'bg-slate-800 border-slate-700 text-white' : 'bg-white border-slate-100 text-slate-800'}`} 
// //               value={fullName} 
// //               onChange={(e) => setFullName(e.target.value)} 
// //             />
// //             <input 
// //               className={`w-full p-4 border rounded-2xl bg-slate-50 opacity-60 outline-none ${darkMode ? 'bg-slate-950 border-slate-800 text-slate-500' : 'bg-slate-50 border-slate-100 text-slate-500'}`} 
// //               value={user?.email} 
// //               readOnly 
// //             />
// //             <button 
// //               onClick={handleSave} 
// //               className={`w-full py-5 rounded-2xl font-black text-white transition-all active:scale-95 ${isSaved ? 'bg-blue-600' : 'bg-green-600 hover:bg-green-700'}`}
// //             >
// //               {isSaved ? "Saved!" : "Save Profile"}
// //             </button>
// //           </div>
// //         </div>
// //       </div>
// //     </div>
// //   );
// // };

// // export default Profile;
// import React, { useState, useRef } from 'react';
// import { User, ChevronLeft, Camera } from 'lucide-react';
// import { useNavigate, useOutletContext } from 'react-router-dom';

// const Profile = () => {
//   const navigate = useNavigate();
//   const fileInputRef = useRef(null);
//   const [darkMode] = useOutletContext();
//   const user = JSON.parse(localStorage.getItem('user'));
  
//   const [fullName, setFullName] = useState(user?.name || '');
//   const [profilePic, setProfilePic] = useState(user?.profilepic || null);
//   const [isSaved, setIsSaved] = useState(false);

//   const handleImageUpload = async (e) => {
//     const file = e.target.files[0];
//     if (!file) return;

//     const formData = new FormData();
//     formData.append('file', file);

//     try {
//       const response = await fetch(`http://127.0.0.1:8000/upload-profile-pic/${user.profileid}`, {
//         method: 'POST',
//         body: formData,
//       });
//       const result = await response.json();

//       if (result.success) {
//         const updatedUser = { ...user, profilepic: result.profilepic };
//         localStorage.setItem('user', JSON.stringify(updatedUser));
//         setProfilePic(result.profilepic);
        
//         // Header ko update karne ke liye event
//         window.dispatchEvent(new Event('storage')); 
//         alert("Picture Updated!");
//       }
//     } catch (err) { alert("Upload failed!"); }
//   };

//   return (
//     <div className={`min-h-screen ${darkMode ? 'bg-slate-950' : 'bg-[#f1f8f1]'} p-4 md:p-10`}>
//       <div className="max-w-2xl mx-auto">
//         <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={handleImageUpload} />

//         <div className="flex items-center justify-between mb-8">
//           <button onClick={() => navigate(-1)} className="p-2 rounded-full bg-white shadow-sm"><ChevronLeft /></button>
//           <h1 className="text-xl font-black">User Profile</h1>
//           <div className="w-10"></div>
//         </div>

//         <div className="bg-white rounded-[2.5rem] p-8 shadow-xl text-center mb-6 border">
//           <div className="relative w-32 h-32 mx-auto mb-4">
//             <div className="w-full h-full rounded-full flex items-center justify-center border-4 border-green-500 overflow-hidden bg-green-50">
//               {profilePic ? <img src={profilePic} className="w-full h-full object-cover" /> : <User size={60} className="text-green-600" />}
//             </div>
//             <button onClick={() => fileInputRef.current.click()} className="absolute bottom-0 right-0 p-2 bg-green-600 text-white rounded-full border-4 border-white"><Camera size={16} /></button>
//           </div>
//           <h2 className="text-2xl font-black">{fullName}</h2>
//           <p className="text-slate-400 font-bold">{user?.email}</p>
//           <div className="mt-4 bg-slate-100 p-2 rounded-xl text-[10px] font-bold">Your Unique ID: {user?.profileid}</div>
//         </div>

//         <div className="bg-white rounded-[2.5rem] p-8 shadow-xl border">
//           <h3 className="text-green-600 font-black mb-6">EDIT DETAILS</h3>
//           <div className="space-y-4">
//             <input className="w-full p-4 border rounded-2xl font-bold" value={fullName} onChange={(e) => setFullName(e.target.value)} />
//             <input className="w-full p-4 border rounded-2xl bg-slate-50 opacity-60" value={user?.email} readOnly />
//             <button onClick={() => {/* handleSave logic */}} className={`w-full py-5 rounded-2xl font-black text-white ${isSaved ? 'bg-blue-600' : 'bg-green-600'}`}>
//               {isSaved ? "Saved!" : "Save Profile"}
//             </button>
//           </div>
//         </div>
//       </div>
//     </div>
//   );
// };

// export default Profile;
import React, { useState, useRef } from 'react';
import { User, ChevronLeft, Camera } from 'lucide-react';
import { useNavigate, useOutletContext } from 'react-router-dom';

const Profile = () => {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);
  const [darkMode] = useOutletContext();
  
  // LocalStorage se user uthayen
  const user = JSON.parse(localStorage.getItem('user'));
  
  const [fullName, setFullName] = useState(user?.name || '');
  const [profilePic, setProfilePic] = useState(user?.profilepic || null);
  const [isSaved, setIsSaved] = useState(false);

  // --- 1. NAME UPDATE FUNCTION (Save Profile Button) ---
  const handleSave = async () => {
    try {
      const response = await fetch(`http://127.0.0.1:8000/update-profile/${user.profileid}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: fullName }), // Backend model ke mutabiq
      });

      if (response.ok) {
        // A. LocalStorage update karein taake refresh par purana naam na aaye
        const updatedUser = { ...user, name: fullName };
        localStorage.setItem('user', JSON.stringify(updatedUser));
        
        // B. Navbar/Layout ko batane ke liye event trigger karein
        window.dispatchEvent(new Event('storage'));

        // C. Button ka status change karein
        setIsSaved(true);
        setTimeout(() => setIsSaved(false), 2000);
      } else {
        alert("Server error: Could not update name.");
      }
    } catch (err) {
      console.error(err);
      alert("Failed to connect to server!");
    }
  };

  // --- 2. IMAGE UPLOAD FUNCTION ---
  const handleImageUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await fetch(`http://127.0.0.1:8000/upload-profile-pic/${user.profileid}`, {
        method: 'POST',
        body: formData,
      });
      const result = await response.json();

      if (result.success) {
        const updatedUser = { ...user, profilepic: result.profilepic };
        localStorage.setItem('user', JSON.stringify(updatedUser));
        setProfilePic(result.profilepic);
        
        // Header/Layout ko update karne ke liye notification
        window.dispatchEvent(new Event('storage')); 
        alert("Profile Picture Updated!");
      }
    } catch (err) {
      alert("Upload failed! Check backend connection.");
    }
  };

  return (
    <div className={`min-h-screen ${darkMode ? 'bg-slate-950 text-white' : 'bg-[#f1f8f1] text-slate-800'} p-4 md:p-10`}>
      <div className="max-w-2xl mx-auto">
        
        {/* Hidden File Input */}
        <input 
          type="file" 
          ref={fileInputRef} 
          className="hidden" 
          accept="image/*" 
          onChange={handleImageUpload} 
        />

        <div className="flex items-center justify-between mb-8">
          <button onClick={() => navigate(-1)} className={`p-2 rounded-full shadow-sm ${darkMode ? 'bg-slate-900 text-white' : 'bg-white text-slate-600'}`}>
            <ChevronLeft />
          </button>
          <h1 className="text-xl font-black">User Profile</h1>
          <div className="w-10"></div>
        </div>

        {/* Profile Card */}
        <div className={`${darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-transparent'} rounded-[2.5rem] p-8 shadow-xl text-center mb-6 border`}>
          <div className="relative w-32 h-32 mx-auto mb-4">
            <div className="w-full h-full rounded-full flex items-center justify-center border-4 border-green-500 overflow-hidden bg-green-50">
              {profilePic ? (
                <img src={profilePic} alt="Profile" className="w-full h-full object-cover" />
              ) : (
                <User size={60} className="text-green-600" />
              )}
            </div>
            <button 
              onClick={() => fileInputRef.current.click()} 
              className="absolute bottom-0 right-0 p-2 bg-green-600 text-white rounded-full border-4 border-white shadow-md hover:bg-green-700 transition-all"
            >
              <Camera size={16} />
            </button>
          </div>
          <h2 className="text-2xl font-black">{fullName}</h2>
          <p className="text-slate-400 font-bold">{user?.email}</p>
          <div className={`mt-4 ${darkMode ? 'bg-slate-800' : 'bg-slate-100'} p-2 rounded-xl text-[10px] font-bold`}>
            Your Unique ID: {user?.profileid}
          </div>
        </div>

        {/* Edit Details Section */}
        <div className={`${darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-transparent'} rounded-[2.5rem] p-8 shadow-xl border`}>
          <h3 className="text-green-600 font-black mb-6 uppercase tracking-widest text-xs text-left">Edit Details</h3>
          <div className="space-y-4">
            <div className="text-left">
               <label className="text-[10px] font-black text-slate-400 ml-1">FULL NAME</label>
               <input 
                 className={`w-full p-4 border rounded-2xl font-bold outline-none focus:border-green-500 mt-1 ${darkMode ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-100'}`} 
                 value={fullName} 
                 onChange={(e) => setFullName(e.target.value)} 
               />
            </div>
            
            <div className="text-left">
               <label className="text-[10px] font-black text-slate-400 ml-1">EMAIL ADDRESS (READ ONLY)</label>
               <input 
                 className={`w-full p-4 border rounded-2xl bg-slate-50 opacity-60 outline-none mt-1 ${darkMode ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-100 text-slate-500'}`} 
                 value={user?.email} 
                 readOnly 
               />
            </div>

            <button 
              onClick={handleSave} 
              className={`w-full py-5 rounded-2xl font-black text-white transition-all active:scale-95 shadow-lg ${isSaved ? 'bg-blue-600' : 'bg-green-600 hover:bg-green-700 shadow-green-100'}`}
            >
              {isSaved ? "Profile Saved!" : "Save Profile Changes"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Profile;