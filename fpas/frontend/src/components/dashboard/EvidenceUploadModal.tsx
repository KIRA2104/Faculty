import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { X, Upload, FileText, Trash2, Loader2, AlertCircle, CheckCircle2, Eye } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useLocation } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';

interface EvidenceFile {
  id: string;
  fileName: string;
  fileType: string;
  fileSizeKb: number;
  uploadedAt?: string;
  createdAt?: string; // fallback
}

interface EvidenceUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  kpiCode: string;
  kpiTitle: string;
  appraisalId: string;
  existingFiles?: EvidenceFile[];
  isReadOnly?: boolean;
  onUploadSuccess?: () => void;
}

export function EvidenceUploadModal({
  isOpen,
  onClose,
  kpiCode,
  kpiTitle,
  appraisalId,
  existingFiles = [],
  isReadOnly = false,
  onUploadSuccess
}: EvidenceUploadModalProps) {
  const { token } = useAuth();
  const location = useLocation();
  const isDean = location.pathname.startsWith('/dean');
  const isHod = location.pathname.startsWith('/hod');
  const apiPrefix = isDean ? 'dean' : isHod ? 'hod' : 'faculty';

  const [files, setFiles] = useState<EvidenceFile[]>(existingFiles);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    setFiles(existingFiles);
  }, [existingFiles]);

    // handleViewFile removed in favor of direct links with token for better native PDF rendering

  if (!isOpen) return null;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (!selectedFile) return;

    // Basic validation
    if (selectedFile.size > 5 * 1024 * 1024) {
      setError('File size exceeds 5MB limit.');
      return;
    }

    const allowedTypes = ['application/pdf', 'image/jpeg', 'image/png'];
    if (!allowedTypes.includes(selectedFile.type)) {
      setError('Invalid file type. Only PDF, JPEG, and PNG are allowed.');
      return;
    }

    try {
      setUploading(true);
      setError(null);
      setSuccess(null);

      const formData = new FormData();
      formData.append('file', selectedFile);

      const res = await axios.post(`/api/faculty/appraisal/kpi/${kpiCode}/evidence`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });

      setFiles(prev => [...prev, res.data.evidence]);
      setSuccess('Evidence uploaded successfully.');
      onUploadSuccess?.();
      
      setTimeout(() => setSuccess(null), 3000);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to upload evidence.');
    } finally {
      setUploading(false);
      // Reset input
      e.target.value = '';
    }
  };

  const handleDelete = async (fileId: string) => {
    if (isReadOnly) return;
    try {
      setError(null);
      await axios.delete(`/api/faculty/appraisal/kpi/${kpiCode}/evidence/${fileId}`);
      setFiles(prev => prev.filter(f => f.id !== fileId));
      onUploadSuccess?.();
    } catch (err: any) {
      setError('Failed to delete evidence.');
    }
  };

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-academic-dark/60 backdrop-blur-sm animate-in fade-in duration-300">
      <div className="bg-white w-full max-w-lg border border-academic-border shadow-2xl rounded-sm overflow-hidden animate-in zoom-in-95 duration-300">
        {/* Header */}
        <div className="p-4 border-b border-academic-border bg-academic-paper/30 flex justify-between items-center">
          <div>
            <div className="flex items-center gap-2 mb-0.5">
              <span className="font-mono text-[10px] bg-academic-dark text-white px-1.5 py-0.5 rounded-sm">{kpiCode}</span>
              <h3 className="font-serif text-lg font-bold text-academic-dark">Supporting Evidence</h3>
            </div>
            <p className="text-[10px] text-academic-slate uppercase font-bold tracking-widest">{kpiTitle}</p>
          </div>
          <button 
            onClick={onClose}
            className="p-1 hover:bg-academic-paper rounded-full transition-colors text-academic-slate"
          >
            <X size={20} />
          </button>
        </div>

        {/* Content */}
        <div className="p-6">
          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-100 rounded-sm flex items-start gap-3 animate-in slide-in-from-top-2">
              <AlertCircle className="text-red-500 shrink-0 mt-0.5" size={16} />
              <p className="text-xs font-medium text-red-800">{error}</p>
            </div>
          )}

          {success && (
            <div className="mb-4 p-3 bg-emerald-50 border border-emerald-100 rounded-sm flex items-start gap-3 animate-in slide-in-from-top-2">
              <CheckCircle2 className="text-emerald-500 shrink-0 mt-0.5" size={16} />
              <p className="text-xs font-medium text-emerald-800">{success}</p>
            </div>
          )}

          {/* Upload Area */}
          {!isReadOnly && (
            <div className="mb-6">
              <label className="relative group cursor-pointer">
                <input 
                  type="file" 
                  className="hidden" 
                  onChange={handleFileChange}
                  disabled={uploading}
                  accept=".pdf,.jpg,.jpeg,.png"
                />
                <div className={cn(
                  "border-2 border-dashed border-academic-border rounded-sm p-8 flex flex-col items-center justify-center gap-3 transition-all",
                  "hover:border-academic-gold hover:bg-academic-paper/50 group-hover:scale-[1.01]",
                  uploading && "opacity-50 cursor-wait"
                )}>
                  {uploading ? (
                    <Loader2 className="text-academic-gold animate-spin" size={32} />
                  ) : (
                    <Upload className="text-academic-slate group-hover:text-academic-gold transition-colors" size={32} />
                  )}
                  <div className="text-center">
                    <p className="text-xs font-bold text-academic-dark uppercase tracking-widest mb-1">
                      {uploading ? 'Uploading Evidence...' : 'Click to Upload Proof'}
                    </p>
                    <p className="text-[10px] text-academic-slate">
                      PDF, JPEG, PNG (Max 5MB)
                    </p>
                  </div>
                </div>
              </label>
            </div>
          )}

          {/* Files List */}
          <div className="space-y-3">
            <h4 className="text-[10px] font-bold text-academic-slate uppercase tracking-widest border-b border-academic-border pb-2">
              Attached Records ({files.length})
            </h4>
            
            {files.length === 0 ? (
              <div className="py-8 text-center bg-academic-paper/20 border border-academic-border/50 rounded-sm italic text-xs text-academic-slate">
                No evidence files attached yet.
              </div>
            ) : (
              <div className="max-h-[300px] overflow-y-auto pr-2 custom-scrollbar">
                {files.map(file => {
                  const viewUrl = `/api/${apiPrefix}/appraisal/evidence/${file.id}?token=${token}`;
                  return (
                    <div key={file.id} className="flex items-center justify-between p-3 bg-white border border-academic-border group hover:border-academic-gold transition-all mb-2">
                      <div className="flex items-center gap-3 overflow-hidden">
                        <div className="p-2 bg-academic-paper rounded-sm text-academic-dark">
                          <FileText size={16} />
                        </div>
                        <div className="overflow-hidden">
                          <a
                            href={viewUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-xs font-bold text-academic-dark truncate leading-tight mb-0.5 hover:text-academic-gold hover:underline block text-left"
                          >
                            {file.fileName}
                          </a>
                          <p className="text-[10px] text-academic-slate font-medium">
                            {(file.fileSizeKb / 1024).toFixed(2)} MB • {new Date(file.uploadedAt || file.createdAt || Date.now()).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-2">
                        <a 
                          href={viewUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-1.5 text-academic-slate hover:text-academic-gold transition-colors"
                          title="View Evidence"
                        >
                          <Eye size={14} />
                        </a>
                        {!isReadOnly && (
                          <button 
                            onClick={() => handleDelete(file.id)}
                            className="p-1.5 text-academic-slate hover:text-red-500 transition-colors"
                            title="Delete Evidence"
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-academic-border bg-academic-paper/30 flex justify-end">
          <button 
            onClick={onClose}
            className="px-6 py-2 bg-academic-dark text-white text-[10px] font-bold uppercase tracking-widest hover:bg-academic-slate transition-all"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
