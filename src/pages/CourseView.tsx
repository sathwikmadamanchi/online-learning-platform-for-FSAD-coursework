import React, { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { collection, getDocs, doc, getDoc, updateDoc, query, where, addDoc, setDoc } from 'firebase/firestore';
import { db } from '../firebase/firebase';
import { useAuth } from '../contexts/AuthContext';
import { CheckCircle, Play, FileText, Download, Copy, Headphones, Gamepad2, Pause, Volume2, VolumeX, Maximize, Minimize, Star } from 'lucide-react';
import { cn } from '../lib/utils';
import { SecureTracker } from '../lib/crypto';

const CustomVideoPlayer = ({ url }: { url: string }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);

  useEffect(() => {
    const handleFullscreenChange = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  const togglePlay = () => {
    if (videoRef.current) {
      if (isPlaying) videoRef.current.pause();
      else videoRef.current.play();
      setIsPlaying(!isPlaying);
    }
  };

  const handleTimeUpdate = () => {
    if (videoRef.current) {
      const p = (videoRef.current.currentTime / videoRef.current.duration) * 100;
      setProgress(p || 0);
    }
  };

  const handleProgressClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (videoRef.current) {
      const rect = e.currentTarget.getBoundingClientRect();
      const pos = (e.clientX - rect.left) / rect.width;
      videoRef.current.currentTime = pos * videoRef.current.duration;
    }
  };

  const toggleMute = () => {
    if (videoRef.current) {
      videoRef.current.muted = !isMuted;
      setIsMuted(!isMuted);
    }
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const v = parseFloat(e.target.value);
    setVolume(v);
    if (videoRef.current) {
      videoRef.current.volume = v;
      if (v === 0) setIsMuted(true);
      else setIsMuted(false);
    }
  };

  const toggleFullscreen = () => {
    if (!isFullscreen) {
      containerRef.current?.requestFullscreen();
    } else {
      document.exitFullscreen();
    }
  };

  const changeSpeed = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const r = parseFloat(e.target.value);
    setPlaybackRate(r);
    if (videoRef.current) videoRef.current.playbackRate = r;
  };

  return (
    <div ref={containerRef} className="relative w-full aspect-video bg-black group flex flex-col justify-end">
      <video 
        ref={videoRef} 
        src={url} 
        className="w-full h-full object-contain absolute inset-0" 
        onClick={togglePlay}
        onTimeUpdate={handleTimeUpdate}
        onEnded={() => setIsPlaying(false)}
      />
      <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-black/80 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex flex-col gap-2">
        <div className="w-full h-2 bg-white/20 rounded cursor-pointer relative" onClick={handleProgressClick}>
          <div className="h-full bg-blue-500 rounded pointer-events-none" style={{ width: `${progress}%` }} />
        </div>
        <div className="flex items-center justify-between text-white">
          <div className="flex items-center gap-4">
            <button onClick={togglePlay} className="hover:text-blue-400">
              {isPlaying ? <Pause className="w-5 h-5"/> : <Play className="w-5 h-5"/>}
            </button>
            <div className="flex items-center gap-2 group/vol">
              <button onClick={toggleMute} className="hover:text-blue-400">
                {isMuted || volume === 0 ? <VolumeX className="w-5 h-5"/> : <Volume2 className="w-5 h-5"/>}
              </button>
              <input type="range" min="0" max="1" step="0.05" value={isMuted ? 0 : volume} onChange={handleVolumeChange} className="w-16 accent-blue-500 opacity-0 group-hover/vol:opacity-100 transition-opacity" />
            </div>
            <select value={playbackRate} onChange={changeSpeed} className="bg-transparent text-sm font-bold outline-none cursor-pointer hover:text-blue-400">
              <option value="0.5" className="bg-zinc-800">0.5x</option>
              <option value="1" className="bg-zinc-800">1x</option>
              <option value="1.5" className="bg-zinc-800">1.5x</option>
              <option value="2" className="bg-zinc-800">2x</option>
            </select>
          </div>
          <button onClick={toggleFullscreen} className="hover:text-blue-400">
            {isFullscreen ? <Minimize className="w-5 h-5"/> : <Maximize className="w-5 h-5"/>}
          </button>
        </div>
      </div>
    </div>
  );
};

