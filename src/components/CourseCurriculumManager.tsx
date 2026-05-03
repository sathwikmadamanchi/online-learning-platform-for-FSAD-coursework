import React, { useState, useEffect, useRef } from 'react';
import { collection, getDocs, addDoc, updateDoc, deleteDoc, doc, query, where, writeBatch } from 'firebase/firestore';
import { ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage';
import { db, storage } from '../firebase/firebase';
import { GripVertical, Plus, Trash2, Video, FileText, AlignLeft, Gamepad2, Headphones, UploadCloud } from 'lucide-react';
import { DndContext, closestCenter, KeyboardSensor, PointerSensor, useSensor, useSensors } from '@dnd-kit/core';
import { arrayMove, SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy, useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { cn } from '../lib/utils';

interface ChapterProps {
  key?: any;
  chapter: any;
  materials: any[];
  onDeleteChapter: (id: string) => void | Promise<void>;
  onAddMaterial: (chapterId: string, type: string) => void | Promise<void>;
  onDeleteMaterial: (id: string) => void | Promise<void>;
}

function SortableChapter({ chapter, materials, onDeleteChapter, onAddMaterial, onDeleteMaterial }: ChapterProps) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id: chapter.id });
  const style = { transform: CSS.Transform.toString(transform), transition };

  return (
    <div ref={setNodeRef} style={style} className="glass-panel p-4 mb-4 border-white/5">
      <div className="flex justify-between items-center bg-white/5 p-2 rounded -mt-2 -mx-2 mb-4">
        <div className="flex items-center gap-3">
          <button {...attributes} {...listeners} className="cursor-grab hover:text-blue-400 p-1"><GripVertical className="w-4 h-4" /></button>
          <span className="font-bold text-sm tracking-widest uppercase">{chapter.title}</span>
        </div>
        <button onClick={() => onDeleteChapter(chapter.id)} className="text-red-400/50 hover:text-red-400"><Trash2 className="w-4 h-4" /></button>
      </div>
      <div className="space-y-2 mb-4">
        {materials.filter(m => m.chapterId === chapter.id).sort((a,b)=>a.orderIndex - b.orderIndex).map(m => (
          <div key={m.id} className="flex flex-col text-xs p-2 bg-zinc-900/50 rounded border border-white/10">
            <div className="flex justify-between items-center">
              <div className="flex items-center gap-2">
                 {m.type==='video' && <Video className="w-3 h-3 text-blue-400"/>}
                 {m.type==='pdf' && <FileText className="w-3 h-3 text-red-400"/>}
                 {m.type==='note' && <AlignLeft className="w-3 h-3 text-green-400"/>}
                 {m.type==='quiz' && <Gamepad2 className="w-3 h-3 text-purple-400"/>}
                 {m.title}
                 {m.sizeBytes && <span className="text-white/30 ml-2">{(m.sizeBytes / 1024 / 1024).toFixed(2)} MB</span>}
              </div>
              <button onClick={() => onDeleteMaterial(m.id)} className="text-white/30 hover:text-red-400"><Trash2 className="w-3 h-3"/></button>
            </div>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        <button onClick={() => onAddMaterial(chapter.id, 'video')} className="px-2 py-1 text-[10px] bg-blue-500/10 text-blue-400 rounded hover:bg-blue-500/20 uppercase flex items-center gap-1"><UploadCloud className="w-3 h-3"/> Video</button>
        <button onClick={() => onAddMaterial(chapter.id, 'pdf')} className="px-2 py-1 text-[10px] bg-red-500/10 text-red-400 rounded hover:bg-red-500/20 uppercase flex items-center gap-1"><UploadCloud className="w-3 h-3"/> PDF</button>
        <button onClick={() => onAddMaterial(chapter.id, 'note')} className="px-2 py-1 text-[10px] bg-green-500/10 text-green-400 rounded hover:bg-green-500/20 uppercase">Note</button>
        <button onClick={() => onAddMaterial(chapter.id, 'quiz')} className="px-2 py-1 text-[10px] bg-purple-500/10 text-purple-400 rounded hover:bg-purple-500/20 uppercase flex items-center gap-1"><Gamepad2 className="w-3 h-3"/> Quiz</button>
      </div>
    </div>
  );
}

export function CourseCurriculumManager({ courseId }: { courseId: string }) {
  const [chapters, setChapters] = useState<any[]>([]);
  const [materials, setMaterials] = useState<any[]>([]);
  const [newTitle, setNewTitle] = useState('');
  
  // Upload State
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [pendingUploadContext, setPendingUploadContext] = useState<{chapterId: string, type: string} | null>(null);

  const fetchData = async () => {
    const chs = await getDocs(query(collection(db, 'chapters'), where("courseId", "==", courseId)));
    setChapters(chs.docs.map(d => ({id: d.id, ...d.data()})).sort((a:any,b:any) => a.orderIndex - b.orderIndex));
    const mats = await getDocs(query(collection(db, 'materials'), where("courseId", "==", courseId)));
    setMaterials(mats.docs.map(d => ({id: d.id, ...d.data()})));
  };

  useEffect(() => { fetchData(); }, [courseId]);

  const handleDragEnd = async (event: any) => {
    const { active, over } = event;
    if (active.id !== over.id) {
      setChapters((items) => {
        const oldIndex = items.findIndex((i: any) => i.id === active.id);
        const newIndex = items.findIndex((i: any) => i.id === over.id);
        const newItems = arrayMove(items, oldIndex, newIndex);
        
        const batch = writeBatch(db);
        newItems.forEach((item: any, index: number) => {
          batch.update(doc(db, 'chapters', item.id), { orderIndex: index, updatedAt: Date.now() });
        });
        batch.commit();
        
        return newItems;
      });
    }
  };

  const addChapter = async () => {
    if(!newTitle) return;
    await addDoc(collection(db, 'chapters'), { courseId, title: newTitle, orderIndex: chapters.length, createdAt: Date.now() });
    setNewTitle('');
    fetchData();
  };

  const deleteChapter = async (id: string) => {
    await deleteDoc(doc(db, 'chapters', id));
    fetchData();
  };

  const onAddMaterial = async (chapterId: string, type: string) => {
    if (type === 'note' || type === 'quiz') {
       const title = prompt(`${type === 'quiz' ? 'Quiz' : 'Note'} Title:`);
       if(!title) return;
       let content = '';
       if (type === 'note') {
         content = prompt('Text content:') || '';
       } else if (type === 'quiz') {
         const questionStr = prompt('Enter questions in JSON format (e.g. [{"q":"1+1?","options":["1","2"],"answer":1}]):', '[{"q":"Sample question?","options":["A","B"],"answer":0}]');
         try {
           if (questionStr) JSON.parse(questionStr);
           content = questionStr || '[]';
         } catch(e) {
           alert('Invalid JSON! Creating empty quiz.');
           content = '[]';
         }
       }
       await addDoc(collection(db, 'materials'), {
          courseId, chapterId, type, title, url: '', content, orderIndex: 0, createdAt: Date.now()
       });
       fetchData();
    } else {
       setPendingUploadContext({ chapterId, type });
       if (fileInputRef.current) {
          fileInputRef.current.accept = type === 'video' ? 'video/*' : 'application/pdf';
          fileInputRef.current.click();
       }
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !pendingUploadContext) return;
    
    // Check Storage limit (mocking roughly - user is admin so limits are softer, but let's say 500MB per file)
    if (file.size > 500 * 1024 * 1024) {
      alert("File exceeds 500MB limit.");
      return;
    }

    const title = prompt('Material Title (leave blank to use filename):') || file.name;
    const { chapterId, type } = pendingUploadContext;
    
    setUploading(true);
    setUploadProgress(0);

    const storageRef = ref(storage, `courses/${courseId}/${Date.now()}_${file.name}`);
    const uploadTask = uploadBytesResumable(storageRef, file);

    uploadTask.on('state_changed', 
      (snapshot) => {
        const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
        setUploadProgress(Math.round(progress));
      },
      (error) => {
        console.error("Upload error:", error);
        alert("Upload failed: " + error.message);
        setUploading(false);
      },
      async () => {
        const downloadURL = await getDownloadURL(uploadTask.snapshot.ref);
        await addDoc(collection(db, 'materials'), {
          courseId, chapterId, type, title, url: downloadURL, content: '', orderIndex: 0, createdAt: Date.now(),
          sizeBytes: file.size
        });
        setUploading(false);
        setPendingUploadContext(null);
        fetchData();
      }
    );
    e.target.value = ''; // Reset
  };

  const deleteMaterial = async (id: string) => {
    await deleteDoc(doc(db, 'materials', id));
    fetchData();
  };

  const sensors = useSensors(useSensor(PointerSensor), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));

  const totalUsage = materials.reduce((acc, m) => acc + (m.sizeBytes || 0), 0);

  return (
    <div className="mt-8 pt-8 border-t border-white/10">
      <input type="file" ref={fileInputRef} className="hidden" onChange={handleFileChange} />
      
      <div className="flex justify-between items-end mb-4">
        <h3 className="text-lg font-serif font-bold text-white">CURRICULUM MODULES</h3>
        <div className="text-xs text-white/50">
           Storage Usage: {(totalUsage / 1024 / 1024).toFixed(2)} MB
        </div>
      </div>

      {uploading && (
        <div className="mb-4 bg-zinc-900 border border-blue-500/50 p-2 rounded">
           <div className="text-xs text-blue-400 mb-1">Uploading... {uploadProgress}%</div>
           <div className="w-full bg-black rounded-full h-1">
             <div className="bg-blue-500 h-1 rounded-full transition-all" style={{ width: `${uploadProgress}%` }}></div>
           </div>
        </div>
      )}
      
      <div className="mb-6 flex gap-2">
        <input value={newTitle} onChange={e=>setNewTitle(e.target.value)} placeholder="New Chapter Title" className="bg-zinc-900/50 border border-white/10 px-3 py-2 rounded text-white text-sm outline-none w-full" />
        <button onClick={addChapter} className="bg-white/10 hover:bg-white/20 px-4 rounded font-bold uppercase text-xs flex items-center gap-1"><Plus className="w-4 h-4"/> ADD</button>
      </div>

      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
        <SortableContext items={chapters.map(c=>c.id)} strategy={verticalListSortingStrategy}>
          {chapters.map((chapter) => (
            <SortableChapter key={chapter.id} chapter={chapter} materials={materials} onDeleteChapter={deleteChapter} onAddMaterial={onAddMaterial} onDeleteMaterial={deleteMaterial} />
          ))}
        </SortableContext>
      </DndContext>
    </div>
  );
}
