import { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { DashboardLayout } from '../../components/dashboard/DashboardLayout';
import { 
  Users, 
  Search, 
  UserPlus, 
  Edit3, 
  Trash2, 
  ChevronLeft, 
  ChevronRight, 
  CheckCircle2, 
  X,
  Loader2,
  Lock,
  Unlock,
  Building2,
  Mail,
  Phone,
  GraduationCap,
  Send
} from 'lucide-react';
import { Button } from '../../components/ui/button';
import { cn } from '../../lib/utils';
import { CSVImportWizard } from '../../components/admin/CSVImportWizard';
import { StatusConfirmationModal } from '../../components/admin/StatusConfirmationModal';

// --- Types ---
interface Department {
  id: string;
  name: string;
}

interface Faculty {
  id: string;
  employeeId: string;
  fullName: string;
  designation: string;
  email: string;
  qualification: string;
  phoneNumber?: string;
  departmentId: string;
  department: {
    name: string;
  };
  isActive: boolean;
}

const NAV_ITEMS = [
  { label: 'Executive Intelligence', href: '/admin/dashboard', icon: Users },
  { label: 'Personnel Audit', href: '/admin/faculty', icon: Users },
  { label: 'Cycle Registry', href: '/admin/cycles', icon: Users },
  { label: 'KPI configuration', href: '/admin/kpi-master', icon: Users },
];

export default function PersonnelRegistry() {
  const [faculty, setFaculty] = useState<Faculty[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  
  // Filters
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [selectedDept, setSelectedDept] = useState('all');
  const [selectedDesig, setSelectedDesig] = useState('all');
  
  // Modals
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [editingFaculty, setEditingFaculty] = useState<Faculty | null>(null);
  const [isUpdating, setIsUpdating] = useState(false);
  const [isSendingEmails, setIsSendingEmails] = useState(false);
  const [emailConfirmation, setEmailConfirmation] = useState(false);
  
  // Status Change State
  const [viewType, setViewType] = useState<'active' | 'inactive'>('active');
  const [statusConfirmData, setStatusConfirmData] = useState<{ isOpen: boolean; faculty: Faculty | null }>({
    isOpen: false,
    faculty: null
  });
  const [deleteConfirmData, setDeleteConfirmData] = useState<{ isOpen: boolean; faculty: Faculty | null }>({
    isOpen: false,
    faculty: null
  });
  const [isDeleting, setIsDeleting] = useState(false);
  
  // Targeted Email States
  const [emailTarget, setEmailTarget] = useState<'all' | 'single'>('all');
  const [specificEmpId, setSpecificEmpId] = useState('');

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 300);
    return () => clearTimeout(timer);
  }, [search]);

  // Fetch Departments
  useEffect(() => {
    const fetchDepts = async () => {
      try {
        const res = await axios.get('/api/admin/departments');
        setDepartments(res.data);
      } catch (err) {
        console.error('Failed to fetch departments', err);
      }
    };
    fetchDepts();
  }, []);

  // Fetch Data
  const fetchFaculty = useCallback(async () => {
    try {
      setLoading(true);
      const res = await axios.get('/api/admin/faculty', {
        params: {
          page,
          limit: 10,
          search: debouncedSearch,
          department: selectedDept === 'all' ? undefined : selectedDept,
          designation: selectedDesig === 'all' ? undefined : selectedDesig,
          isActive: viewType === 'active'
        }
      });
      setFaculty(res.data.faculty);
      setTotal(res.data.total);
      setTotalPages(res.data.totalPages);
    } catch (err) {
      console.error('Failed to fetch faculty registry', err);
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, selectedDept, selectedDesig, viewType]);

  useEffect(() => {
    fetchFaculty();
  }, [fetchFaculty]);

  // --- Handlers ---
  const handleToggleStatus = (f: Faculty) => {
    setStatusConfirmData({ isOpen: true, faculty: f });
  };

  const commitStatusChange = async () => {
    const f = statusConfirmData.faculty;
    if (!f) return;
    
    try {
      await axios.patch(`/api/admin/faculty/${f.id}/status`, { isActive: !f.isActive });
      setFaculty(prev => prev.filter(item => item.id !== f.id)); // Row moves to other view, so remove from current list
      setTotal(prev => prev - 1);
    } catch (err) {
      alert("Failed to update status");
      throw err;
    }
  };

  const handleDeleteFaculty = async () => {
    const f = deleteConfirmData.faculty;
    if (!f) return;
    
    setIsDeleting(true);
    try {
      await axios.delete(`/api/admin/faculty/${f.id}`);
      setFaculty(prev => prev.filter(item => item.id !== f.id));
      setTotal(prev => prev - 1);
      setDeleteConfirmData({ isOpen: false, faculty: null });
    } catch (err: any) {
      alert(err.response?.data?.error || "Failed to delete personnel record");
    } finally {
      setIsDeleting(false);
    }
  };

  const handleUpdateFaculty = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingFaculty) return;
    setIsUpdating(true);
    try {
      const res = await axios.put(`/api/admin/faculty/${editingFaculty.id}`, editingFaculty);
      setFaculty(prev => prev.map(item => item.id === res.data.id ? res.data : item));
      setEditingFaculty(null);
    } catch (err) {
      alert("Failed to update profile");
    } finally {
      setIsUpdating(false);
    }
  };

  const handleSendSetupEmails = async () => {
    if (emailTarget === 'single' && !specificEmpId) {
      alert("Please provide an Employee ID");
      return;
    }

    setIsSendingEmails(true);
    try {
      const res = await axios.post('/api/admin/send-setup-emails', {
        target: emailTarget,
        employeeId: emailTarget === 'single' ? specificEmpId : undefined
      });
      alert(`Success: ${res.data.message}`);
      setEmailConfirmation(false);
      setSpecificEmpId(''); // Reset
    } catch (err: any) {
      alert(`Error: ${err.response?.data?.error || 'Failed to send emails'}`);
    } finally {
      setIsSendingEmails(false);
    }
  };

  const SkeletonRow = () => (
    <tr className="animate-pulse border-b border-academic-border/50">
      <td className="py-5 px-6"><div className="h-4 w-16 bg-academic-paper border border-academic-border rounded-sm"></div></td>
      <td className="py-5 px-6"><div className="h-4 w-40 bg-academic-paper border border-academic-border rounded-sm"></div></td>
      <td className="py-5 px-6"><div className="h-4 w-24 bg-academic-paper border border-academic-border rounded-sm"></div></td>
      <td className="py-5 px-6"><div className="h-4 w-32 bg-academic-paper border border-academic-border rounded-sm"></div></td>
      <td className="py-5 px-6"><div className="h-4 w-12 bg-academic-paper border border-academic-border rounded-sm"></div></td>
      <td className="py-5 px-6 items-end justify-end flex"><div className="h-4 w-10 bg-academic-paper border border-academic-border rounded-sm"></div></td>
    </tr>
  );

  return (
    <DashboardLayout navItems={NAV_ITEMS}>
      {/* HEADER SECTION */}
      <div className="mb-8 flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="animate-in fade-in slide-in-from-left-4 duration-700">
          <h1 className="font-serif text-4xl font-black text-academic-dark italic tracking-tight">University Personnel Audit</h1>
          <p className="text-academic-slate text-[10px] font-bold uppercase tracking-[0.25em] mt-3 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-academic-gold animate-pulse"></span> Authentic Master Registry & Academic Ledger
          </p>
        </div>
        
        <div className="flex items-center gap-3">
          <div className="bg-academic-paper border border-academic-border p-1 flex gap-1">
            <button 
              onClick={() => { setViewType('active'); setPage(1); }}
              className={cn(
                "px-4 py-1.5 text-[9px] font-black uppercase tracking-widest transition-all",
                viewType === 'active' ? "bg-academic-dark text-white shadow-md" : "text-academic-slate hover:bg-white"
              )}
            >
              Active Personnel
            </button>
            <button 
              onClick={() => { setViewType('inactive'); setPage(1); }}
              className={cn(
                "px-4 py-1.5 text-[9px] font-black uppercase tracking-widest transition-all",
                viewType === 'inactive' ? "bg-red-600 text-white shadow-md" : "text-academic-slate hover:bg-white"
              )}
            >
              Deactivated Archive
            </button>
          </div>
          
          <Button 
            onClick={() => setIsImportModalOpen(true)}
            className="bg-academic-dark hover:bg-academic-dark/90 text-white font-bold uppercase tracking-widest text-[9px] h-10 px-6 rounded-none shadow-lg transition-all flex items-center gap-2"
          >
            <UserPlus size={14} /> Import Faculty CSV
          </Button>

          <Button 
            onClick={() => setEmailConfirmation(true)}
            variant="outline"
            className="border-academic-border text-academic-dark font-bold uppercase tracking-widest text-[9px] h-10 px-6 rounded-none hover:bg-academic-paper transition-all flex items-center gap-2"
          >
            <Send size={14} /> Send Setup Emails
          </Button>
        </div>
      </div>

      {/* FILTER BAR */}
      <div className="bg-white border border-academic-border p-4 mb-8 flex flex-wrap items-center justify-between gap-4 shadow-sm">
        <div className="flex flex-1 min-w-[300px] items-center relative group">
          <Search className="absolute left-3 text-academic-slate/40 group-focus-within:text-academic-gold transition-colors" size={16} />
          <input 
            type="text" 
            placeholder="Search by name or employee ID..." 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-academic-paper/30 border border-academic-border focus:border-academic-gold focus:outline-none text-sm font-medium text-academic-dark transition-all"
          />
        </div>
        
        <div className="flex items-center gap-3">
          <select 
            value={selectedDept}
            onChange={(e) => setSelectedDept(e.target.value)}
            className="bg-academic-paper/30 border border-academic-border px-4 py-2 text-[10px] font-bold uppercase tracking-tight text-academic-dark focus:outline-none focus:border-academic-gold"
          >
            <option value="all">All Departments</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>{d.name}</option>
            ))}
          </select>
          
          <select 
            value={selectedDesig}
            onChange={(e) => setSelectedDesig(e.target.value)}
            className="bg-academic-paper/30 border border-academic-border px-4 py-2 text-[10px] font-bold uppercase tracking-tight text-academic-dark focus:outline-none focus:border-academic-gold"
          >
            <option value="all">All Designations</option>
            <option value="Professor">Professor</option>
            <option value="AssociateProfessor">Associate Professor</option>
            <option value="AssistantProfessor">Assistant Professor</option>
          </select>
        </div>
      </div>

      {/* TABLE SECTION */}
      <div className="bg-white border border-academic-border shadow-2xl relative overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-academic-paper border-b border-academic-border">
                <th className="py-4 px-6 text-[10px] font-black uppercase tracking-[0.2em] text-academic-slate">ID</th>
                <th className="py-4 px-6 text-[10px] font-black uppercase tracking-[0.2em] text-academic-slate">Faculty Name</th>
                <th className="py-4 px-6 text-[10px] font-black uppercase tracking-[0.2em] text-academic-slate">Designation</th>
                <th className="py-4 px-6 text-[10px] font-black uppercase tracking-[0.2em] text-academic-slate">Department</th>
                <th className="py-4 px-6 text-[10px] font-black uppercase tracking-[0.2em] text-academic-slate">Status</th>
                <th className="py-4 px-6 text-[10px] font-black uppercase tracking-[0.2em] text-academic-slate text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-academic-border/30">
              {loading ? (
                Array(5).fill(0).map((_, i) => <SkeletonRow key={i} />)
              ) : faculty.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-20 px-6 text-center">
                    <div className="flex flex-col items-center gap-4 opacity-40">
                      <Users size={48} className="text-academic-dark mb-2" />
                      <p className="font-serif text-xl italic text-academic-dark">
                        {viewType === 'active' 
                          ? "No personnel records found in the registry." 
                          : "Deactivation archive is currently empty."}
                      </p>
                      {viewType === 'active' && (
                        <Button 
                          variant="link" 
                          onClick={() => setIsImportModalOpen(true)}
                          className="text-academic-gold font-bold uppercase tracking-widest text-[10px]"
                        >
                          Initiate First Bulk Import <UserPlus size={12} className="ml-2" />
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                faculty.map((f) => (
                  <tr key={f.id} className="hover:bg-academic-paper/50 transition-colors group">
                    <td className="py-4 px-6 text-xs font-bold font-mono text-academic-slate">{f.employeeId}</td>
                    <td className="py-4 px-6">
                      <div className="text-sm font-bold text-academic-dark group-hover:text-academic-gold transition-colors">{f.fullName}</div>
                      <div className="text-[10px] text-academic-slate italic opacity-60 lowercase">{f.email}</div>
                    </td>
                    <td className="py-4 px-6">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-academic-dark px-2 py-1 bg-academic-paper border border-academic-border/50">
                        {f.designation.replace(/([A-Z])/g, ' $1').trim()}
                      </span>
                    </td>
                    <td className="py-4 px-6 text-xs font-medium text-academic-slate">{f.department.name}</td>
                    <td className="py-4 px-6">
                      <div className="flex items-center gap-2">
                        <div className={cn(
                          "w-1.5 h-1.5 rounded-full",
                          f.isActive ? "bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]" : "bg-slate-400"
                        )}></div>
                        <span className={cn(
                          "text-[9px] font-black uppercase tracking-widest",
                          f.isActive ? "text-emerald-700" : "text-slate-500"
                        )}>{f.isActive ? 'Active' : 'Inactive'}</span>
                      </div>
                    </td>
                    <td className="py-4 px-6 text-right">
                      <div className="flex justify-end gap-2">
                        <button 
                          onClick={() => setEditingFaculty(f)}
                          className="p-2 hover:bg-academic-paper rounded-full text-academic-slate hover:text-academic-dark transition-all"
                        >
                          <Edit3 size={14} />
                        </button>
                        <button 
                          onClick={() => handleToggleStatus(f)}
                          className={cn(
                             "p-2 rounded-full transition-all",
                             f.isActive ? "hover:bg-red-50 text-academic-slate hover:text-red-600" : "hover:bg-emerald-50 text-academic-slate hover:text-emerald-600"
                          )}
                          title={f.isActive ? "Deactivate" : "Activate"}
                        >
                          {f.isActive ? <Lock size={14} /> : <Unlock size={14} />}
                        </button>
                        <button 
                          onClick={() => setDeleteConfirmData({ isOpen: true, faculty: f })}
                          className="p-2 hover:bg-red-50 rounded-full text-academic-slate hover:text-red-600 transition-all"
                          title="Delete"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* PAGINATION */}
        {!loading && total > 0 && (
          <div className="bg-academic-paper border-t border-academic-border p-4 flex items-center justify-between">
            <div className="text-[10px] font-bold uppercase text-academic-slate tracking-widest">
              Showing <span className="text-academic-dark">{faculty.length}</span> of <span className="text-academic-dark">{total}</span> Entries
            </div>
            
            <div className="flex items-center gap-4">
              <div className="text-[10px] font-black uppercase text-academic-slate">
                Page <span className="text-academic-dark underline underline-offset-4 decoration-academic-gold">{page}</span> of {totalPages}
              </div>
              <div className="flex gap-1">
                <button 
                  disabled={page === 1}
                  onClick={() => setPage(p => p - 1)}
                  className="p-2 border border-academic-border bg-white text-academic-dark disabled:opacity-30 hover:bg-academic-paper transition-all"
                >
                  <ChevronLeft size={16} />
                </button>
                <button 
                  disabled={page === totalPages}
                  onClick={() => setPage(p => p + 1)}
                  className="p-2 border border-academic-border bg-white text-academic-dark disabled:opacity-30 hover:bg-academic-paper transition-all"
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* EDIT MODAL */}
      {editingFaculty && (
        <div className="fixed inset-0 bg-academic-dark/95 backdrop-blur-sm z-[60] flex items-center justify-center p-4">
          <div className="bg-white border border-academic-border w-full max-w-2xl shadow-2xl relative animate-in zoom-in-95 duration-200">
            <div className="p-6 border-b border-academic-border flex items-center justify-between bg-academic-paper">
              <div>
                <h2 className="font-serif text-2xl font-black text-academic-dark italic">Modifying Personnel Profile</h2>
                <p className="text-[10px] text-academic-slate font-bold uppercase tracking-widest mt-1">Ref ID: {editingFaculty.employeeId}</p>
              </div>
              <button onClick={() => setEditingFaculty(null)} className="p-2 hover:bg-white text-academic-slate">
                <X size={20} />
              </button>
            </div>
            
            <form onSubmit={handleUpdateFaculty} className="p-8 space-y-6">
              <div className="grid grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-academic-slate uppercase tracking-widest flex items-center gap-2">
                    <Users size={12} className="text-academic-gold" /> Full Name
                  </label>
                  <input 
                    type="text" 
                    value={editingFaculty.fullName}
                    onChange={(e) => setEditingFaculty({...editingFaculty, fullName: e.target.value})}
                    className="w-full bg-academic-paper/30 border border-academic-border p-3 text-sm font-medium focus:outline-none focus:border-academic-gold"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-academic-slate uppercase tracking-widest flex items-center gap-2">
                    <Mail size={12} className="text-academic-gold" /> Primary Email
                  </label>
                  <input 
                    type="email" 
                    value={editingFaculty.email}
                    onChange={(e) => setEditingFaculty({...editingFaculty, email: e.target.value})}
                    className="w-full bg-academic-paper/30 border border-academic-border p-3 text-sm font-medium focus:outline-none focus:border-academic-gold"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-academic-slate uppercase tracking-widest flex items-center gap-2">
                    <CheckCircle2 size={12} className="text-academic-gold" /> Designation
                  </label>
                  <select 
                    value={editingFaculty.designation}
                    onChange={(e) => setEditingFaculty({...editingFaculty, designation: e.target.value})}
                    className="w-full bg-academic-paper/30 border border-academic-border p-3 text-sm font-medium focus:outline-none focus:border-academic-gold"
                    required
                  >
                    <option value="Professor">Professor</option>
                    <option value="AssociateProfessor">Associate Professor</option>
                    <option value="AssistantProfessor">Assistant Professor</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-academic-slate uppercase tracking-widest flex items-center gap-2">
                    <Building2 size={12} className="text-academic-gold" /> Assigned Department
                  </label>
                  <select 
                    value={editingFaculty.departmentId}
                    onChange={(e) => setEditingFaculty({...editingFaculty, departmentId: e.target.value})}
                    className="w-full bg-academic-paper/30 border border-academic-border p-3 text-sm font-medium focus:outline-none focus:border-academic-gold"
                    required
                  >
                    {departments.map((d) => (
                      <option key={d.id} value={d.id}>{d.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-academic-slate uppercase tracking-widest flex items-center gap-2">
                    <GraduationCap size={12} className="text-academic-gold" /> Highest Qualification
                  </label>
                  <input 
                    type="text" 
                    value={editingFaculty.qualification}
                    onChange={(e) => setEditingFaculty({...editingFaculty, qualification: e.target.value})}
                    className="w-full bg-academic-paper/30 border border-academic-border p-3 text-sm font-medium focus:outline-none focus:border-academic-gold"
                    placeholder="e.g. Ph.D"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-academic-slate uppercase tracking-widest flex items-center gap-2">
                    <Phone size={12} className="text-academic-gold" /> Contact Number
                  </label>
                  <input 
                    type="text" 
                    value={editingFaculty.phoneNumber || ''}
                    onChange={(e) => setEditingFaculty({...editingFaculty, phoneNumber: e.target.value})}
                    className="w-full bg-academic-paper/30 border border-academic-border p-3 text-sm font-medium focus:outline-none focus:border-academic-gold"
                  />
                </div>
              </div>

              <div className="pt-6 flex justify-end gap-4 border-t border-academic-border">
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => setEditingFaculty(null)}
                  className="rounded-none font-bold uppercase tracking-widest text-[10px] h-12 px-8"
                >
                  Cancel
                </Button>
                <Button 
                  type="submit" 
                  disabled={isUpdating}
                  className="bg-academic-dark text-white rounded-none font-bold uppercase tracking-widest text-[10px] h-12 px-10 shadow-lg flex items-center gap-2"
                >
                  {isUpdating ? <Loader2 className="animate-spin" size={14} /> : <CheckCircle2 size={14} />}
                  Commit Changes
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* STATUS CONFIRMATION MODAL */}
      <StatusConfirmationModal 
        isOpen={statusConfirmData.isOpen}
        onClose={() => setStatusConfirmData({ isOpen: false, faculty: null })}
        onConfirm={commitStatusChange}
        facultyName={statusConfirmData.faculty?.fullName || ''}
        targetStatus={!statusConfirmData.faculty?.isActive}
      />

      {/* CSV IMPORT MODAL */}
      {isImportModalOpen && (
        <CSVImportWizard 
          onClose={() => {
            setIsImportModalOpen(false);
            fetchFaculty(); // Refresh after import
          }} 
        />
      )}
      {/* EMAIL CONFIRMATION MODAL */}
      {emailConfirmation && (
        <div className="fixed inset-0 bg-academic-dark/90 backdrop-blur-sm z-[70] flex items-center justify-center p-4">
          <div className="bg-white border border-academic-border w-full max-w-md shadow-2xl p-8 animate-in zoom-in-95 duration-200">
            <div className="flex justify-center mb-6">
              <div className="w-16 h-16 bg-academic-paper rounded-full flex items-center justify-center text-academic-gold">
                <Send size={32} />
              </div>
            </div>
            <h3 className="font-serif text-2xl font-bold text-academic-dark text-center mb-2">Dispatch Setup Emails</h3>
            <p className="text-academic-slate text-center text-xs mb-8 uppercase tracking-widest font-bold">
              Account Onboarding & Password Setup
            </p>

            <div className="space-y-6 mb-8">
              <div className="flex bg-academic-paper p-1 border border-academic-border">
                <button
                  onClick={() => setEmailTarget('all')}
                  className={cn(
                    "flex-1 py-2 text-[9px] font-black uppercase tracking-widest transition-all",
                    emailTarget === 'all' ? "bg-academic-dark text-white shadow-md" : "text-academic-slate hover:bg-white"
                  )}
                >
                  Broadcast to All
                </button>
                <button
                  onClick={() => setEmailTarget('single')}
                  className={cn(
                    "flex-1 py-2 text-[9px] font-black uppercase tracking-widest transition-all",
                    emailTarget === 'single' ? "bg-academic-dark text-white shadow-md" : "text-academic-slate hover:bg-white"
                  )}
                >
                  Target Individual
                </button>
              </div>

              {emailTarget === 'all' ? (
                <div className="bg-blue-50 border border-blue-100 p-4 rounded-sm">
                  <p className="text-blue-800 text-[11px] leading-relaxed">
                    This will generate secure setup tokens and send emails to all <strong>{total}</strong> active faculty members in the registry. 
                    Existing tokens will be overwritten.
                  </p>
                </div>
              ) : (
                <div className="space-y-2 animate-in fade-in slide-in-from-top-2 duration-300">
                  <label className="text-[10px] font-black text-academic-slate uppercase tracking-widest">
                    Enter Employee ID (EMPid)
                  </label>
                  <input
                    type="text"
                    value={specificEmpId}
                    onChange={(e) => setSpecificEmpId(e.target.value.toUpperCase())}
                    placeholder="e.g. EMP001"
                    className="w-full bg-academic-paper border border-academic-border p-3 text-sm font-bold focus:outline-none focus:border-academic-gold transition-all"
                    autoFocus
                  />
                </div>
              )}
            </div>

            <div className="flex flex-col gap-3">
              <Button 
                onClick={handleSendSetupEmails}
                disabled={isSendingEmails || (emailTarget === 'single' && !specificEmpId)}
                className="bg-academic-dark text-white rounded-none font-bold uppercase tracking-widest text-[10px] h-12 w-full flex items-center justify-center gap-2 shadow-lg"
              >
                {isSendingEmails ? <Loader2 className="animate-spin" size={14} /> : <Send size={14} />}
                {isSendingEmails ? "Dispatching..." : "Initiate Dispatch"}
              </Button>
              <Button 
                onClick={() => {
                  setEmailConfirmation(false);
                  setSpecificEmpId('');
                  setEmailTarget('all');
                }}
                variant="outline"
                className="rounded-none border-academic-border font-bold uppercase tracking-widest text-[10px] h-12 w-full"
              >
                Cancel
              </Button>
            </div>
          </div>
        </div>
      )}
      {/* DELETE CONFIRMATION MODAL */}
      {deleteConfirmData.isOpen && (
        <div className="fixed inset-0 bg-academic-dark/95 backdrop-blur-sm z-[70] flex items-center justify-center p-4">
          <div className="bg-white border border-academic-border w-full max-w-md shadow-2xl p-8">
            <div className="flex justify-center mb-6">
              <div className="w-16 h-16 bg-red-50 rounded-full flex items-center justify-center text-red-600">
                <Trash2 size={32} />
              </div>
            </div>
            <h3 className="font-serif text-2xl font-bold text-academic-dark text-center mb-2">Purge Personnel Record?</h3>
            <p className="text-academic-slate text-center text-sm mb-8">
              Are you absoluteley sure you want to delete <strong>{deleteConfirmData.faculty?.fullName}</strong>? 
              This action is <span className="text-red-600 font-black uppercase tracking-tighter">irreversible</span> and will wipe all associated appraisals and evidence.
            </p>
            <div className="flex flex-col gap-3">
              <Button 
                onClick={handleDeleteFaculty}
                disabled={isDeleting}
                className="bg-red-600 hover:bg-red-700 text-white rounded-none font-bold uppercase tracking-widest text-[10px] h-12 w-full flex items-center justify-center gap-2 shadow-lg"
              >
                {isDeleting ? <Loader2 className="animate-spin" size={14} /> : <Trash2 size={14} />}
                Confirm Permanent Deletion
              </Button>
              <Button 
                onClick={() => setDeleteConfirmData({ isOpen: false, faculty: null })}
                variant="outline"
                className="rounded-none border-academic-border font-bold uppercase tracking-widest text-[10px] h-12 w-full"
              >
                Cancel
              </Button>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
