import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { ShieldCheck, AlertCircle, CheckCircle2, Lock, Eye, EyeOff } from 'lucide-react';

const SetPassword = () => {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [isValid, setIsValid] = useState(false);
  const [facultyName, setFacultyName] = useState('');
  const [errorReason, setErrorReason] = useState('');

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    if (!token) {
      setLoading(false);
      setIsValid(false);
      setErrorReason('Missing security token');
      return;
    }

    const validateToken = async () => {
      try {
        const response = await axios.get(`/api/auth/validate-token?token=${token}`);
        if (response.data.valid) {
          setIsValid(true);
          setFacultyName(response.data.name);
        } else {
          setIsValid(false);
          setErrorReason(response.data.reason || 'Invalid or expired token');
        }
      } catch (err: any) {
        setIsValid(false);
        setErrorReason(err.response?.data?.reason || 'Security validation failed');
      } finally {
        setLoading(false);
      }
    };

    validateToken();
  }, [token]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    if (password.length < 8) {
      setErrorMessage('Password must be at least 8 characters long');
      return;
    }

    if (password !== confirmPassword) {
      setErrorMessage('Passwords do not match');
      return;
    }

    setSubmitting(true);
    try {
      await axios.post('/api/auth/set-password', {
        token,
        password
      });
      setSuccess(true);
    } catch (err: any) {
      setErrorMessage(err.response?.data?.error || 'Failed to set password. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-academic-paper">
        <div className="animate-pulse flex flex-col items-center">
          <div className="w-12 h-12 bg-academic-gold/20 rounded-full mb-4"></div>
          <p className="font-serif italic text-academic-dark">Validating security credentials...</p>
        </div>
      </div>
    );
  }

  if (!isValid) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-academic-paper p-6">
        <div className="max-w-md w-full bg-white border border-academic-border p-10 shadow-sm text-center">
          <div className="w-16 h-16 bg-red-50 text-red-500 rounded-full flex items-center justify-center mx-auto mb-6">
            <AlertCircle size={32} />
          </div>
          <h2 className="font-serif text-2xl font-bold text-academic-dark mb-2">Access Denied</h2>
          <p className="text-academic-slate mb-8">{errorReason || 'This link is invalid or has expired.'}</p>
          <div className="p-4 bg-academic-paper border-l-4 border-academic-gold text-left mb-8">
            <p className="text-xs uppercase font-bold tracking-widest text-academic-dark mb-1">Notice</p>
            <p className="text-sm text-academic-slate">For security reasons, setup links expire after 24 hours. Please contact your administrator to request a new link.</p>
          </div>
          <Link 
            to="/login"
            className="inline-block px-8 py-3 bg-academic-dark text-white text-xs font-bold uppercase tracking-widest hover:bg-academic-gold transition-colors"
          >
            Return to Login
          </Link>
        </div>
      </div>
    );
  }

  if (success) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-academic-paper p-6">
        <div className="max-w-md w-full bg-white border border-academic-border p-10 shadow-sm text-center">
          <div className="w-16 h-16 bg-green-50 text-emerald-500 rounded-full flex items-center justify-center mx-auto mb-6">
            <CheckCircle2 size={32} />
          </div>
          <h2 className="font-serif text-2xl font-bold text-academic-dark mb-2">Password Set Successfully</h2>
          <p className="text-academic-slate mb-8">Your account security has been initialized. You can now log in using your Employee ID and new password.</p>
          <Link 
            to="/login"
            className="inline-block px-8 py-3 bg-academic-dark text-white text-xs font-bold uppercase tracking-widest hover:bg-academic-gold transition-colors"
          >
            Go to Login Portal
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-academic-paper p-6">
      <div className="max-w-md w-full bg-white border border-academic-border shadow-sm overflow-hidden">
        {/* Header decoration */}
        <div className="h-1 bg-academic-gold w-full"></div>
        
        <div className="p-10">
          <div className="flex justify-center mb-8">
             <div className="w-16 h-16 bg-academic-paper border border-academic-border rounded flex items-center justify-center text-academic-dark">
                <ShieldCheck size={32} />
             </div>
          </div>
          
          <div className="text-center mb-8">
            <h2 className="font-serif text-2xl font-bold text-academic-dark tracking-tight">Setup Account Access</h2>
            <p className="text-sm text-academic-slate mt-2">Welcome, <span className="font-bold text-academic-dark">{facultyName}</span></p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-widest text-academic-dark mb-2">New Password</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-academic-slate">
                  <Lock size={16} />
                </div>
                <input 
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-10 py-3 bg-academic-paper border border-academic-border text-academic-dark text-sm focus:outline-none focus:border-academic-gold transition-colors"
                  placeholder="Min. 8 characters"
                  required
                />
                <button 
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-academic-slate hover:text-academic-dark"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-bold uppercase tracking-widest text-academic-dark mb-2">Confirm Password</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-academic-slate">
                  <Lock size={16} />
                </div>
                <input 
                  type={showPassword ? "text" : "password"}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full pl-10 pr-10 py-3 bg-academic-paper border border-academic-border text-academic-dark text-sm focus:outline-none focus:border-academic-gold transition-colors"
                  placeholder="Repeat new password"
                  required
                />
              </div>
            </div>

            {errorMessage && (
              <div className="p-3 bg-red-50 border border-red-100 text-red-600 text-xs flex items-start gap-2">
                <AlertCircle size={14} className="mt-0.5 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            <button 
              type="submit"
              disabled={submitting}
              className="w-full py-4 bg-academic-dark text-white text-[10px] font-bold uppercase tracking-[0.2em] hover:bg-academic-gold transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {submitting ? (
                <>
                  <div className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                  Initializing Security...
                </>
              ) : "Finalize Account Setup"}
            </button>
          </form>
          
          <div className="mt-8 pt-8 border-t border-academic-border text-center">
            <p className="text-[10px] text-academic-slate uppercase tracking-widest leading-loose">
              MIT-ADT University<br/>
              Internal Performance Systems Division
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SetPassword;
