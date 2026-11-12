import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowRight } from 'lucide-react';

const words = [
  { text: 'Hello', lang: 'English' },
  { text: 'à¤¨à¤®à¤¸à¥à¤¤à¥‡', lang: 'Hindi' },
  { text: 'à¦¨à¦®à¦¸à§à¦•à¦¾à¦°', lang: 'Bengali' },
  { text: 'à°¨à°®à°¸à±à°•à°¾à°°à°‚', lang: 'Telugu' },
  { text: 'à®µà®£à®•à¯à®•à®®à¯', lang: 'Tamil' },
  { text: 'à¤ªà¥à¤°à¤£à¤¾à¤®', lang: 'Bhojpuri' },
  { text: 'à¤¨à¤®à¤¸à¥à¤•à¤¾à¤°', lang: 'Marathi' },
];

export default function WordsPreloader() {
  const [visible, setVisible] = useState(() => {
    // Check if user already saw it this session
    if (typeof window !== 'undefined' && sessionStorage.getItem('fg_preloader_seen')) {
      return false;
    }
    return true;
  });
  const [isExiting, setIsExiting] = useState(false);
  const [panelsSliding, setPanelsSliding] = useState(false);
  const [wordIndex, setWordIndex] = useState(0);

  // Fast cycle words: 280ms each (total ~2 seconds)
  useEffect(() => {
    if (!visible) return;
    const wordTimer = setInterval(() => {
      setWordIndex((prev) => (prev + 1) % words.length);
    }, 280);
    return () => clearInterval(wordTimer);
  }, [visible]);

  // Initiate exit after 2000ms
  useEffect(() => {
    if (!visible) return;
    const startExitTimer = setTimeout(() => {
      triggerExit();
    }, 2100);

    return () => clearTimeout(startExitTimer);
  }, [visible]);

  const triggerExit = () => {
    if (typeof window !== 'undefined') {
      sessionStorage.setItem('fg_preloader_seen', 'true');
    }
    setIsExiting(true);
    setPanelsSliding(true);
    setTimeout(() => {
      setVisible(false);
    }, 600);
  };

  if (!visible) return null;

  return (
    <AnimatePresence>
      {visible && (
        <div
          onClick={triggerExit}
          className="cursor-pointer"
          title="Click anywhere to enter"
        >
          {/* LEFT PANEL */}
          <motion.div
            initial={{ x: 0 }}
            animate={{ x: panelsSliding ? '-100%' : 0 }}
            transition={{ duration: 0.5, ease: [0.76, 0, 0.24, 1] }}
            style={{
              position: 'fixed',
              top: 0,
              left: 0,
              width: '50vw',
              height: '100vh',
              background: '#F9F9F7',
              zIndex: 9999,
              pointerEvents: panelsSliding ? 'none' : 'auto',
            }}
          />

          {/* RIGHT PANEL */}
          <motion.div
            initial={{ x: 0 }}
            animate={{ x: panelsSliding ? '100%' : 0 }}
            transition={{ duration: 0.5, ease: [0.76, 0, 0.24, 1] }}
            style={{
              position: 'fixed',
              top: 0,
              right: 0,
              width: '50vw',
              height: '100vh',
              background: '#F9F9F7',
              zIndex: 9999,
              pointerEvents: panelsSliding ? 'none' : 'auto',
            }}
          />

          {/* SKIP BUTTON TOP RIGHT */}
          <div
            style={{
              position: 'fixed',
              top: '24px',
              right: '24px',
              zIndex: 10001,
            }}
          >
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                triggerExit();
              }}
              className="px-3.5 py-1.5 rounded-full bg-white/90 border border-[#E5E7EB] text-[#4B5563] hover:text-[#C12E45] hover:border-[#C12E45] text-xs font-semibold shadow-xs flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <span>Skip intro</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* CENTERED WORD & LANGUAGE CONTAINER */}
          <div
            style={{
              position: 'fixed',
              top: '50%',
              left: '50%',
              transform: 'translate(-50%, -50%)',
              zIndex: 10000,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              textAlign: 'center',
              pointerEvents: 'none',
            }}
          >
            <AnimatePresence mode="wait">
              {!isExiting && (
                <motion.div
                  key={wordIndex}
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -15 }}
                  transition={{ duration: 0.2 }}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {/* Regional Greeting Word */}
                  <span
                    className="text-[2.5rem] md:text-[3.75rem] leading-tight"
                    style={{
                      fontFamily:
                        '"Playfair Display", "Noto Serif Devanagari", "Noto Serif Bengali", "Noto Serif Telugu", "Noto Serif Tamil", Georgia, serif',
                      color: '#1F2937',
                      fontWeight: 600,
                      letterSpacing: '-0.02em',
                    }}
                  >
                    {words[wordIndex].text}
                  </span>

                  {/* Language Label */}
                  <span
                    style={{
                      fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
                      fontSize: '0.8125rem',
                      color: '#6B7280',
                      marginTop: '0.75rem',
                      letterSpacing: '0.05em',
                      textTransform: 'uppercase',
                      fontWeight: 500,
                    }}
                  >
                    {words[wordIndex].lang}
                  </span>

                  <span className="text-[11px] text-[#9CA3AF] mt-3">
                    Click anywhere to enter
                  </span>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      )}
    </AnimatePresence>
  );
}
