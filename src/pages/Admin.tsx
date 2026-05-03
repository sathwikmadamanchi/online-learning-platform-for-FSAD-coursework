import React, { useState, useEffect } from 'react';
import { collection, getDocs, addDoc, updateDoc, deleteDoc, doc, setDoc, query, orderBy, limit } from 'firebase/firestore';
import { initializeApp } from 'firebase/app';
import { getAuth, createUserWithEmailAndPassword, signOut } from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';
import { db } from '../firebase/firebase';
import { Pencil, Trash2, Plus, GripVertical, Database, UserPlus, Users, BookOpen, Clock } from 'lucide-react';
import { CourseCurriculumManager } from '../components/CourseCurriculumManager';
import { useAuth } from '../contexts/AuthContext';

const AdminStatsWidgets = ({ appRole }: { appRole?: string }) => {
  const [stats, setStats] = useState({ users: 0, courses: 0, recentEnrollments: 0 });

  useEffect(() => {
    const fetchStats = async () => {
      try {
        let usersCount = 0;
        if (appRole === 'admin') {
           const usersSnap = await getDocs(collection(db, 'users'));
           usersCount = usersSnap.size;
        }

        const coursesSnap = await getDocs(collection(db, 'courses'));
        
        let recentE = 0;
        if (appRole === 'admin') {
           // Enrollments list requires signed in check, but admin can see all
           const enrollSnap = await getDocs(query(collection(db, 'enrollments'), orderBy('createdAt', 'desc'), limit(10)));
           recentE = enrollSnap.size;
        }

        setStats({ users: usersCount, courses: coursesSnap.size, recentEnrollments: recentE });
      } catch (err) {
        console.error("Stats error", err);
      }
    };
    fetchStats();
  }, [appRole]);

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8 mt-2">
       {appRole === 'admin' && (
         <div className="glass-panel p-6 border-zinc-500/30 flex items-center gap-4">
           <div className="p-4 bg-blue-500/10 text-blue-400 rounded-full"><Users className="w-6 h-6" /></div>
           <div>
             <p className="text-sm text-zinc-400 font-bold uppercase tracking-wider">Total Users</p>
             <h3 className="text-3xl font-serif">{stats.users}</h3>
           </div>
         </div>
       )}
       <div className="glass-panel p-6 border-zinc-500/30 flex items-center gap-4">
         <div className="p-4 bg-purple-500/10 text-purple-400 rounded-full"><BookOpen className="w-6 h-6" /></div>
         <div>
           <p className="text-sm text-zinc-400 font-bold uppercase tracking-wider">Total Courses</p>
           <h3 className="text-3xl font-serif">{stats.courses}</h3>
         </div>
       </div>
       {appRole === 'admin' && (
         <div className="glass-panel p-6 border-zinc-500/30 flex items-center gap-4">
           <div className="p-4 bg-emerald-500/10 text-emerald-400 rounded-full"><Clock className="w-6 h-6" /></div>
           <div>
             <p className="text-sm text-zinc-400 font-bold uppercase tracking-wider">Recent Enrollments</p>
             <h3 className="text-3xl font-serif">{stats.recentEnrollments}</h3>
           </div>
         </div>
       )}
    </div>
  );
};

