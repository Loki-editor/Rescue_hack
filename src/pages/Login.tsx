import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppContext } from '../context/AppContext';
import { ShieldAlert, Hospital, User as UserIcon, LogIn } from 'lucide-react';
import { motion } from 'motion/react';
import { auth, googleProvider, signInWithPopup, signInAnonymously } from '../firebase';

const Login: React.FC = () => {
  const navigate = useNavigate();
  const { role, setRole, setIsGuest } = useAppContext();
  const [loading, setLoading] = useState(false);

  React.useEffect(() => {
    if (role) {
      navigate(role === 'admin' ? '/admin' : '/user');
    }
  }, [role, navigate]);

  const handleQuickSOS = async () => {
    setLoading(true);
    try {
      // Bypassing Firebase Anonymous Auth due to project restrictions
      // We'll use a local Guest mode instead
      setRole('user');
      setIsGuest(true);
      localStorage.setItem('rescue_link_guest', 'true');
      navigate('/user?quick=true');
    } catch (error) {
      console.error('Quick SOS failed:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async (targetRole: 'user' | 'admin') => {
    setLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
      setRole(targetRole);
      navigate(targetRole === 'admin' ? '/admin' : '/user');
    } catch (error) {
      console.error('Login failed:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAdminGuest = () => {
    setRole('admin');
    localStorage.setItem('rescue_link_role', 'admin');
    navigate('/admin');
  };

  return (
    <div className="min-h-screen bg-[url('https://images.unsplash.com/photo-1587560699334-cc4ff634909a?q=80&w=2070&auto=format&fit=crop')] bg-cover bg-center flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
      
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative z-10 w-full max-w-md"
      >
        <div className="bg-white/10 backdrop-blur-xl border border-white/20 rounded-3xl p-8 shadow-2xl">
          <div className="flex flex-col items-center mb-8">
            <div className="bg-red-500 p-4 rounded-2xl shadow-lg shadow-red-500/30 mb-4">
              <ShieldAlert className="w-10 h-10 text-white" />
            </div>
            <h1 className="text-3xl font-bold text-white tracking-tight">RescueLink</h1>
            <p className="text-white/60 text-sm mt-2">Emergency Dispatch Portal</p>
          </div>

          <div className="space-y-4">
            <button
              onClick={handleQuickSOS}
              disabled={loading}
              className="w-full group relative overflow-hidden bg-red-600 hover:bg-red-700 border border-red-500/50 transition-all duration-300 rounded-2xl p-6 text-left shadow-lg shadow-red-600/20 disabled:opacity-50"
            >
              <div className="absolute inset-0 bg-white/10 animate-pulse pointer-events-none" />
              <div className="flex items-center gap-4 relative z-10">
                <div className="bg-white/20 p-3 rounded-xl">
                  {loading ? <div className="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <ShieldAlert className="w-6 h-6 text-white" />}
                </div>
                <div>
                  <h3 className="text-white font-black text-xl uppercase tracking-tight">Quick SOS</h3>
                  <p className="text-white/80 text-sm font-medium">Request immediate assistance now</p>
                </div>
              </div>
            </button>

            <div className="flex items-center gap-4 py-2">
              <div className="h-px flex-1 bg-white/10" />
              <span className="text-white/20 text-[10px] font-bold uppercase tracking-widest">Or Access Portal</span>
              <div className="h-px flex-1 bg-white/10" />
            </div>

            <button
              onClick={() => handleGoogleLogin('user')}
              disabled={loading}
              className="w-full group relative overflow-hidden bg-white/5 hover:bg-white/10 border border-white/10 hover:border-red-500/50 transition-all duration-300 rounded-2xl p-6 text-left disabled:opacity-50"
            >
              <div className="flex items-center gap-4">
                <div className="bg-red-500/20 p-3 rounded-xl group-hover:bg-red-500 transition-colors">
                  <UserIcon className="w-6 h-6 text-red-500 group-hover:text-white" />
                </div>
                <div>
                  <h3 className="text-white font-semibold text-lg">Patient Dashboard</h3>
                  <p className="text-white/40 text-sm">Manage your medical profile</p>
                </div>
              </div>
            </button>

            <button
              onClick={() => handleGoogleLogin('admin')}
              disabled={loading}
              className="w-full group relative overflow-hidden bg-white/5 hover:bg-white/10 border border-white/10 hover:border-blue-500/50 transition-all duration-300 rounded-2xl p-6 text-left disabled:opacity-50"
            >
              <div className="flex items-center gap-4">
                <div className="bg-blue-500/20 p-3 rounded-xl group-hover:bg-blue-500 transition-colors">
                  <Hospital className="w-6 h-6 text-blue-500 group-hover:text-white" />
                </div>
                <div>
                  <h3 className="text-white font-semibold text-lg">Hospital Admin</h3>
                  <p className="text-white/40 text-sm">Fleet management & dispatch</p>
                </div>
              </div>
            </button>
          </div>

          <div className="mt-10 text-center space-y-4">
            <button 
              onClick={handleAdminGuest}
              className="text-white/40 hover:text-white/80 text-[10px] uppercase tracking-widest font-bold transition-colors"
            >
              Enter as Guest Admin (Demo)
            </button>
            <p className="text-white/20 text-[10px] uppercase tracking-widest font-medium">
              Secured by RescueLink Protocol
            </p>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export default Login;
