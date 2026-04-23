import { useState, useRef } from 'react';
import axios from 'axios';
import { 
  X, 
  Upload, 
  FileCheck, 
  CheckCircle2, 
  AlertCircle, 
  ArrowRight, 
  Download,
  AlertTriangle,
  Loader2
} from 'lucide-react';
import { Button } from '../ui/button';
import { cn } from '../../lib/utils';

interface StepProps {
  onClose: () => void;
}

export function CSVImportWizard({ onClose }: StepProps) {
  const [step, setStep] = useState(1);
  const [file, setFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [previewRows, setPreviewRows] = useState<any[]>([]);
  const [results, setResults] = useState<any>(null);
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // --- Step Actions ---
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") setDragActive(true);
    else if (e.type === "dragleave") setDragActive(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      setFile(e.dataTransfer.files[0]);
    }
  };

  const handlePreview = async () => {
    if (!file) return;
    setIsUploading(true);
    const formData = new FormData();
    formData.append('file', file);
    
    try {
      const res = await axios.post('/api/admin/faculty/import-preview', formData);
      setPreviewRows(res.data.rows);
      setStep(2);
    } catch (err: any) {
      alert(`Preview failed: ${err.response?.data?.error || err.message}`);
    } finally {
      setIsUploading(false);
    }
  };

  const handleConfirm = async () => {
    setIsUploading(true);
    try {
      const res = await axios.post('/api/admin/faculty/import-confirm', {
        rows: previewRows.filter(r => r.status !== 'invalid'),
        filename: file?.name
      });
      setResults(res.data);
      setStep(3);
    } catch (err: any) {
      alert(`Import failed: ${err.response?.data?.error || err.message}`);
    } finally {
      setIsUploading(false);
    }
  };

  const downloadErrorReport = () => {
    if (!results?.errors?.length) return;
    const headers = "employeeId,error\n";
    const csvContent = "data:text/csv;charset=utf-8," + headers + 
      results.errors.map((e: any) => `${e.employeeId},"${e.error}"`).join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "import_errors.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleTemplateDownload = async () => {
    try {
      const response = await axios.get('/api/admin/faculty/template', { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'faculty_import_template.csv');
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (err) {
      console.error('Template download failed', err);
    }
  };

  const stats = {
    valid: previewRows.filter(r => r.status === 'valid').length,
    update: previewRows.filter(r => r.status === 'update').length,
    invalid: previewRows.filter(r => r.status === 'invalid').length,
  };

  return (
    <div className="fixed inset-0 bg-academic-dark/95 backdrop-blur-md z-50 flex items-center justify-center p-4">
      <div className="bg-white border border-academic-border w-full max-w-4xl shadow-2xl relative flex flex-col max-h-[90vh]">
        
        {/* MODAL HEADER */}
        <div className="p-6 border-b border-academic-border flex items-center justify-between">
          <div>
            <h2 className="font-serif text-2xl font-black text-academic-dark italic">Administrative Onboarding Wizard</h2>
            <div className="mt-2 flex items-center gap-4">
              {[
                { n: 1, l: 'Upload' },
                { n: 2, l: 'Verification' },
                { n: 3, l: 'Commit' }
              ].map((s) => (
                <div key={s.n} className="flex items-center gap-2">
                  <div className={cn(
                    "w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-black transition-colors",
                    step === s.n ? "bg-academic-gold text-white" : step > s.n ? "bg-academic-dark text-white" : "bg-academic-paper text-academic-slate border border-academic-border"
                  )}>{s.n}</div>
                  <span className={cn(
                    "text-[10px] font-bold uppercase tracking-widest",
                    step === s.n ? "text-academic-dark" : "text-academic-slate opacity-50"
                  )}>{s.l}</span>
                  {s.n < 3 && <div className="w-4 h-[1px] bg-academic-border"></div>}
                </div>
              ))}
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-academic-paper text-academic-slate transition-colors">
            <X size={20} />
          </button>
        </div>

        {/* STEP CONTENT */}
        <div className="flex-1 overflow-y-auto p-8">
          
          {/* STEP 1: UPLOAD */}
          {step === 1 && (
            <div className="animate-in fade-in slide-in-from-bottom-2 duration-500">
              <div 
                className={cn(
                  "border-2 border-dashed border-academic-border rounded-none p-12 text-center transition-all cursor-pointer group",
                  dragActive ? "border-academic-gold bg-academic-paper" : "hover:border-academic-gold hover:bg-academic-paper/50",
                  file ? "bg-academic-paper/50" : ""
                )}
                onDragEnter={handleDrag}
                onDragLeave={handleDrag}
                onDragOver={handleDrag}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
              >
                <input 
                  type="file" 
                  className="hidden" 
                  ref={fileInputRef} 
                  accept=".csv"
                  onChange={(e) => e.target.files?.[0] && setFile(e.target.files[0])}
                />
                
                {file ? (
                  <div className="flex flex-col items-center gap-4">
                    <div className="w-16 h-16 bg-academic-dark flex items-center justify-center rounded-none shadow-xl">
                      <FileCheck className="text-academic-gold" size={32} />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-academic-dark">{file.name}</p>
                      <p className="text-[10px] text-academic-slate font-medium uppercase tracking-widest">{(file.size / 1024).toFixed(1)} KB • Ready for Analysis</p>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-4">
                    <div className="w-16 h-16 bg-academic-paper flex items-center justify-center rounded-none border border-academic-border group-hover:scale-110 transition-transform">
                      <Upload className="text-academic-slate" size={32} />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-academic-dark opacity-80 uppercase tracking-widest">Deposit CSV File Here</p>
                      <p className="text-[10px] text-academic-slate mt-2 italic">or click to browse local archives</p>
                    </div>
                  </div>
                )}
              </div>
              
              <div className="mt-8 flex items-center justify-between">
                <Button 
                  variant="link" 
                  onClick={handleTemplateDownload}
                  className="text-academic-gold font-bold uppercase tracking-widest text-[9px] p-0"
                >
                  <Download size={14} className="mr-2" /> Download Master Template (.CSV)
                </Button>
                
                <Button 
                  disabled={!file || isUploading}
                  onClick={handlePreview}
                  className="bg-academic-dark hover:bg-academic-dark/90 text-white font-bold rounded-none px-8 flex gap-2 items-center"
                >
                  {isUploading ? <Loader2 className="animate-spin" size={16} /> : <ArrowRight size={16} />} 
                  Analyze Data
                </Button>
              </div>
            </div>
          )}

          {/* STEP 2: PREVIEW */}
          {step === 2 && (
            <div className="animate-in fade-in zoom-in-95 duration-500 h-full flex flex-col">
              <div className="bg-academic-paper border border-academic-border p-4 mb-6 flex items-center justify-between shadow-inner">
                <div className="flex gap-4">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-emerald-500"></div>
                    <span className="text-[10px] font-black tracking-tight text-academic-dark">{stats.valid} NEW ENTRIES</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-amber-500"></div>
                    <span className="text-[10px] font-black tracking-tight text-academic-dark">{stats.update} UPDATES</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-red-500"></div>
                    <span className="text-[10px] font-black tracking-tight text-academic-dark">{stats.invalid} ERRORS</span>
                  </div>
                </div>
                <p className="text-[10px] text-academic-slate font-bold uppercase italic">Scan records for Committal</p>
              </div>

              <div className="border border-academic-border flex-1 overflow-auto max-h-[400px]">
                <table className="w-full text-left border-collapse">
                  <thead className="sticky top-0 z-10 bg-white border-b border-academic-border">
                    <tr>
                      <th className="py-2 px-4 text-[9px] font-black text-academic-slate uppercase tracking-widest">ID</th>
                      <th className="py-2 px-4 text-[9px] font-black text-academic-slate uppercase tracking-widest">Name</th>
                      <th className="py-2 px-4 text-[9px] font-black text-academic-slate uppercase tracking-widest">Status</th>
                      <th className="py-2 px-4 text-[9px] font-black text-academic-slate uppercase tracking-widest text-right">Observation</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-academic-border/30">
                    {previewRows.map((row, i) => (
                      <tr key={i} className="hover:bg-academic-paper/30">
                        <td className="py-3 px-4 text-xs font-mono font-bold text-academic-dark">{row.row.employeeId}</td>
                        <td className="py-3 px-4 text-xs font-medium text-academic-slate">{row.row.fullName}</td>
                        <td className="py-3 px-4">
                          {row.status === 'valid' && <span className="bg-emerald-50 text-emerald-700 text-[8px] font-black uppercase px-2 py-0.5 border border-emerald-200">NEW</span>}
                          {row.status === 'update' && <span className="bg-amber-50 text-amber-700 text-[8px] font-black uppercase px-2 py-0.5 border border-amber-200">UPDATE</span>}
                          {row.status === 'invalid' && <span className="bg-red-50 text-red-700 text-[8px] font-black uppercase px-2 py-0.5 border border-red-200">INVALID</span>}
                        </td>
                        <td className="py-3 px-4 text-[10px] text-red-600 italic text-right font-medium">
                          {row.reason || (row.status === 'update' ? 'Exists in ledger - updating profile' : '')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="mt-8 flex justify-between items-center bg-white pt-4">
                <Button 
                  variant="outline" 
                  onClick={() => setStep(1)}
                  className="rounded-none font-bold uppercase tracking-widest text-[10px] h-10 border-academic-border hover:bg-academic-paper"
                >
                  Return to Upload
                </Button>
                
                <Button 
                  disabled={isUploading || stats.valid + stats.update === 0}
                  onClick={handleConfirm}
                  className="bg-academic-dark hover:bg-academic-dark/90 text-white font-bold rounded-none px-12 h-12 shadow-2xl flex gap-2 items-center"
                >
                  {isUploading ? <Loader2 className="animate-spin" size={16} /> : <CheckCircle2 size={18} />} 
                  Commit to Registry
                </Button>
              </div>
            </div>
          )}

          {/* STEP 3: RESULT */}
          {step === 3 && (
            <div className="animate-in fade-in slide-in-from-top-4 duration-700 text-center py-8">
              <div className="w-20 h-20 bg-emerald-50 text-emerald-500 rounded-full flex items-center justify-center mx-auto mb-6 border border-emerald-100 shadow-sm animate-bounce">
                <CheckCircle2 size={40} />
              </div>
              
              <h3 className="font-serif text-3xl font-black text-academic-dark italic tracking-tight">Audit Committal Complete</h3>
              <p className="text-academic-slate text-[10px] font-bold uppercase tracking-[0.2em] mt-2 mb-8 items-center justify-center flex gap-3">
                <span className="w-1 h-1 rounded-full bg-academic-gold"></span> Ledger Synchronization Successful <span className="w-1 h-1 rounded-full bg-academic-gold"></span>
              </p>

              <div className="grid grid-cols-3 gap-4 max-w-md mx-auto mb-10">
                <div className="bg-academic-paper p-4 border border-academic-border">
                  <div className="text-2xl font-black text-academic-dark">{results?.successCount}</div>
                  <div className="text-[8px] font-black uppercase text-academic-slate tracking-widest">SUCCESSFUL</div>
                </div>
                <div className="bg-academic-paper p-4 border border-academic-border">
                  <div className="text-2xl font-black text-red-600">{results?.failureCount}</div>
                  <div className="text-[8px] font-black uppercase text-academic-slate tracking-widest">FAILED</div>
                </div>
                <div className="bg-academic-paper p-4 border border-academic-border">
                  <div className="text-2xl font-black text-academic-gold">{file?.size ? (file.size/1024).toFixed(0) : 0}</div>
                  <div className="text-[8px] font-black uppercase text-academic-slate tracking-widest">KB SYNCED</div>
                </div>
              </div>

              <div className="flex flex-col items-center gap-4">
                {results?.errors?.length > 0 && (
                  <Button 
                    variant="outline" 
                    onClick={downloadErrorReport}
                    className="text-red-700 border-red-200 hover:bg-red-50 font-black uppercase tracking-widest text-[10px] px-8"
                  >
                    <AlertTriangle size={14} className="mr-2" /> Extract Error Report (.CSV)
                  </Button>
                )}
                
                <Button 
                  onClick={onClose}
                  className="bg-academic-dark text-white font-black uppercase tracking-widest text-[10px] px-12 h-12 rounded-none hover:bg-academic-dark/90 shadow-xl"
                >
                  Return to Dashboard
                </Button>
              </div>
            </div>
          )}

        </div>

        {/* LOADING OVERLAY */}
        {isUploading && (
          <div className="absolute inset-0 bg-white/60 backdrop-blur-[1px] flex items-center justify-center z-[60]">
            <div className="flex flex-col items-center animate-in zoom-in-50 duration-300">
              <Loader2 className="text-academic-gold animate-spin mb-4" size={48} />
              <p className="text-[10px] font-black uppercase tracking-[0.3em] text-academic-dark">Authenticating Archive Integrity...</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
