import { useEffect, useState } from 'react';
import axios from 'axios';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Loader2, X, Calendar } from 'lucide-react';

interface CreateCycleModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  cycle?: {
    id: string;
    academicYear: string;
    startDate: string;
    selfDeadline: string;
    hodDeadline: string;
    deanDeadline: string;
    status: 'OPEN' | 'REVIEW' | 'CLOSED' | 'LOCKED';
  } | null;
}

const dateInputValue = (value?: string) => value ? new Date(value).toISOString().slice(0, 10) : '';

export function CreateCycleModal({ isOpen, onClose, onSuccess, cycle = null }: CreateCycleModalProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmCloseCycle, setConfirmCloseCycle] = useState(false);
  const [formData, setFormData] = useState({
    academicYear: '',
    startDate: '',
    selfDeadline: '',
    hodDeadline: '',
    deanDeadline: ''
  });

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    setConfirmCloseCycle(false);
    setFormData(cycle ? {
      academicYear: cycle.academicYear,
      startDate: dateInputValue(cycle.startDate),
      selfDeadline: dateInputValue(cycle.selfDeadline),
      hodDeadline: dateInputValue(cycle.hodDeadline),
      deanDeadline: dateInputValue(cycle.deanDeadline)
    } : { academicYear: '', startDate: '', selfDeadline: '', hodDeadline: '', deanDeadline: '' });
  }, [isOpen, cycle]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      if (cycle) await axios.patch(`/api/admin/cycles/${cycle.id}`, formData);
      else await axios.post('/api/admin/cycles', formData);
      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to create cycle');
    } finally {
      setLoading(false);
    }
  };

  const handleCloseCycle = async () => {
    if (!cycle) return;
    setLoading(true);
    setError(null);
    try {
      await axios.patch(`/api/admin/cycles/${cycle.id}/status`, { status: 'CLOSED' });
      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to close cycle');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-academic-dark/60 backdrop-blur-sm" onClick={onClose} />
      <div className="bg-white w-full max-w-lg rounded-sm shadow-2xl relative z-10 animate-in zoom-in-95 duration-200">
        <div className="p-8 border-b border-academic-border flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Calendar className="text-academic-gold" size={20} />
            <h2 className="text-sm font-black uppercase tracking-[0.2em] text-academic-dark">{cycle ? 'Edit Cycle Configuration' : 'Establish New Cycle'}</h2>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-academic-paper rounded-full transition-colors">
            <X size={18} className="text-academic-slate" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-8 space-y-6">
          {error && (
            <div className="p-4 bg-red-50 border border-red-100 text-red-600 text-[10px] font-bold uppercase tracking-widest text-center">
              {error}
            </div>
          )}

          <div className="space-y-2">
            <Label className="text-[10px] font-black uppercase tracking-widest text-academic-slate">Academic Year (e.g. 2024-25)</Label>
            <Input 
              required
              value={formData.academicYear}
              onChange={(e) => setFormData({ ...formData, academicYear: e.target.value })}
              placeholder="2024-25"
              className="rounded-none border-academic-border focus:border-academic-gold"
            />
          </div>

          <div className="grid grid-cols-2 gap-6">
            <div className="space-y-2">
              <Label className="text-[10px] font-black uppercase tracking-widest text-academic-slate">Start Date</Label>
              <Input 
                required
                type="date"
                value={formData.startDate}
                onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                className="rounded-none border-academic-border focus:border-academic-gold"
              />
            </div>
            <div className="space-y-2">
              <Label className="text-[10px] font-black uppercase tracking-widest text-academic-slate">Faculty Deadline</Label>
              <Input 
                required
                type="date"
                value={formData.selfDeadline}
                onChange={(e) => setFormData({ ...formData, selfDeadline: e.target.value })}
                className="rounded-none border-academic-border focus:border-academic-gold"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-6">
            <div className="space-y-2">
              <Label className="text-[10px] font-black uppercase tracking-widest text-academic-slate">HOD Deadline</Label>
              <Input 
                required
                type="date"
                value={formData.hodDeadline}
                onChange={(e) => setFormData({ ...formData, hodDeadline: e.target.value })}
                className="rounded-none border-academic-border focus:border-academic-gold"
              />
            </div>
            <div className="space-y-2">
              <Label className="text-[10px] font-black uppercase tracking-widest text-academic-slate">Dean Deadline</Label>
              <Input 
                required
                type="date"
                value={formData.deanDeadline}
                onChange={(e) => setFormData({ ...formData, deanDeadline: e.target.value })}
                className="rounded-none border-academic-border focus:border-academic-gold"
              />
            </div>
          </div>

          <div className="pt-4 flex flex-wrap gap-4">
            <Button 
              type="button" 
              variant="outline" 
              onClick={onClose}
              className="flex-1 rounded-none border-academic-border text-[10px] font-black uppercase tracking-widest h-12"
            >
              Cancel
            </Button>
            {cycle && !['CLOSED', 'LOCKED'].includes(cycle.status) && (
              <Button
                type="button"
                variant="outline"
                disabled={loading}
                onClick={() => setConfirmCloseCycle(true)}
                className="flex-1 rounded-none border-red-200 text-red-700 hover:bg-red-50 text-[10px] font-black uppercase tracking-widest h-12"
              >
                Close Cycle
              </Button>
            )}
            <Button 
              type="submit" 
              disabled={loading}
              className="flex-1 rounded-none bg-academic-dark hover:bg-black text-white text-[10px] font-black uppercase tracking-widest h-12 shadow-xl"
            >
              {loading ? <Loader2 className="animate-spin" size={18} /> : cycle ? 'Save Configuration' : 'Initialize Cycle'}
            </Button>
          </div>
        </form>
        {confirmCloseCycle && cycle && (
          <div className="absolute inset-0 z-20 flex items-center justify-center bg-academic-dark/55 p-5" role="presentation">
            <section
              role="alertdialog"
              aria-modal="true"
              aria-labelledby="close-cycle-title"
              aria-describedby="close-cycle-description"
              className="w-full max-w-md border border-academic-border bg-white p-7 shadow-2xl animate-in zoom-in-95 duration-150"
            >
              <div className="mb-2 text-[9px] font-black uppercase tracking-[0.22em] text-red-700">Close appraisal cycle</div>
              <h3 id="close-cycle-title" className="text-xl font-black text-academic-dark">Close {cycle.academicYear}?</h3>
              <p id="close-cycle-description" className="mt-3 text-sm leading-relaxed text-academic-slate">
                Faculty and reviewers will no longer be able to update appraisals in this cycle. This action cannot be undone from this page.
              </p>
              <div className="mt-7 flex justify-end gap-3">
                <Button
                  type="button"
                  variant="outline"
                  disabled={loading}
                  onClick={() => setConfirmCloseCycle(false)}
                  className="rounded-none border-academic-border px-5 text-[10px] font-black uppercase tracking-widest"
                >
                  Keep cycle open
                </Button>
                <Button
                  type="button"
                  disabled={loading}
                  onClick={() => void handleCloseCycle()}
                  className="rounded-none bg-red-700 px-5 text-white hover:bg-red-800 text-[10px] font-black uppercase tracking-widest"
                >
                  {loading ? <Loader2 className="animate-spin" size={16} /> : 'Close cycle'}
                </Button>
              </div>
            </section>
          </div>
        )}
      </div>
    </div>
  );
}
