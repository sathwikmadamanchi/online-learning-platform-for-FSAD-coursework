import React, { useEffect, useState } from 'react';
import { collection, getDocs, doc, updateDoc, query, where } from 'firebase/firestore';
import { db } from '../firebase/firebase';
import { useAuth } from '../contexts/AuthContext';
import { Link } from 'react-router-dom';
import { CheckCircle, Clock } from 'lucide-react';
import { cn } from '../lib/utils';

export function Dashboard() {
  const { user } = useAuth();
  const [enrollments, setEnrollments] = useState<any[]>([]);
  const [courses, setCourses] = useState<Record<string, any>>({});
  
  useEffect(() => {
    const fetchData = async () => {
      if (!user) return;
      const [eSnap, cSnap] = await Promise.all([
        getDocs(query(collection(db, 'enrollments'), where("userId", "==", user.uid))),
        getDocs(collection(db, 'courses'))
      ]);
      const cmap: Record<string, any> = {};
      cSnap.docs.forEach(d => cmap[d.id] = { id: d.id, ...d.data() });
      setCourses(cmap);
      setEnrollments(eSnap.docs.map(d => ({ id: d.id, ...d.data() })));
    };
    fetchData();
  }, [user]);

  const toggleStatus = async (enrollmentId: string, currentStatus: string) => {
    const newStatus = currentStatus === 'Completed' ? 'In Progress' : 'Completed';
    await updateDoc(doc(db, 'enrollments', enrollmentId), { status: newStatus });
    setEnrollments(prev => prev.map(e => e.id === enrollmentId ? { ...e, status: newStatus } : e));
  };

  const totalCredits = enrollments.reduce((acc, e) => acc + (e.status === 'Completed' ? (courses[e.courseId]?.credits || 0) : 0), 0);

  return (
    <div className="max-w-7xl mx-auto px-6 py-12">
      <div className="mb-12">
        <h1 className="text-3xl md:text-5xl font-serif font-bold text-blue-400 mb-2 uppercase">COMMAND CENTER</h1>
        <p className="text-white/50 text-sm">Welcome back, {user?.email}. Your training continues.</p>
        <div className="mt-4 inline-block glass-panel px-4 py-2 border-zinc-500/30">
          <span className="text-zinc-400 font-bold tracking-widest text-sm">TOTAL XP: {totalCredits * 100}</span>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          <h2 className="text-xl font-serif text-white/80 border-b border-white/10 pb-2">ACTIVE DIRECTIVES</h2>
          {enrollments.length === 0 && <p className="text-white/40 italic">No active directives. Browse the catalog.</p>}
          {enrollments.map(en => {
            const course = courses[en.courseId];
            if (!course) return null;
            const isCompleted = en.status === 'Completed';

            return (
              <div key={en.id} className="glass-panel p-6 relative overflow-hidden">
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-4">
                  <div>
                    <h3 className="text-xl font-bold font-serif text-white">{course.title}</h3>
                    <div className="flex items-center gap-2 mt-2">
                      <button 
                        onClick={() => toggleStatus(en.id, en.status)}
                        className={cn("px-3 py-1 text-xs rounded-full cursor-pointer transition-colors border", isCompleted ? "bg-green-500/20 text-green-400 border-green-500/50 hover:bg-green-500/30" : "bg-blue-500/20 text-blue-400 border-blue-500/50 hover:bg-blue-500/30")}
                      >
                        {isCompleted ? <span className="flex items-center gap-1"><CheckCircle className="w-3 h-3"/> COMPLETED</span> : "IN PROGRESS"}
                      </button>
                      <span className="text-xs text-white/40 flex items-center gap-1"><Clock className="w-3 h-3"/> Last accessed today</span>
                    </div>
                  </div>
                  <Link to={`/course/${course.id}`} className="px-6 py-2 bg-white/[0.05] border border-white/10 hover:border-blue-400 hover:text-blue-400 transition-colors uppercase tracking-widest text-xs font-bold rounded">
                    {isCompleted ? "REVIEW" : "RESUME"}
                  </Link>
                </div>
                
                <div className="mt-4">
                  <div className="flex justify-between text-xs text-white/50 mb-1">
                    <span>PROGRESS</span>
                    <span>{en.progress || (isCompleted ? 100 : 0)}%</span>
                  </div>
                  <div className="h-1.5 w-full bg-black/50 rounded-full overflow-hidden">
                    <div className={cn("h-full transition-all duration-1000", isCompleted ? "bg-green-400" : "bg-gradient-to-r from-blue-400 to-zinc-500")} style={{ width: `${isCompleted ? 100 : Math.max(5, en.progress || 0)}%` }} />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        
        <div className="space-y-6">
          <div className="glass-panel p-6 border-red-500/20">
            <h2 className="text-sm font-bold tracking-widest text-red-400 mb-4 uppercase">URGENT BULLETINS</h2>
            <div className="space-y-4">
              <div className="text-sm border-l-2 border-red-500/50 pl-3">
                <p className="text-white/80">Complete initial assessments by 0000 hrs.</p>
                <span className="text-[10px] text-white/40 uppercase">SYSTEM ADMIN</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
