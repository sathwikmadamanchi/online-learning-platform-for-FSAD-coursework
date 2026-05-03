import React, { useState } from 'react';
import { signInWithEmailAndPassword, signInWithPopup, GoogleAuthProvider, sendPasswordResetEmail } from 'firebase/auth';
import { auth, db } from '../firebase/firebase';
import { useNavigate, Link } from 'react-router-dom';
import { doc, getDoc, setDoc } from 'firebase/firestore';

export function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = React.useState<React.ReactNode>('');
  const [msg, setMsg] = useState('');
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
         await setDoc(doc(db, 'users', userCred.user.uid), {
             email: userCred.user.email || targetEmail,
             name: bypassEmail ? 'Demo Student' : targetEmail.split('@')[0],
             role: 'student',
             createdAt: Date.now()
         });
         navigate('/dashboard');
         return;
      }
      
      if (userDoc.data().role === 'admin' || userDoc.data().role === 'instructor') {
        await auth.signOut();
        setError('Administrators and Instructors must use the admin portal.');
      } else {
        navigate('/dashboard');
      }
    } catch (err: any) {
      if (err.code === 'auth/user-not-found' || err.code === 'auth/invalid-credential') {
         // Auto-create the student account seamlessly if it doesn't exist
         try {
           const { createUserWithEmailAndPassword } = await import('firebase/auth');
           const userCred = await createUserWithEmailAndPassword(auth, targetEmail, targetPwd);
           await setDoc(doc(db, 'users', userCred.user.uid), {
             email: targetEmail,
             name: bypassEmail ? 'Demo Student' : targetEmail.split('@')[0],
             role: 'student',
             createdAt: Date.now()
           });
           navigate('/dashboard');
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

  const handleReset = async () => {
    if (!email) {
      setError("Please enter your email to reset password.");
      return;
    }
    try {
      await sendPasswordResetEmail(auth, email.trim());
      setMsg("Password reset email sent.");
      setError("");
    } catch (err: any) {
      setError(err.message);
    }
  };

  return (
    <div className="flex justify-center items-center h-[80vh] px-4">
      <div className="glass-panel p-8 w-full max-w-sm">
        <h2 className="text-2xl font-serif text-center text-blue-400 mb-6">STUDENT LOGIN</h2>
        {error && <div className="text-sm text-red-500 mb-4 text-center">{error}</div>}
        {msg && <div className="text-sm text-green-400 mb-4 text-center">{msg}</div>}
        <form onSubmit={handleLogin} className="flex flex-col gap-4">
          <input
            className="bg-zinc-900/50 border border-white/10 rounded px-4 py-2 text-white outline-none focus:border-blue-500 transition-colors"
            type="email" placeholder="Email Address" value={email} onChange={(e) => setEmail(e.target.value)} required
          />
          <input
            className="bg-zinc-900/50 border border-white/10 rounded px-4 py-2 text-white outline-none focus:border-blue-500 transition-colors"
            type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} required
          />
          <button type="submit" className="bg-blue-500 hover:bg-blue-400 text-black font-bold py-2 rounded transition-colors mt-2">
            ACCESS PORTAL
          </button>
        </form>
        <button onClick={handleGoogle} className="w-full bg-white text-black font-bold py-2 rounded transition-colors mt-4">
          SIGN IN WITH GOOGLE
        </button>
        <button onClick={handleReset} className="w-full text-xs text-blue-400 hover:underline mt-4">
          Forgot Password?
        </button>
        <div className="mt-4 text-center text-sm text-white/50">
          First time? <Link to="/register" className="text-blue-400 hover:underline">Register here</Link>
        </div>
        <div className="mt-6 border-t border-white/10 pt-4">
           <button onClick={() => handleLogin(undefined, 'student@securetrack.edu', 'student-secure123')} className="w-full text-xs bg-blue-900/50 text-blue-300 font-bold py-2 rounded border border-blue-500/30 hover:bg-blue-900/80">
              ⚡ USE DEMO STUDENT ⚡<br/>(student@securetrack.edu)
           </button>
        </div>
      </div>
    </div>
  );
}
