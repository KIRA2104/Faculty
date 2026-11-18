import { FormEvent, useState } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { KeyRound, ShieldCheck } from 'lucide-react';
import { DashboardLayout } from '@/components/dashboard/DashboardLayout';
import { ADMIN_NAV_ITEMS } from '@/constants/navigation';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/context/AuthContext';

export default function SecuritySettings() {
  const navigate = useNavigate();
  const { logout } = useAuth();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    if (newPassword !== confirmation) return setError('The new passwords do not match.');
    setSaving(true);
    try {
      await axios.post('/api/auth/admin/change-password', { currentPassword, newPassword });
      setSaved(true);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Password could not be changed. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardLayout navItems={ADMIN_NAV_ITEMS}>
      <div className="mx-auto max-w-2xl">
        <p className="mb-2 text-[10px] font-black uppercase tracking-[0.25em] text-academic-slate">Administrator settings</p>
        <h1 className="mb-8 text-4xl font-black uppercase tracking-tight text-academic-dark">Account security</h1>
        <div className="border border-academic-border bg-white p-8 shadow-sm">
          <div className="mb-6 flex items-center gap-3">
            <div className="rounded-sm bg-academic-paper p-3 text-academic-gold"><KeyRound size={20} /></div>
            <div>
              <h2 className="font-black text-academic-dark">Set your individual admin password</h2>
              <p className="text-xs text-academic-slate">Use at least 12 characters. This ends all active sessions for your account.</p>
            </div>
          </div>
          {saved ? (
            <div className="space-y-5">
              <p className="flex items-center gap-2 text-sm font-bold text-emerald-700"><ShieldCheck size={18} /> Password updated. Sign in again using your new password.</p>
              <Button onClick={() => { logout(false); navigate('/login', { replace: true }); }}>Sign in again</Button>
            </div>
          ) : (
            <form onSubmit={submit} className="space-y-4">
              <label className="block text-xs font-bold text-academic-dark">Current password<input required type="password" autoComplete="current-password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} className="mt-1 w-full border border-academic-border px-3 py-2" /></label>
              <label className="block text-xs font-bold text-academic-dark">New password<input required minLength={12} type="password" autoComplete="new-password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} className="mt-1 w-full border border-academic-border px-3 py-2" /></label>
              <label className="block text-xs font-bold text-academic-dark">Confirm new password<input required minLength={12} type="password" autoComplete="new-password" value={confirmation} onChange={(e) => setConfirmation(e.target.value)} className="mt-1 w-full border border-academic-border px-3 py-2" /></label>
              {error && <p role="alert" className="text-sm font-semibold text-red-700">{error}</p>}
              <Button type="submit" disabled={saving}>{saving ? 'Saving…' : 'Update password'}</Button>
            </form>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
