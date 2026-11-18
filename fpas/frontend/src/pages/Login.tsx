import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Eye, EyeOff, LoaderCircle } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

export default function Login() {
  const [employeeId, setEmployeeId] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loginLoading, setLoginLoading] = useState(false);
  const [error, setError] = useState('');
  const [resetMessage, setResetMessage] = useState('');
  const [resetLoading, setResetLoading] = useState(false);
  const navigate = useNavigate();
  const { login } = useAuth();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loginLoading) return;
    setError('');
    setLoginLoading(true);
    try {
      const response = await axios.post('/api/auth/login', { employeeId, password });
      const { user } = response.data;
      login(user);
      
      // Redirect based on role
      if (user.role === 'FACULTY') navigate('/faculty/dashboard');
      else if (user.role === 'HOD') navigate('/hod/dashboard');
      else if (user.role === 'DEAN') navigate('/dean/dashboard');
      else if (user.role === 'ADMIN') navigate('/admin/dashboard');

    } catch (err: any) {
      setError(err.response?.data?.error || 'Login failed');
    } finally {
      setLoginLoading(false);
    }
  };

  const handlePasswordReset = async () => {
    setResetMessage('');
    if (!employeeId.trim()) {
      setResetMessage('Enter your Employee ID above first.');
      return;
    }
    setResetLoading(true);
    try {
      const response = await axios.post('/api/auth/forgot-password', { employeeId: employeeId.trim() });
      setResetMessage(response.data.message);
    } catch (err: any) {
      setResetMessage(err.response?.data?.error || 'Could not send the password instructions. Please try again later.');
    } finally {
      setResetLoading(false);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-slate-50 relative overflow-hidden">
      {/* Decorative blobs */}
      <div className="absolute top-0 left-0 w-64 h-64 bg-primary/10 rounded-full mix-blend-multiply filter blur-3xl opacity-70 animate-blob"></div>
      <div className="absolute top-0 right-0 w-64 h-64 bg-secondary/10 rounded-full mix-blend-multiply filter blur-3xl opacity-70 animate-blob animation-delay-2000"></div>

      <Card className="w-full max-w-sm relative z-10 shadow-2xl border-0 bg-white/80 backdrop-blur-sm px-2">
        <CardHeader className="space-y-3">
          <div className="flex justify-center mb-2">
            <div className="px-3 py-1 bg-academic-dark text-[9px] font-black text-white uppercase tracking-[0.3em] rounded-full">MIT Art Design & Technology</div>
          </div>
          <CardTitle className="text-3xl font-serif italic text-academic-dark text-center">MIT-ADT Portal</CardTitle>
          <CardDescription className="text-center font-medium text-academic-slate">
            Faculty Performance Appraisal System
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleLogin} className="space-y-4" aria-busy={loginLoading}>
            <div className="space-y-2">
              <Label htmlFor="employeeId">Employee ID</Label>
              <Input
                id="employeeId"
                placeholder="Ex. MIT10023"
                value={employeeId}
                onChange={(e) => setEmployeeId(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-academic-dark transition-colors"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              <div className="flex justify-end">
                <button type="button" onClick={handlePasswordReset} disabled={resetLoading} className="text-xs font-medium text-academic-dark underline underline-offset-4 disabled:opacity-50">
                  {resetLoading ? 'Sending instructions…' : 'Forgot password?'}
                </button>
              </div>
            </div>
            {error && <p className="text-sm text-destructive">{error}</p>}
            {resetMessage && <p role="status" className="text-sm text-academic-slate">{resetMessage}</p>}
            <Button type="submit" className="w-full" disabled={loginLoading}>
              {loginLoading ? (
                <><LoaderCircle size={16} className="mr-2 animate-spin" aria-hidden="true" /> Signing in…</>
              ) : 'Sign In'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