const CourseReviewForm = ({ courseId, userId }: { courseId: string, userId: string }) => {
  const [rating, setRating] = useState(5);
  const [reviewText, setReviewText] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewText.trim()) return;
    try {
      await addDoc(collection(db, 'course_reviews'), {
        courseId,
        userId,
        rating,
        reviewText,
        createdAt: Date.now()
      });
      setSubmitted(true);
    } catch(err) {
      console.error(err);
      alert('Failed to submit review');
    }
  };

  if (submitted) return <div className="p-4 bg-green-500/10 text-green-400 border border-green-500/20 rounded">Thank you for your review!</div>;

  return (
    <div className="glass-panel p-6 mt-8">
      <h3 className="text-xl font-serif font-bold text-blue-400 mb-4">Course Completed! Leave a Review</h3>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div className="flex gap-2">
          {[1,2,3,4,5].map(star => (
            <button type="button" key={star} onClick={() => setRating(star)} className={cn("transition-colors", star <= rating ? "text-[#d4af37]" : "text-white/20")}>
              <Star className="w-8 h-8 fill-current" />
            </button>
          ))}
        </div>
        <textarea 
          value={reviewText} onChange={e => setReviewText(e.target.value)} 
          className="w-full bg-black/50 border border-white/10 rounded p-4 text-white outline-none focus:border-blue-500"
          placeholder="What did you think of this course?"
          rows={4}
          required
        />
        <button type="submit" className="px-6 py-2 bg-blue-500/20 text-blue-400 border border-blue-500/50 hover:bg-blue-500/30 rounded font-bold uppercase w-max tracking-widest self-end">
          Submit Review
        </button>
      </form>
    </div>
  );
};

const NoteScratchpad = ({ materialId, userId }: { materialId: string, userId: string }) => {
  const [noteId, setNoteId] = useState<string | null>(null);
  const [content, setContent] = useState('');
  const [saving, setSaving] = useState(false);
  const timeoutRef = useRef<any>(null);

  useEffect(() => {
    const fetchNote = async () => {
      const q = query(collection(db, 'user_notes'), where('userId', '==', userId), where('materialId', '==', materialId));
      const snap = await getDocs(q);
      if (!snap.empty) {
        setNoteId(snap.docs[0].id);
        setContent(snap.docs[0].data().content || '');
      } else {
        setNoteId(null);
        setContent('');
      }
    };
    fetchNote();
  }, [materialId, userId]);

  const saveNote = async (newContent: string) => {
    setSaving(true);
    try {
      if (noteId) {
        await updateDoc(doc(db, 'user_notes', noteId), { content: newContent, updatedAt: Date.now() });
      } else {
        const payload = { userId, materialId, content: newContent, updatedAt: Date.now() };
        const ref = await addDoc(collection(db, 'user_notes'), payload);
        setNoteId(ref.id);
      }
    } catch(err) {
      console.error(err);
    }
    setSaving(false);
  };

  const handleContentChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;
    setContent(val);
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(() => {
      saveNote(val);
    }, 2000); // 2 second debounce for auto-save
  };

  return (
    <div className="mt-8 border-t border-white/10 pt-8">
      <div className="flex justify-between items-center mb-4">
        <h4 className="font-serif font-bold text-white tracking-widest uppercase">Personal Scratchpad</h4>
        <span className="text-xs text-white/30">{saving ? "Saving..." : "Auto-saved"}</span>
      </div>
      <textarea 
        value={content}
        onChange={handleContentChange}
        placeholder="Type any personal notes here. They will auto-save..."
        className="w-full bg-zinc-900 border border-white/10 focus:border-blue-500 rounded p-4 text-white resize-y min-h-[200px] outline-none transition-colors"
      />
    </div>
  );
}

