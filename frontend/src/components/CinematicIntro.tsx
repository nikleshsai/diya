import { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Play } from 'lucide-react';

interface CinematicIntroProps {
  onComplete: () => void;
  reducedMotion: boolean;
}

export function CinematicIntro({ onComplete, reducedMotion }: CinematicIntroProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const completedRef = useRef(false);

  const [isReady, setIsReady] = useState(false);
  const [autoplayBlocked, setAutoplayBlocked] = useState(false);
  const [hasError, setHasError] = useState(false);

  const finishIntro = useCallback(() => {
    if (completedRef.current) return;
    completedRef.current = true;
    if (videoRef.current) {
      videoRef.current.pause();
    }
    onComplete();
  }, [onComplete]);

  useEffect(() => {
    const prevHtmlOverflow = document.documentElement.style.overflow;
    const prevBodyOverflow = document.body.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
    return () => {
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.body.style.overflow = prevBodyOverflow;
    };
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    let cancelled = false;
    video.muted = true;
    video.defaultMuted = true;
    try {
      video.currentTime = 0;
    } catch {
      /* ignore if metadata not yet loaded */
    }

    const playPromise = video.play();
    if (playPromise !== undefined) {
      playPromise.catch((err: unknown) => {
        if (cancelled) return;
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setAutoplayBlocked(true);
      });
    }

    return () => {
      cancelled = true;
      video.pause();
    };
  }, []);

  useEffect(() => {
    if (!hasError) return;
    const timer = window.setTimeout(() => finishIntro(), 900);
    return () => window.clearTimeout(timer);
  }, [hasError, finishIntro]);

  const handleManualPlay = () => {
    const video = videoRef.current;
    if (!video) {
      finishIntro();
      return;
    }
    setAutoplayBlocked(false);
    video.play().catch(() => {
      finishIntro();
    });
  };

  return (
    <motion.div
      initial={{ opacity: 1 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: reducedMotion ? 0.2 : 0.7, ease: [0.22, 1, 0.36, 1] }}
      className="fixed inset-0 z-50 flex h-dvh w-screen items-center justify-center overflow-hidden bg-[#E8DCC8] select-none"
      role="dialog"
      aria-label="Diya Boutique Brand Introduction"
    >
      {/* Full-screen HTML5 Intro Video */}
      {!hasError && (
        <video
          ref={videoRef}
          autoPlay
          muted
          playsInline
          preload="auto"
          controls={false}
          disablePictureInPicture
          onLoadedMetadata={() => {
            if (videoRef.current && videoRef.current.currentTime > 0.25) {
              videoRef.current.currentTime = 0;
            }
          }}
          onLoadedData={() => setIsReady(true)}
          onPlaying={() => setIsReady(true)}
          onCanPlay={() => setIsReady(true)}
          onEnded={finishIntro}
          onError={() => setHasError(true)}
          className={`h-full w-full object-center transition-opacity duration-200 portrait:object-contain landscape:object-cover ${
            isReady ? 'opacity-100' : 'opacity-0'
          }`}
        >
          <source src="/videos/diya-intro.mp4" type="video/mp4" />
        </video>
      )}

      {/* Subtle fallback if autoplay is blocked or video fails to load */}
      {(autoplayBlocked || hasError) && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-[#F8F5EF]/95 px-6 text-center">
          <h1 className="font-editorial text-4xl font-semibold tracking-[0.18em] uppercase text-[#28231F] sm:text-6xl">
            DIYA BOUTIQUE
          </h1>
          <p className="font-editorial mt-3 text-lg italic text-[#722F43] sm:text-2xl">
            Crafted with Tradition. Designed for You.
          </p>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            {autoplayBlocked && !hasError && (
              <button
                type="button"
                onClick={handleManualPlay}
                className="inline-flex items-center gap-2 rounded-full border border-[#B08D57] bg-[#F8F5EF] px-6 py-2.5 text-xs font-medium tracking-[0.18em] uppercase text-[#28231F] transition-colors hover:bg-[#E8DCC8]"
              >
                <Play className="h-3.5 w-3.5" />
                <span>Play Intro</span>
              </button>
            )}
            <button
              type="button"
              onClick={finishIntro}
              className="inline-flex items-center gap-2 rounded-full bg-[#722F43] px-6 py-2.5 text-xs font-medium tracking-[0.18em] uppercase text-[#F8F5EF] transition-colors hover:bg-[#5c2435]"
            >
              <span>Enter Boutique</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Top-right Skip Intro button — shown only once video is ready */}
      {isReady && (
        <div className="fixed right-4 top-4 z-20 sm:right-8 sm:top-6">
          <button
            type="button"
            onClick={finishIntro}
            className="group inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-full border border-[#B08D57]/50 bg-[#F8F5EF]/80 px-4 py-2 text-[11px] font-medium tracking-[0.2em] uppercase text-[#28231F] shadow-sm backdrop-blur-md transition-all hover:border-[#722F43] hover:bg-[#722F43] hover:text-[#F8F5EF] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B08D57] sm:text-xs"
          >
            <span>Skip Intro</span>
            <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
          </button>
        </div>
      )}
    </motion.div>
  );
}