const StudentCredentialManager = ({ courses }: { courses: any[] }) => {
  const [students, setStudents] = useState<any[]>([]);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [selectedCourseId, setSelectedCourseId] = useState('');
  const [loading, setLoading] = useState(false);

  const fetchStudents = async () => {
    try {
      const snap = await getDocs(collection(db, 'users'));
      setStudents(snap.docs.map(d => ({ id: d.id, ...d.data() })).filter(u => u.role === 'student'));
    } catch(err) {
      console.error(err);
    }
  };

  useEffect(() => { fetchStudents(); }, []);

  const createStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password || !name) return;
    setLoading(true);
    try {
      // 1. Initialize secondary app so primary admin doesn't get signed out
      const secondaryApp = initializeApp(firebaseConfig, "SecondaryAuthApp" + Date.now());
      const secondaryAuth = getAuth(secondaryApp);
      
      const userCred = await createUserWithEmailAndPassword(secondaryAuth, email, password);
      const uid = userCred.user.uid;
      
      // 2. Add to users collection using primary DB context (Admin rights)
      await setDoc(doc(db, 'users', uid), {
        email, name, role: 'student', createdAt: Date.now()
      });

      // 3. Assign generic course if selected
      if (selectedCourseId) {
        await addDoc(collection(db, 'enrollments'), {
          userId: uid, courseId: selectedCourseId, status: 'In Progress', progress: 0, completedMaterials: [], createdAt: Date.now(), completedAt: 0
        });
      }

      await signOut(secondaryAuth);
      alert('Student created successfully!');
      setEmail(''); setPassword(''); setName(''); setSelectedCourseId('');
      fetchStudents();
    } catch (err: any) {
      if (err.code === 'auth/operation-not-allowed') {
        alert('ERROR: Email/Password login is not enabled in Firebase Console. Please enable it to create students.');
      } else {
        alert('Failed to student: ' + err.message);
      }
    }
    setLoading(false);
  };

  return (
    <div className="grid lg:grid-cols-3 gap-8 mt-12 pt-12 border-t border-white/10">
        <div className="glass-panel p-6 border-zinc-500/30">
          <div className="flex items-center gap-2 mb-4 text-blue-400">
             <UserPlus className="w-5 h-5"/>
             <h2 className="text-xl font-bold uppercase">ADD STUDENT</h2>
          </div>
          <form onSubmit={createStudent} className="flex flex-col gap-4 text-sm">
            <input required type="text" placeholder="Full Name" value={name} onChange={e=>setName(e.target.value)} className="bg-zinc-900/50 border border-white/10 px-3 py-2 rounded text-white outline-none focus:border-zinc-500" />
            <input required type="email" placeholder="Student Email" value={email} onChange={e=>setEmail(e.target.value)} className="bg-zinc-900/50 border border-white/10 px-3 py-2 rounded text-white outline-none focus:border-zinc-500" />
            <input required type="password" placeholder="Temporary Password" value={password} onChange={e=>setPassword(e.target.value)} className="bg-zinc-900/50 border border-white/10 px-3 py-2 rounded text-white outline-none focus:border-zinc-500" />
            <select value={selectedCourseId} onChange={e=>setSelectedCourseId(e.target.value)} className="bg-zinc-900/50 border border-white/10 px-3 py-2 rounded text-white outline-none focus:border-zinc-500">
              <option value="">-- Optional: Assign Course --</option>
              {courses.map(c => <option key={c.id} value={c.id}>{c.title}</option>)}
            </select>
            <button disabled={loading} type="submit" className="bg-blue-600 hover:bg-blue-500 text-white font-bold py-2 rounded shadow-lg mt-2 disabled:opacity-50">
               {loading ? "CREATING..." : "CREATE CREDENTIALS"}
            </button>
          </form>
        </div>

        <div className="lg:col-span-2 glass-panel p-6 border-white/10">
          <h2 className="text-xl font-bold mb-4 uppercase">REGISTERED STUDENTS</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/10 text-xs text-white/50 tracking-[2px] uppercase">
                  <th className="py-2">NAME</th>
                  <th className="py-2">EMAIL</th>
                  <th className="py-2">JOINED</th>
                </tr>
              </thead>
              <tbody>
                {students.length === 0 ? <tr><td colSpan={3} className="py-4 text-center text-white/50">No students found.</td></tr> : null}
                {students.map(s => (
                  <tr key={s.id} className="border-b border-white/5 hover:bg-white/[0.02]">
                    <td className="py-3 font-semibold text-sm">{s.name}</td>
                    <td className="py-3 text-sm text-blue-400">{s.email}</td>
                    <td className="py-3 text-sm text-white/60">{new Date(s.createdAt).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
    </div>
  );
};

export function Admin() {
  const { user } = useAuth();
  const [courses, setCourses] = useState<any[]>([]);
  const [form, setForm] = useState({ id: '', title: '', description: '', price: 0, level: 'Beginner', credits: 1, prerequisiteId: '', image: '' });
  const [isEditing, setIsEditing] = useState(false);

  const fetchCourses = async () => {
    const snap = await getDocs(collection(db, 'courses'));
    setCourses(snap.docs.map(d => ({ id: d.id, ...d.data() })));
  };

  useEffect(() => { fetchCourses(); }, []);

  const saveCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const data = { ...form, price: Number(form.price), credits: Number(form.credits), updatedAt: Date.now() };
      delete data.id;
      if (isEditing) {
        await updateDoc(doc(db, 'courses', form.id), data);
      } else {
        await addDoc(collection(db, 'courses'), { ...data, createdAt: Date.now() });
      }
      fetchCourses();
      resetForm();
    } catch (err: any) { alert(err.message); }
  };

  const editCourse = (c: any) => { setForm(c); setIsEditing(true); };
  const deleteCourseSelected = async (id: string) => {
    if (confirm('Delete this course?')) {
      await deleteDoc(doc(db, 'courses', id));
      fetchCourses();
    }
  };

  const resetForm = () => { setForm({ id: '', title: '', description: '', price: 0, level: 'Beginner', credits: 1, prerequisiteId: '', image: '' }); setIsEditing(false); };

  const seedData = async () => {
    if (!confirm("This will inject sample courses into the database. Proceed?")) return;
    try {
      // Course 1
      const c1Ref = await addDoc(collection(db, 'courses'), {
        title: "Introduction to Secure Tracking",
        description: "Learn the fundamentals of cryptographic data validation and secure logging.",
        price: 0, level: "Beginner", credits: 5, prerequisiteId: "", image: "",
        createdAt: Date.now(), updatedAt: Date.now()
      });
      const ch1Ref = await addDoc(collection(db, 'chapters'), {
        courseId: c1Ref.id, title: "Cryptography Basics", orderIndex: 0, createdAt: Date.now()
      });
      await addDoc(collection(db, 'materials'), {
        chapterId: ch1Ref.id, courseId: c1Ref.id, type: "note", title: "DSA & ECDSA Primer",
        url: "", content: "Digital Signature Algorithm (DSA) and Elliptic Curve Digital Signature Algorithm (ECDSA) are mathematical algorithms used to digitally sign data. They ensure authenticity and data integrity.\n\nIn our tracking system, we use ECDSA with the P-256 curve via the Web Crypto API. Each action (like watching a video) is signed by the client's private key, meaning an attacker cannot forge progress logs without the private key.",
        orderIndex: 0, createdAt: Date.now()
      });
      await addDoc(collection(db, 'materials'), {
        chapterId: ch1Ref.id, courseId: c1Ref.id, type: "quiz", title: "Cryptography Basics Quiz",
        url: "", content: JSON.stringify([{ "q": "What curve do we use for ECDSA?", "options": ["P-128", "P-256", "P-512"], "answer": 1 }, { "q": "Does DSA ensure data integrity?", "options": ["Yes", "No"], "answer": 0 }]),
        orderIndex: 1, createdAt: Date.now()
      });

      // Course 2
      const c2Ref = await addDoc(collection(db, 'courses'), {
        title: "Advanced Data Integrity",
        description: "Implementing Subresource Integrity and Zero-Trust Architectures.",
        price: 0, level: "Advanced", credits: 10, prerequisiteId: c1Ref.id, image: "",
        createdAt: Date.now(), updatedAt: Date.now()
      });
      const ch2Ref = await addDoc(collection(db, 'chapters'), {
        courseId: c2Ref.id, title: "Zero-Trust Architecture", orderIndex: 0, createdAt: Date.now()
      });
      await addDoc(collection(db, 'materials'), {
        chapterId: ch2Ref.id, courseId: c2Ref.id, type: "video", title: "Sample Video: Secure Logging",
        url: "https://www.w3schools.com/html/mov_bbb.mp4", content: "",
        orderIndex: 0, createdAt: Date.now()
      });

      alert("Sample data injected!");
      fetchCourses();
    } catch (e: any) {
      alert("Seeding failed: " + e.message);
    }
  }

  return (
    <div className="max-w-7xl mx-auto px-6 py-12">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-serif font-bold text-zinc-400 uppercase">CONTROL PANEL {user?.appRole === 'instructor' && '- INSTRUCTOR VIEW'}</h1>
        <button onClick={seedData} className="px-4 py-2 bg-blue-500/20 text-blue-400 border border-blue-500/50 hover:bg-blue-500/30 font-bold uppercase rounded flex items-center gap-2 text-xs tracking-widest">
           <Database className="w-4 h-4"/> Seed Sample Courses
        </button>
      </div>
      <AdminStatsWidgets appRole={user?.appRole} />
      <div className="grid lg:grid-cols-3 gap-8">
        <div className="glass-panel p-6 border-zinc-500/30">
          <h2 className="text-xl font-bold mb-4">{isEditing ? "EDIT RECORD" : "NEW REGISTRATION"}</h2>
          <form onSubmit={saveCourse} className="flex flex-col gap-4 text-sm">
            <input required placeholder="Title" value={form.title} onChange={e=>setForm({...form, title: e.target.value})} className="bg-zinc-900/50 border border-white/10 px-3 py-2 rounded text-white outline-none focus:border-zinc-500" />
            <textarea required placeholder="Description" value={form.description} onChange={e=>setForm({...form, description: e.target.value})} className="bg-zinc-900/50 border border-white/10 px-3 py-2 rounded text-white outline-none focus:border-zinc-500 h-24" />
            <div className="flex gap-4">
              <input type="number" placeholder="Price" value={form.price} onChange={e=>setForm({...form, price: Number(e.target.value)})} className="bg-zinc-900/50 border border-white/10 px-3 py-2 rounded w-full outline-none focus:border-zinc-500" />
              <input type="number" placeholder="Credits" value={form.credits} onChange={e=>setForm({...form, credits: Number(e.target.value)})} className="bg-zinc-900/50 border border-white/10 px-3 py-2 rounded w-full outline-none focus:border-zinc-500" />
            </div>
            <select value={form.level} onChange={e=>setForm({...form, level: e.target.value})} className="bg-zinc-900/50 border border-white/10 px-3 py-2 rounded text-white outline-none focus:border-zinc-500">
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
            </select>
            <select value={form.prerequisiteId} onChange={e=>setForm({...form, prerequisiteId: e.target.value})} className="bg-zinc-900/50 border border-white/10 px-3 py-2 rounded text-white outline-none focus:border-zinc-500">
              <option value="">No Prerequisite</option>
              {courses.filter(c => c.id !== form.id).map(c => <option key={c.id} value={c.id}>{c.title}</option>)}
            </select>
            <div className="flex gap-2 mt-4">
              <button type="submit" className="flex-1 bg-zinc-600 hover:bg-zinc-500 text-white font-bold py-2 rounded shadow-lg">{isEditing ? "UPDATE" : "CREATE"}</button>
              {isEditing && <button type="button" onClick={resetForm} className="px-4 bg-white/10 hover:bg-white/20 rounded">CANCEL</button>}
            </div>
          </form>
          {isEditing && <CourseCurriculumManager courseId={form.id} />}
        </div>

        <div className="lg:col-span-2 glass-panel p-6 border-white/10">
          <h2 className="text-xl font-bold mb-4">ACTIVE COURSES</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/10 text-xs text-white/50 tracking-[2px] uppercase">
                  <th className="py-2">TITLE</th>
                  <th className="py-2">CREDITS</th>
                  <th className="py-2">LEVEL</th>
                  <th className="py-2 text-right">ACTIONS</th>
                </tr>
              </thead>
              <tbody>
                {courses.map(c => (
                  <tr key={c.id} className="border-b border-white/5 hover:bg-white/[0.02]">
                    <td className="py-3 font-semibold text-sm">{c.title}</td>
                    <td className="py-3 text-sm text-blue-400">{c.credits} CR</td>
                    <td className="py-3 text-sm text-white/60">{c.level}</td>
                    <td className="py-3 flex justify-end gap-2">
                      <button onClick={() => editCourse(c)} className="p-1 hover:text-blue-400"><Pencil className="w-4 h-4"/></button>
                      <button onClick={() => deleteCourseSelected(c.id)} className="p-1 hover:text-red-400"><Trash2 className="w-4 h-4"/></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
      {user?.appRole === 'admin' && <StudentCredentialManager courses={courses} />}
    </div>
  );
}