const QuizMaterialRenderer = ({ content, onPass }: { content: string, onPass: () => void }) => {
  const [questions, setQuestions] = useState<any[]>([]);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [submitted, setSubmitted] = useState(false);
  const [score, setScore] = useState(0);

  useEffect(() => {
    try {
      const q = JSON.parse(content);
      if (Array.isArray(q)) setQuestions(q);
    } catch(e) {}
    setSubmitted(false);
    setAnswers({});
    setScore(0);
  }, [content]);

  const handleSubmit = () => {
    let s = 0;
    questions.forEach((q, i) => {
      if (answers[i] === q.answer) s++;
    });
    setScore(s);
    setSubmitted(true);
    if (s === questions.length) {
       onPass();
    }
  };

  if(!questions.length) return <div className="text-white/50">No quiz questions available.</div>;

  return (
    <div className="space-y-6">
       {questions.map((q, i) => (
         <div key={i} className="p-4 bg-white/5 border border-white/10 rounded">
            <h3 className="font-bold mb-4">{i+1}. {q.q}</h3>
            <div className="space-y-2">
               {(q.options||[]).map((opt: string, optIdx: number) => (
                 <label key={optIdx} className="flex items-center gap-3 p-3 rounded bg-black/50 border border-white/5 cursor-pointer hover:border-blue-500/50">
                   <input type="radio" name={`q-${i}`} checked={answers[i] === optIdx} onChange={() => setAnswers({...answers, [i]: optIdx})} disabled={submitted} className="accent-blue-500" />
                   <span>{opt}</span>
                 </label>
               ))}
            </div>
            {submitted && (
              <div className={cn("mt-4 text-xs font-bold", answers[i] === q.answer ? "text-green-400" : "text-red-400")}>
                 {answers[i] === q.answer ? "Correct!" : `Incorrect. Answer is: ${(q.options||[])[q.answer]}`}
              </div>
            )}
         </div>
       ))}
       <button onClick={handleSubmit} disabled={submitted} className="w-full py-3 bg-blue-500/20 text-blue-400 font-bold uppercase rounded border border-blue-500/50 hover:bg-blue-500/30 disabled:opacity-50 transition-colors">
         {submitted ? `Score: ${score}/${questions.length} ${score === questions.length ? '(Passed)' : ''}` : "Submit Quiz"}
       </button>
    </div>
  );
};

