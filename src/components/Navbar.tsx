import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { LogOut, Rocket, User as UserIcon, Shield } from 'lucide-react';
import { cn } from '../lib/utils';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { db } from '../firebase/firebase';

export function Navbar() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [overallProgress, setOverallProgress] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    const fetchProgress = async () => {
      if (!user || user.appRole !== 'student') {
         setOverallProgress(null);
         return;
      }
      try {
        const eSnap = await getDocs(query(collection(db, 'enrollments'), where("userId", "==", user.uid)));
        if (!active) return;
        if (eSnap.empty) {
          setOverallProgress(0);
          return;
        }
        let total = 0;
        let completed = 0;
        eSnap.forEach(doc => {
          total++;
          if (doc.data().status === 'Completed') completed++;
        });
        setOverallProgress(Math.round((completed / total) * 100));
      } catch(err) {
        console.error(err);
      }
    };
    fetchProgress();
    return () => { active = false; };
  }, [user]);

  const handleSignOut = async () => {
    await signOut();
    navigate('/login');
  };

  const isAdminOrInstructor = user?.appRole === 'admin' || user?.appRole === 'instructor';
  const isStudent = user?.appRole === 'student';

  return (
    <nav className="glass-panel sticky top-0 z-50 rounded-none border-t-0 border-x-0 border-b border-white/10 px-6 py-4 relative bg-black/60 backdrop-blur-md">
      {overallProgress !== null && (
         <div className="absolute top-0 left-0 h-1 bg-gradient-to-r from-blue-600 to-green-400 opacity-80" style={{ width: `${overallProgress}%`, transition: 'width 1s ease-in-out' }} />
      )}
      <div className="max-w-7xl mx-auto flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2 group">
          <Rocket className="w-6 h-6 text-blue-400 group-hover:text-blue-300 transition-colors" />
          <span className="font-serif font-bold text-xl tracking-widest text-gradient">ANTIGRAVITY</span>
        </Link>
        
        <div className="flex items-center gap-6">
          {user ? (
            <>
              {isAdminOrInstructor ? (
                <Link to="/admin" className={cn("text-sm font-semibold tracking-wider hover:text-blue-400 transition-colors", location.pathname.startsWith('/admin') ? "text-blue-400" : "text-white/70")}>
                  {user.appRole === 'instructor' ? 'INSTRUCTOR PANEL' : 'ADMIN PANEL'}
                </Link>
              ) : (
                <Link to="/dashboard" className={cn("text-sm font-semibold tracking-wider hover:text-blue-400 transition-colors", location.pathname.startsWith('/dashboard') ? "text-blue-400" : "text-white/70")}>
                  MY DASHBOARD
                </Link>
              )}
              
              <div className="h-4 w-px bg-white/20 mx-2" />
              
              <div className="flex items-center gap-3">
                <div className="flex flex-col items-end">
                  <span className="text-xs font-semibold text-white/90">{user.email}</span>
                  <span className="text-[10px] text-blue-500 uppercase tracking-widest">{user.appRole}</span>
                </div>
                <button
                  onClick={handleSignOut}
                  className="p-2 glass-panel-hover rounded-full text-white/70 hover:text-white"
                  title="Sign Out"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            </>
          ) : (
            <div className="flex items-center gap-4">
              <Link to="/login" className="px-5 py-2 text-xs font-bold tracking-widest rounded-full border border-white/10 hover:border-blue-500/50 hover:bg-blue-500/10 transition-all text-white/90">
                STUDENT LOGIN
              </Link>
              <Link to="/admin-login" className="px-5 py-2 text-xs font-bold tracking-widest rounded-full border border-zinc-500/50 bg-zinc-500/10 hover:bg-zinc-500/30 transition-all text-zinc-200">
                ADMIN LOGIN
              </Link>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
}
