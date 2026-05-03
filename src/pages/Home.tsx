import React, { useEffect, useState, useMemo } from 'react';
import { collection, getDocs, setDoc, doc } from 'firebase/firestore';
import { db } from '../firebase/firebase';
import { useAuth } from '../contexts/AuthContext';
import { Link, useNavigate } from 'react-router-dom';
import { Search, AlertCircle, CheckCircle, SlidersHorizontal } from 'lucide-react';
import { cn } from '../lib/utils';

export function Home() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [courses, setCourses] = useState<any[]>([]);
  const [enrollments, setEnrollments] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  
  // Advanced filtering state
  const [showFilters, setShowFilters] = useState(false);
  const [filterLevel, setFilterLevel] = useState('All');
  const [filterMinCredits, setFilterMinCredits] = useState<number | ''>('');
  const [filterMaxCredits, setFilterMaxCredits] = useState<number | ''>('');
  const [filterMaxPrice, setFilterMaxPrice] = useState<number | ''>('');

  useEffect(() => {
    const fetchData = async () => {
      const cSnap = await getDocs(collection(db, 'courses'));
      const c = cSnap.docs.map(d => ({ id: d.id, ...d.data() }));
      setCourses(c);

      if (user) {
        const eSnap = await getDocs(collection(db, 'enrollments'));
        // Firestore rules only return user's enrollments or all if admin
        const e = eSnap.docs
          .map(d => ({ id: d.id, ...(d.data() as any) }))
          .filter(en => en.userId === user.uid);
        setEnrollments(e);
      }
    };
    fetchData();
  }, [user]);

  const filteredCourses = useMemo(() => {
    return courses.filter(c => {
      const matchesSearch = c.title.toLowerCase().includes(search.toLowerCase()) || c.description.toLowerCase().includes(search.toLowerCase());
      const matchesLevel = filterLevel === 'All' || c.level === filterLevel;
      const matchesMinCredits = filterMinCredits === '' || c.credits >= Number(filterMinCredits);
      const matchesMaxCredits = filterMaxCredits === '' || c.credits <= Number(filterMaxCredits);
      const matchesMaxPrice = filterMaxPrice === '' || c.price <= Number(filterMaxPrice);
      return matchesSearch && matchesLevel && matchesMinCredits && matchesMaxCredits && matchesMaxPrice;
    });
  }, [courses, search, filterLevel, filterMinCredits, filterMaxCredits, filterMaxPrice]);

  const handleEnroll = async (courseId: string) => {
    if (!user) {
      navigate('/login');
      return;
    }
    try {
      const docId = `${user.uid}_${courseId}`;
      await setDoc(doc(db, 'enrollments', docId), {
        userId: user.uid,
        courseId,
        status: 'In Progress',
        progress: 0,
        completedMaterials: [],
        createdAt: Date.now(),
        completedAt: 0
      });
      navigate('/dashboard');
    } catch (e: any) {
      alert("Failed to enroll: " + e.message);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-6 py-12">
      <div className="text-center mb-12">
        <h1 className="text-4xl md:text-6xl font-serif font-bold text-gradient mb-4">ACADEMY CATALOG</h1>
        <p className="text-white/60 max-w-2xl mx-auto text-lg">Master the cosmos with our curriculum.</p>
      </div>

      <div className="mb-8 max-w-3xl mx-auto">
        <div className="flex items-center gap-2 relative">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-white/40" />
            <input
              type="text"
              placeholder="SEARCH COURSES..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full glass-panel pl-12 pr-4 py-3 rounded-full outline-none focus:border-blue-500/50 transition-colors bg-black/50"
            />
          </div>
          <button 
             onClick={() => setShowFilters(!showFilters)}
             className={cn("p-4 rounded-full glass-panel transition-colors border", showFilters ? "bg-blue-500/20 border-blue-500/50 text-blue-400" : "border-white/10 text-white/60 hover:text-white")}
          >
             <SlidersHorizontal className="w-5 h-5" />
          </button>
        </div>

        {showFilters && (
           <div className="mt-4 glass-panel p-4 grid grid-cols-1 sm:grid-cols-4 gap-4 animate-in fade-in slide-in-from-top-2">
             <div className="flex flex-col gap-1">
                <label className="text-xs font-bold text-white/50 tracking-wider">LEVEL</label>
                <select value={filterLevel} onChange={e => setFilterLevel(e.target.value)} className="bg-black/50 border border-white/10 rounded px-2 py-1 text-sm outline-none focus:border-blue-500/50">
                   <option value="All">All</option>
                   <option value="Beginner">Beginner</option>
                   <option value="Intermediate">Intermediate</option>
                   <option value="Advanced">Advanced</option>
                </select>
             </div>
             <div className="flex flex-col gap-1">
                <label className="text-xs font-bold text-white/50 tracking-wider">MIN CREDITS</label>
                <input type="number" placeholder="Any" value={filterMinCredits} onChange={e => setFilterMinCredits(e.target.value ? Number(e.target.value) : '')} className="bg-black/50 border border-white/10 rounded px-2 py-1 text-sm outline-none focus:border-blue-500/50" />
             </div>
             <div className="flex flex-col gap-1">
                <label className="text-xs font-bold text-white/50 tracking-wider">MAX CREDITS</label>
                <input type="number" placeholder="Any" value={filterMaxCredits} onChange={e => setFilterMaxCredits(e.target.value ? Number(e.target.value) : '')} className="bg-black/50 border border-white/10 rounded px-2 py-1 text-sm outline-none focus:border-blue-500/50" />
             </div>
             <div className="flex flex-col gap-1">
                <label className="text-xs font-bold text-white/50 tracking-wider">MAX PRICE</label>
                <input type="number" placeholder="Any" value={filterMaxPrice} onChange={e => setFilterMaxPrice(e.target.value ? Number(e.target.value) : '')} className="bg-black/50 border border-white/10 rounded px-2 py-1 text-sm outline-none focus:border-blue-500/50" />
             </div>
           </div>
        )}
      </div>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredCourses.map(course => {
          const isEnrolled = enrollments.find(e => e.courseId === course.id);
          const hasPrereq = !!course.prerequisiteId;
          const prereqCourse = hasPrereq ? courses.find(c => c.id === course.prerequisiteId) : null;
          // IMPORTANT: Check if the prerequisite course enrollment status is Completed
          const prereqMet = hasPrereq ? !!enrollments.find(e => e.courseId === course.prerequisiteId && e.status === 'Completed') : true;
          const canEnroll = prereqMet;

          return (
            <div key={course.id} className="glass-panel p-6 flex flex-col hover:border-blue-500/30 transition-colors">
              <h3 className="text-xl font-bold font-serif mb-2">{course.title}</h3>
              <p className="text-sm text-white/60 mb-4 flex-1">{course.description}</p>
              
              <div className="flex flex-wrap gap-2 mb-4">
                <span className="px-2 py-1 text-xs rounded bg-white/10 text-blue-200">{course.level}</span>
                <span className="px-2 py-1 text-xs rounded bg-white/10 text-zinc-200">{course.credits} Credits</span>
                <span className="px-2 py-1 text-xs rounded bg-white/10 text-green-200">${course.price}</span>
              </div>

              {hasPrereq && prereqCourse && (
                <div className={cn("text-xs flex items-center gap-1 mb-4 p-2 rounded", prereqMet ? "bg-green-500/10 text-green-400" : "bg-red-500/10 text-red-400")}>
                  {prereqMet ? <CheckCircle className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
                  <span>Requires: {prereqCourse.title} {!prereqMet && "(Not Completed)"}</span>
                </div>
              )}

              {user?.appRole === 'admin' || user?.appRole === 'instructor' ? (
                <Link to="/admin" className="text-center w-full py-2 border border-white/20 rounded hover:bg-white/5 transition-colors text-sm uppercase tracking-widest text-white/50">Manage Course</Link>
              ) : isEnrolled ? (
                <Link to={`/course/${course.id}`} className={cn("text-center w-full py-2 rounded text-sm uppercase tracking-widest transition-colors font-bold", isEnrolled.status === 'Completed' ? "bg-green-500/20 text-green-400 border border-green-500/50" : "bg-blue-500/20 text-blue-400 border border-blue-500/50")}>
                  {isEnrolled.status} - Resume
                </Link>
              ) : (
                <button
                  onClick={() => handleEnroll(course.id)}
                  disabled={!canEnroll}
                  className={cn("w-full py-2 rounded text-sm uppercase tracking-widest font-bold transition-all", canEnroll ? "bg-blue-500 hover:bg-blue-400 text-black border border-blue-400 flex items-center justify-center gap-2 shadow-[inset_0px_2px_4px_rgba(255,255,255,0.4)]" : "bg-white/5 text-white/30 cursor-not-allowed")}
                  title={!canEnroll ? "Prerequisites not met" : ""}
                >
                  ENROLL NOW
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
