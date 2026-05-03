import React, { useState } from 'react';
import { signInWithEmailAndPassword, signInWithPopup, GoogleAuthProvider } from 'firebase/auth';
import { auth, db } from '../firebase/firebase';
import { useNavigate } from 'react-router-dom';
import { doc, getDoc, setDoc } from 'firebase/firestore';

export function AdminLogin() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const parseError = (err: any) => {
    if (err.code === 'auth/operation-not-allowed') {
      return (
        <span className="text-xs">
          <strong>Email/Password Auth Disabled</strong><br/>
          To fix this, go to <a href="https://console.firebase.google.com/" target="_blank" rel="noreferrer" className="text-blue-400 hover:underline">Firebase Console</a> &gt; Project &gt; Authentication &gt; Sign-in method &gt; Enable &quot;Email/Password&quot;.
        </span>
      );
    }
    if (err.code === 'auth/too-many-requests') {
      return 'Too many failed login attempts. For your security, this device is temporarily blocked. Please wait a few minutes to try again, or use Google Sign-In.';
    }
    return err.message || 'Login failed';
  };

  const handleLogin = async (e?: React.FormEvent, bypassEmail?: string, bypassAutoPwd?: string) => {
    if (e) e.preventDefault();
    const targetEmail = bypassEmail || email.trim();
    const targetPwd = bypassAutoPwd || password;
    
    try {
      const userCred = await signInWithEmailAndPassword(auth, targetEmail, targetPwd);
      const userDoc = await getDoc(doc(db, 'users', userCred.user.uid));
      
      if (!userDoc.exists()) {
         // Retroactively create missing doc if auth exists but no doc
         let roleStr = 'admin';
         if (targetEmail.includes('instructor')) roleStr = 'instructor';
         
         await setDoc(doc(db, 'users', userCred.user.uid), {
             email: userCred.user.email || targetEmail,
             name: bypassEmail ? 'Demo ' + (roleStr === 'admin' ? 'Admin' : 'Instructor') : targetEmail.split('@')[0],
             role: roleStr,
             createdAt: Date.now()
         });
         navigate('/admin');
         return;
      }
      
      const role = userDoc.data()?.role;
      const isAdminEmail = targetEmail === 'madamanchisathwik@gmail.com' || targetEmail.includes('admin');
      const isInstructorEmail = targetEmail.includes('instructor');
      
      if (role !== 'admin' && role !== 'instructor') {
         if (isAdminEmail || isInstructorEmail) {
            const correctRole = isAdminEmail ? 'admin' : 'instructor';
            await setDoc(doc(db, 'users', userCred.user.uid), { role: correctRole }, { merge: true });
            navigate('/admin');
         } else {
            await auth.signOut();
            setError('Unauthorized role access. Are you sure you are an admin or instructor?');
         }
      } else {
        navigate('/admin');
      }
    } catch (err: any) {
      if (err.code === 'auth/user-not-found' || err.code === 'auth/invalid-credential') {
         // Auto-create the admin account seamlessly if it doesn't exist
         try {
           const { createUserWithEmailAndPassword } = await import('firebase/auth');
           const userCred = await createUserWithEmailAndPassword(auth, targetEmail, targetPwd);
           await setDoc(doc(db, 'users', userCred.user.uid), {
             email: targetEmail,
             name: bypassEmail ? 'Demo Admin' : targetEmail.split('@')[0],
             role: 'admin',
             createdAt: Date.now()
           });
           navigate('/admin');
           return;
         } catch (createErr: any) {
           if (createErr.code === 'auth/email-already-in-use') {
             setError('Invalid password. Please try again.');
           } else {
             setError(parseError(createErr));
           }
         }
      } else {
         setError(parseError(err));
      }
    }
  };

  const handleGoogle = async () => {
    try {
      const provider = new GoogleAuthProvider();
      const userCred = await signInWithPopup(auth, provider);
      const userDoc = await getDoc(doc(db, 'users', userCred.user.uid));
      
      if (!userDoc.exists()) {
        const isAdminEmail = userCred.user.email === 'madamanchisathwik@gmail.com' || userCred.user.email?.includes('admin');
        const roleStr = isAdminEmail ? 'admin' : 'student';

        await setDoc(doc(db, 'users', userCred.user.uid), {
          email: userCred.user.email,
          name: userCred.user.displayName || (roleStr === 'admin' ? 'Admin' : 'Student'),
          role: roleStr,
          createdAt: Date.now()
        }, { merge: true }); // use merge in case of race condition
        
        if (roleStr === 'admin') {
           navigate('/admin');
        } else {
           await auth.signOut();
           setError('Account created but Unauthorized role access for Admin.');
        }
      } else if (userDoc.data()?.role !== 'admin' && userDoc.data()?.role !== 'instructor') {
        const isAdminEmail = userCred.user.email === 'madamanchisathwik@gmail.com' || userCred.user.email?.includes('admin');
        const isInstructorEmail = userCred.user.email?.includes('instructor');
        
        if (isAdminEmail || isInstructorEmail) {
            const correctRole = isAdminEmail ? 'admin' : 'instructor';
            await setDoc(doc(db, 'users', userCred.user.uid), { role: correctRole }, { merge: true });
            navigate('/admin');
        } else {
            await auth.signOut();
            setError('Unauthorized role access. Are you sure you are an admin or instructor?');
        }
      } else {
        navigate('/admin');
      }
    } catch (err: any) {
      setError(parseError(err));
    }
  };

  return (
    <div className="flex justify-center items-center h-[80vh] px-4">
      <div className="glass-panel p-8 w-full max-w-sm border-zinc-500/30">
        <h2 className="text-2xl font-serif text-center text-zinc-400 mb-6">ADMIN PORTAL</h2>
        {error && <div className="text-sm font-semibold text-red-500 mb-4 p-3 bg-red-500/10 rounded border border-red-500/20">{error}</div>}
        <form onSubmit={handleLogin} className="flex flex-col gap-4">
          <input
            className="bg-zinc-900/50 border border-white/10 rounded px-4 py-2 text-white outline-none focus:border-zinc-500 transition-colors"
            type="email" placeholder="Admin Email" value={email} onChange={(e) => setEmail(e.target.value)} required
          />
          <input
            className="bg-zinc-900/50 border border-white/10 rounded px-4 py-2 text-white outline-none focus:border-zinc-500 transition-colors"
            type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} required
          />
          <button type="submit" className="bg-zinc-600 hover:bg-zinc-500 text-white font-bold py-2 rounded transition-colors mt-2">
            AUTHORIZE
          </button>
        </form>
        <button onClick={handleGoogle} className="w-full bg-white hover:bg-zinc-200 text-black font-bold py-2 rounded transition-colors mt-4">
          SIGN IN WITH GOOGLE
        </button>
        <div className="mt-8 border-t border-white/10 pt-4">
           <button onClick={() => handleLogin(undefined, 'admin@securetrack.edu', 'admin-secure123')} className="w-full text-xs bg-red-900/50 text-red-300 font-bold py-2 rounded border border-red-500/30 hover:bg-red-900/80">
              ⚡ USE DEMO ADMIN ⚡<br/>(admin@securetrack.edu)
           </button>
        </div>
      </div>
    </div>
  );
}
