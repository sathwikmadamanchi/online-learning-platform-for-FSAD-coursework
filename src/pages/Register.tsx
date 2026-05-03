import React, { useState } from 'react';
import { createUserWithEmailAndPassword, signInWithPopup, GoogleAuthProvider } from 'firebase/auth';
import { setDoc, doc, getDoc } from 'firebase/firestore';
import { auth, db } from '../firebase/firebase';
import { useNavigate, Link } from 'react-router-dom';

export function Register() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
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
      return 'Too many failed login attempts. For security, this device is temporarily blocked. Please wait a few minutes, or use Google Sign-In for seamless access.';
    }
    return err.message || 'Registration failed';
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const userCred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      let role = email.includes('admin') || email === 'madamanchisathwik@gmail.com' ? 'admin' : 'student';
      if (email.includes('instructor')) role = 'instructor';
      
      await setDoc(doc(db, 'users', userCred.user.uid), {
        email: email.trim(),
        name,
        role,
        createdAt: Date.now()
      });
      if (role === 'admin' || role === 'instructor') navigate('/admin');
      else navigate('/dashboard');
    } catch (err: any) {
      setError(parseError(err));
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
        });
        
        if (roleStr === 'admin') {
           await auth.signOut();
           setError('Administrators must use the admin portal.');
        } else {
           navigate('/dashboard');
        }
      } else if (userDoc.data()?.role === 'admin' || userDoc.data()?.role === 'instructor') {
        await auth.signOut();
        setError('Administrators must use the admin portal.');
      } else {
        navigate('/dashboard');
      }
    } catch (err: any) {
      setError(parseError(err));
    }
  };

  return (
    <div className="flex justify-center items-center h-[80vh] px-4">
      <div className="glass-panel p-8 w-full max-w-sm">
        <h2 className="text-2xl font-serif text-center text-blue-400 mb-6">NEW RECRUIT</h2>
        {error && <div className="text-sm text-red-500 mb-4 text-center">{error}</div>}
        <form onSubmit={handleRegister} className="flex flex-col gap-4">
          <input
            className="bg-zinc-900/50 border border-white/10 rounded px-4 py-2 text-white outline-none focus:border-blue-500 transition-colors"
            type="text" placeholder="Full Name" value={name} onChange={(e) => setName(e.target.value)} required
          />
          <input
            className="bg-zinc-900/50 border border-white/10 rounded px-4 py-2 text-white outline-none focus:border-blue-500 transition-colors"
            type="email" placeholder="Email Address" value={email} onChange={(e) => setEmail(e.target.value)} required
          />
          <input
            className="bg-zinc-900/50 border border-white/10 rounded px-4 py-2 text-white outline-none focus:border-blue-500 transition-colors"
            type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6}
          />
          <button type="submit" className="bg-blue-500 hover:bg-blue-400 text-black font-bold py-2 rounded transition-colors mt-2">
            ENLIST
          </button>
        </form>
        <button onClick={handleGoogle} className="w-full bg-white text-black font-bold py-2 rounded transition-colors mt-4">
          SIGN IN WITH GOOGLE
        </button>
        <div className="mt-4 text-center text-sm text-white/50">
          Already enlisted? <Link to="/login" className="text-blue-400 hover:underline">Login here</Link>
        </div>
      </div>
    </div>
  );
}
