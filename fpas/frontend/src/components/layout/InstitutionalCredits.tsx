import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Wand2, X, Info } from 'lucide-react';
import { useLocation } from 'react-router-dom';

export default function InstitutionalCredits() {
  const location = useLocation();
  const isLoginPage = location.pathname === '/login' || location.pathname === '/';

  const [isVisible, setIsVisible] = useState(false);
  const [isManual, setIsManual] = useState(false);
  const [hasAutoShown, setHasAutoShown] = useState(
    () => localStorage.getItem('creditsShown') === 'true'
  );

  useEffect(() => {
    // Only auto-show on login page, and only once ever
    if (!hasAutoShown && isLoginPage) {
      setIsVisible(true);
    }
  }, [hasAutoShown, isLoginPage]);

  useEffect(() => {
    if (isVisible && !isManual) {
      const timer = setTimeout(() => {
        setIsVisible(false);
        if (!hasAutoShown && isLoginPage) {
          setHasAutoShown(true);
          localStorage.setItem('creditsShown', 'true');
        }
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [isVisible, isManual, hasAutoShown, isLoginPage]);

  // Only render anything on the login page
  if (!isLoginPage) return null;

  return (
    <>
      {/* Floating Toggle Button */}
      <button 
        onMouseEnter={() => {
          if (!isVisible) {
            setIsManual(false);
            setIsVisible(true);
          }
        }}
        onClick={() => {
          setIsManual(true);
          setIsVisible(true);
        }}
        className="fixed bottom-6 right-6 z-[9998] w-12 h-12 bg-white border-2 border-academic-border rounded-full shadow-2xl flex items-center justify-center text-academic-dark hover:bg-academic-dark hover:text-white transition-all duration-500 group overflow-hidden"
        title="Institutional Credits"
      >
        <Info size={20} className="relative z-10" />
        <div className="absolute inset-0 bg-orange-gradient opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
      </button>

      {/* Credits Overlay */}
      <AnimatePresence>
        {isVisible && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[9999] flex items-center justify-center p-6 backdrop-blur-2xl bg-academic-dark/95"
          >
            {/* Close Button (only shows after auto-dismiss or manual open) */}
            <button 
              onClick={() => setIsVisible(false)}
              className="absolute top-10 right-10 text-white/40 hover:text-white transition-colors"
            >
              <X size={32} />
            </button>

            <motion.div 
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              className="max-w-6xl w-full text-center"
            >
              <div className="flex flex-col items-center mb-12">
                <div className="inline-flex items-center gap-3 px-6 py-2 bg-white/5 border border-white/10 rounded-full">
                  <Wand2 size={16} className="text-academic-gold" />
                  <span className="text-[10px] font-black uppercase tracking-[0.4em] text-white/60">Architectural Protocol — FPAS Intelligence</span>
                </div>
              </div>

              <h2 className="font-sans text-4xl md:text-6xl font-black text-white uppercase tracking-tighter leading-none mb-4">
                Designed & <span className="text-transparent bg-clip-text bg-gradient-to-r from-orange-400 via-orange-500 to-academic-gold">Engineered</span>
              </h2>

              <div className="flex items-center justify-center gap-4 mb-8">
                <div className="h-[1px] w-12 bg-gradient-to-r from-transparent to-white/20" />
                <span className="text-[10px] font-black tracking-[0.6em] text-white/30 uppercase">BY</span>
                <div className="h-[1px] w-12 bg-gradient-to-l from-transparent to-white/20" />
              </div>

              <div className="flex flex-col items-center mt-12 max-w-5xl mx-auto w-full">
                <p className="text-[10px] font-black uppercase tracking-[0.8em] text-white/30 mb-8 italic border-b border-white/5 pb-1">MIT-ADT INSTITUTIONAL PROTOCOL</p>
                
                <div className="flex flex-col md:flex-row items-center justify-center gap-12 md:gap-24 w-full px-8">
                  {/* Left: Developers */}
                  <div className="flex flex-col items-center space-y-5 flex-1">
                    <p className="text-[10px] font-black uppercase tracking-[0.4em] text-white/30">Developers</p>
                    <div className="flex flex-col items-center gap-3">
                      <p className="text-2xl md:text-3xl font-black text-white uppercase tracking-tight leading-none whitespace-nowrap">Gaurav Talele</p>
                      <p className="text-2xl md:text-3xl font-black text-white uppercase tracking-tight leading-none whitespace-nowrap">Anaykumar Chaudhari</p>
                    </div>
                  </div>

                  {/* Vertical Divider */}
                  <div className="hidden md:block w-[1px] h-28 bg-gradient-to-b from-transparent via-white/10 to-transparent self-center" />

                  {/* Right: Supervisor */}
                  <div className="flex flex-col items-center space-y-5 flex-1">
                    <p className="text-[10px] font-black uppercase tracking-[0.4em] text-white/30">Executive Supervisor</p>
                    <div className="flex flex-col items-center">
                      <p className="text-xl md:text-2xl font-cinzel font-black text-academic-gold tracking-tight leading-tight whitespace-nowrap">Prof Dr Ganesh Pathak</p>
                    </div>
                  </div>
                </div>

                <div className="mt-16 pt-8 border-t border-white/5 w-full text-center">
                  <p className="text-sm md:text-base font-bold text-white/10 uppercase tracking-[1em]">MIT-ADT University</p>
                </div>
              </div>

              <div className="mt-24 pt-12 border-t border-white/5 max-w-lg mx-auto">
                <p className="text-sm text-white/40 font-medium leading-relaxed italic">
                  "This platform represents the synthesis of academic precision and modern engineering, 
                  developed to redefine the standards of institutional intelligence and personnel appraisal."
                </p>
              </div>
            </motion.div>

            {/* Decorative Grid Lines */}
            <div className="absolute inset-0 pointer-events-none opacity-[0.03]">
              <div className="w-full h-full" style={{ backgroundImage: 'linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px)', backgroundSize: '100px 100px' }}></div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