export function CourseView() {
  const { courseId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [course, setCourse] = useState<any>(null);
  const [enrollment, setEnrollment] = useState<any>(null);
  const [chapters, setChapters] = useState<any[]>([]);
  const [materials, setMaterials] = useState<Record<string, any[]>>({});
  const [activeMaterial, setActiveMaterial] = useState<any>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      if (!user || !courseId) return;
      const c = await getDoc(doc(db, 'courses', courseId));
      if (!c.exists()) return navigate('/');
      setCourse({ id: c.id, ...c.data() });

      const eSnap = await getDocs(query(collection(db, 'enrollments'), where("userId", "==", user.uid), where("courseId", "==", courseId)));
      if (eSnap.empty) return navigate('/');
      setEnrollment({ id: eSnap.docs[0].id, ...eSnap.docs[0].data() });

      const chSnap = await getDocs(query(collection(db, 'chapters'), where("courseId", "==", courseId)));
      const chs = chSnap.docs.map(d => ({ id: d.id, ...(d.data() as any) })).sort((a: any,b: any) => a.orderIndex - b.orderIndex);
      setChapters(chs);

      const mSnap = await getDocs(query(collection(db, 'materials'), where("courseId", "==", courseId)));
      const mList = mSnap.docs.map(d => ({ id: d.id, ...(d.data() as any) })).sort((a: any,b: any) => a.orderIndex - b.orderIndex);
      
      const mDict: Record<string, any[]> = {};
      chs.forEach(c => mDict[c.id] = []);
      mList.forEach(m => {
        if(mDict[m.chapterId]) mDict[m.chapterId].push(m);
      });
      setMaterials(mDict);
      
      if (chs.length > 0 && mDict[chs[0].id]?.length > 0) {
          setActiveMaterial(mDict[chs[0].id][0]);
      }
    };
    fetchData();
  }, [user, courseId]);

  const markCompleted = async (materialId: string) => {
    if (!enrollment || !user) return;
    const comps = new Set(enrollment.completedMaterials || []);
    comps.add(materialId);
    const arr = Array.from(comps);
    
    // Cryptographically signed log
    try {
      const payload = await SecureTracker.createTrackingPayload(user.uid, 'material_completed', materialId);
      await addDoc(collection(db, 'tracking_logs'), payload);
    } catch (e) {
      console.error("Cryptographic signing failed", e);
    }

    // progress
    const totalMaterials = Object.values(materials).reduce((a: number, b: any) => a + (b?.length || 0), 0) as number;
    const progress = totalMaterials > 0 ? Math.round((arr.length / totalMaterials) * 100) : 0;
    
    await updateDoc(doc(db, 'enrollments', enrollment.id), {
      completedMaterials: arr,
      progress
    });
    setEnrollment({ ...enrollment, completedMaterials: arr, progress });
  };

  const copyText = (txt: string) => {
    navigator.clipboard.writeText(txt);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const currentProgress = enrollment?.progress || 0;

  const printCertificate = () => {
    const w = window.open('', '_blank');
    if (!w) return;
    w.document.write(`
      <html><head>
      <title>Certificate</title>
      <link href="https://fonts.googleapis.com/css2?family=Cinzel:wght@700&family=Alex+Brush&family=Montserrat:wght@400&display=swap" rel="stylesheet">
      <style>
        body { margin: 0; padding: 20px; font-family: 'Montserrat', sans-serif; background: #05050a; color: white; display:flex; align-items:center; justify-content:center; }
        .cert { border: 10px double #d4af37; padding: 60px; text-align: center; max-width: 800px; width: 100%; position: relative; background: radial-gradient(circle, #1a1a2e, #05050a); }
        h1 { font-family: 'Cinzel', serif; color: #d4af37; font-size: 3rem; margin-bottom: 10px; }
        p { font-size: 1.2rem; white-space: pre-wrap; line-height: 1.6; }
        .name { font-family: 'Alex Brush', cursive; font-size: 4rem; color: white; margin: 30px 0; }
        .seal { position: absolute; top: 40px; right: 40px; width: 80px; height: 80px; border: 2px solid #d4af37; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-family: 'Cinzel', serif; font-size: 1.5rem; color: #d4af37; }
        @media print { body { background: white; color: black; } .cert { background: white; border-color: black; } h1, .seal, .name { color: black; } }
      </style>
      </head><body>
      <div class="cert">
        <div class="seal">AG</div>
        <h1>CERTIFICATE OF EXCELLENCE</h1>
        <p>This certifies that</p>
        <div class="name">${user?.displayName || user?.email}</div>
        <p>Has successfully completed all requirements for<br><strong>${course.title}</strong></p>
        <div style="margin-top: 60px; border-top: 1px solid #d4af37; width: 250px; margin-left: auto; margin-right: auto;"></div>
        <p style="font-size: 0.9rem; margin-top: 10px; font-family: 'Cinzel', serif;">SYSTEM ADMINISTRATOR</p>
      </div>
      <script>window.print()</script>
      </body></html>
    `);
    w.document.close();
  };

  if (!course) return <div className="p-12 text-center text-white/50">Loading...</div>;

  const isCompletedMaterial = (id: string) => enrollment?.completedMaterials?.includes(id);

  return (
    <div className="flex h-[calc(100vh-64px)] overflow-hidden">
      <div className="w-80 glass-panel border-r border-white/10 overflow-y-auto flex-shrink-0 bg-[#05050a]/90">
        <div className="p-6">
          <h2 className="font-serif font-bold text-lg mb-2">{course.title}</h2>
          <div className="h-2 w-full bg-black/50 rounded-full overflow-hidden mb-1">
            <div className="h-full bg-blue-400 transition-all duration-1000" style={{ width: `${currentProgress}%` }} />
          </div>
          <span className="text-[10px] text-white/50">{currentProgress}% Complete</span>
          {currentProgress >= 100 && (
            <button onClick={printCertificate} className="mt-4 w-full py-2 bg-gradient-to-r from-[#d4af37]/20 to-[#d4af37]/40 border border-[#d4af37] text-[#d4af37] font-bold text-xs tracking-widest uppercase rounded">
              View & Print Certificate
            </button>
          )}
        </div>
        <div>
          {chapters.map(ch => {
            const chMats = materials[ch.id] || [];
            const allDone = chMats.length > 0 && chMats.every(m => isCompletedMaterial(m.id));
            return (
              <div key={ch.id} className="border-b border-white/5">
                <div className="px-6 py-3 bg-white/5 flex items-center justify-between">
                  <span className="font-bold text-xs tracking-widest text-white/70 uppercase">{ch.title}</span>
                  {allDone && <CheckCircle className="w-4 h-4 text-green-400" />}
                </div>
                <div>
                  {chMats.map(m => (
                    <button
                      key={m.id}
                      onClick={() => setActiveMaterial(m)}
                      className={cn("w-full text-left px-6 py-3 text-sm flex flex-col gap-1 transition-colors hover:bg-white/5", activeMaterial?.id === m.id ? "border-l-2 border-blue-400 bg-blue-500/5" : "border-l-2 border-transparent")}
                    >
                      <div className="flex items-center gap-2">
                        {m.type === 'video' && <Play className="w-3 h-3 text-white/50" />}
                        {m.type === 'pdf' && <FileText className="w-3 h-3 text-white/50" />}
                        {m.type === 'note' && <FileText className="w-3 h-3 text-white/50" />}
                        {m.type === 'audio' && <Headphones className="w-3 h-3 text-white/50" />}
                        {m.type === 'interactive' && <Gamepad2 className="w-3 h-3 text-white/50" />}
                        {m.type === 'quiz' && <Gamepad2 className="w-3 h-3 text-white/50" />}
                        <span className={isCompletedMaterial(m.id) ? "text-white/40 line-through" : "text-white/80"}>
                          {m.title}
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
      
      <div className="flex-1 overflow-y-auto p-8 relative scroll-smooth">
        {activeMaterial ? (
          <div className="max-w-4xl mx-auto">
            <div className="flex justify-between items-center mb-6 border-b border-white/10 pb-4">
              <h1 className="text-2xl font-serif font-bold text-blue-400">{activeMaterial.title}</h1>
              <div className="flex gap-2">
                {activeMaterial.type === 'video' && activeMaterial.url && (
                    <a href={activeMaterial.url} target="_blank" rel="noreferrer" className="px-4 py-2 bg-white/10 hover:bg-white/20 rounded flex items-center gap-2 text-xs font-bold uppercase"><Download className="w-4 h-4"/> Video</a>
                )}
                {activeMaterial.type === 'pdf' && activeMaterial.url && (
                    <a href={activeMaterial.url} target="_blank" rel="noreferrer" className="px-4 py-2 bg-white/10 hover:bg-white/20 rounded flex items-center gap-2 text-xs font-bold uppercase"><Download className="w-4 h-4"/> PDF</a>
                )}
                {activeMaterial.type === 'note' && (
                    <button onClick={() => copyText(activeMaterial.content)} className="px-4 py-2 bg-white/10 hover:bg-white/20 rounded flex items-center gap-2 text-xs font-bold uppercase">
                      <Copy className="w-4 h-4" /> {copied ? "COPIED!" : "COPY NOTES"}
                    </button>
                )}
              </div>
            </div>
            
            <div className="glass-panel p-6 mb-8 min-h-[400px]">
              {activeMaterial.type === 'video' ? (
                <div className="w-full aspect-video bg-black rounded overflow-hidden">
                  {activeMaterial.url.includes('youtube') || activeMaterial.url.includes('vimeo') ? (
                    <iframe src={activeMaterial.url} className="w-full h-full" allowFullScreen allow="autoplay; fullscreen" />
                  ) : (
                    <CustomVideoPlayer url={activeMaterial.url} />
                  )}
                </div>
              ) : activeMaterial.type === 'pdf' ? (
                <object data={activeMaterial.url} type="application/pdf" className="w-full h-[70vh]">
                  <iframe src={`https://docs.google.com/gview?url=${encodeURIComponent(activeMaterial.url)}&embedded=true`} className="w-full h-full" />
                </object>
              ) : activeMaterial.type === 'note' ? (
                <div>
                  <div className="prose prose-invert max-w-none text-white/80 whitespace-pre-wrap">{activeMaterial.content}</div>
                  <NoteScratchpad materialId={activeMaterial.id} userId={user.uid} />
                </div>
              ) : activeMaterial.type === 'interactive' ? (
                 <iframe src={activeMaterial.url} className="w-full h-[70vh] rounded bg-white" sandbox="allow-scripts allow-same-origin" />
              ) : activeMaterial.type === 'quiz' ? (
                 <QuizMaterialRenderer content={activeMaterial.content} onPass={() => markCompleted(activeMaterial.id)} />
              ) : (
                <div className="text-center p-12">Unsupported Material Type</div>
              )}
            </div>

            <div className="flex justify-between items-center bg-white/5 p-4 rounded border border-white/10">
              <button disabled className="text-white/30 text-sm font-bold uppercase">Prev Material</button>
              <button 
                onClick={() => markCompleted(activeMaterial.id)}
                className={cn("px-6 py-2 rounded text-sm font-bold tracking-widest uppercase transition-colors border", isCompletedMaterial(activeMaterial.id) ? "bg-green-500/20 text-green-400 border-green-500/50" : "bg-blue-500/20 text-blue-400 border-blue-500/50 hover:bg-blue-500/30")}
              >
                {isCompletedMaterial(activeMaterial.id) ? "MARK INCOMPLETE" : "MARK AS COMPLETED"}
              </button>
              <button disabled className="text-white/30 text-sm font-bold uppercase">Next Material</button>
            </div>
            
            {currentProgress >= 100 && (
               <CourseReviewForm courseId={courseId!} userId={user.uid} />
            )}
          </div>
        ) : (
          <div className="text-center mt-20 text-white/50">Select a material from the sidebar to begin.</div>
        )}
      </div>
    </div>
  );
}
