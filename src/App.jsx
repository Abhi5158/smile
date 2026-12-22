import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Volume2, VolumeX, RotateCcw, Upload } from 'lucide-react';
import customMusic from './assets/music.mp3'; 


// ============================================================================
// Configuration & Constants
// ============================================================================

const PORTRAIT_CONFIG = {
  // Logical internal offscreen canvas resolution (4:5 portrait ratio)
  width: 960,
  height: 1200,
  // Local paths probed automatically in order (never sets crossOrigin on local paths)
  imageCandidates: [
    '/assets/Nisha.png',
    '/assets/nisha.png',
    './assets/Nisha.png',
    './assets/nisha.png',
    '/Nisha.png',
    '/nisha.png',
    '/assets/nisha.jpg',
    './assets/nisha.jpg',
  ],
  musicPath: './assets/music.mp3',
  musicVolume: 0.7,
  // Poetic reveal duration in milliseconds
  assemblyDurationMs: 5800,
  // Magnifying loupe settings
  loupeZoom: 2.5,
  loupeRadiusCss: 78,
  // Canvas font stack
  fontStack:
    "'Barlow Condensed', 'Arial Narrow', 'Helvetica Neue', Arial, sans-serif",
};

const PORTRAIT_WORDS = [
  'NISHA',
  'PIDDI',
  'SMILE PLEASE',
  'CUTE',
  'LAUGHTER',
  'KINDNESS',
  'SUNSHINE',
  'HAPPINESS',
  'LITTLE MOMENTS',
  'KEEP SMILING',
  'BEAUTIFUL SMILE',
  'EYES',
];

const RESPONSES = {
  yes: {
    label: 'YES 😤',
    ariaLabel: 'Answer yes, still mad',
    reply: 'Okay okay, I accept my punishment. But can I have 2 minutes? 🥹',
  },
  no: {
    label: 'NO 😌',
    ariaLabel: 'Answer no, not mad anymore',
    reply: 'WAIT. REALLY? Let me screenshot this historic moment. 😂',
  },
};

const clamp = (value, min, max) => (value < min ? min : value > max ? max : value);

// Deterministic pseudo-random helper for clean repeatable layouts
const hashRand = (seed) => {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
};

// ============================================================================
// Component 0: ErrorBoundary (Prevents White Screens)
// ============================================================================

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      message: error?.message || 'Something unexpected happened.',
    };
  }

  componentDidCatch() {
    // Handled gracefully by fallback UI
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            backgroundColor: '#000000',
            color: '#ffffff',
            minHeight: '100vh',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '24px',
            textAlign: 'center',
            fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, sans-serif',
          }}
        >
          <p
            style={{
              fontFamily: 'Cormorant Garamond, Georgia, serif',
              fontStyle: 'italic',
              fontSize: '28px',
              color: '#f2b5c8',
              marginBottom: '12px',
            }}
          >
            Just a little hiccup...
          </p>
          <p style={{ fontSize: '13px', color: '#a1a1aa', marginBottom: '24px' }}>
            {this.state.message}
          </p>
          <button
            type="button"
            onClick={() => this.setState({ hasError: false, message: '' })}
            style={{
              padding: '10px 24px',
              borderRadius: '9999px',
              border: '1px solid rgba(242,181,200,0.4)',
              backgroundColor: 'rgba(242,181,200,0.1)',
              color: '#ffffff',
              fontSize: '12px',
              letterSpacing: '0.15em',
              textTransform: 'uppercase',
              cursor: 'pointer',
            }}
          >
            Try Again
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}

// ============================================================================
// Component 1: GlobalStyles (Google Fonts Injection & Pure Black Theme)
// ============================================================================

function GlobalStyles() {
  useEffect(() => {
    const id = 'nisha-google-fonts';
    if (!document.getElementById(id)) {
      const link = document.createElement('link');
      link.id = id;
      link.rel = 'stylesheet';
      link.href =
        'https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@500;700;900&family=Cormorant+Garamond:ital,wght@0,400;0,500;1,400;1,500&family=Inter:wght@300;400;500&display=swap';
      document.head.appendChild(link);
    }
  }, []);

  return (
    <style>{`
      html, body, #root {
        background-color: #000000;
        color: #ffffff;
        margin: 0;
        padding: 0;
        min-height: 100vh;
        font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
        -webkit-font-smoothing: antialiased;
        overflow-x: hidden;
      }

      .font-serif-poetic {
        font-family: 'Cormorant Garamond', Georgia, serif;
      }

      @keyframes fadeBlurIn {
        0% {
          opacity: 0;
          transform: translateY(12px);
          filter: blur(5px);
        }
        100% {
          opacity: 1;
          transform: translateY(0);
          filter: blur(0);
        }
      }

      .animate-fade-blur {
        animation: fadeBlurIn 0.95s cubic-bezier(0.22, 1, 0.36, 1) forwards;
      }

      @keyframes breatheAura {
        0%, 100% {
          opacity: 0.42;
          transform: scale(0.96);
        }
        50% {
          opacity: 0.72;
          transform: scale(1.03);
        }
      }

      .animate-breathe-aura {
        animation: breatheAura 5.2s ease-in-out infinite;
      }

      @keyframes eqBar {
        0%, 100% {
          transform: scaleY(0.3);
        }
        50% {
          transform: scaleY(1);
        }
      }

      .eq-bar-1 { animation: eqBar 0.9s ease-in-out infinite; }
      .eq-bar-2 { animation: eqBar 0.7s ease-in-out 0.16s infinite; }
      .eq-bar-3 { animation: eqBar 1.05s ease-in-out 0.3s infinite; }
    `}</style>
  );
}

// ============================================================================
// Component 2: MusicPlayer (Gentle MP3 + Dreamy Web Audio Arpeggio Fallback)
// ============================================================================

function MusicPlayer() {
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef(null);
  const audioCtxRef = useRef(null);
  const synthTimerRef = useRef(null);
  const playingRef = useRef(false);

  const stopSynth = useCallback(() => {
    if (synthTimerRef.current) {
      clearInterval(synthTimerRef.current);
      synthTimerRef.current = null;
    }
    if (audioCtxRef.current) {
      try {
        audioCtxRef.current.close();
      } catch {
        // Ignore AudioContext close error
      }
      audioCtxRef.current = null;
    }
  }, []);

  const startSynthFallback = useCallback(() => {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;

      const ctx = new AudioCtx();
      audioCtxRef.current = ctx;

      const masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(0.065, ctx.currentTime);
      masterGain.connect(ctx.destination);

      // Soft ambient progression: Fmaj7 -> G6 -> Em7 -> Am7
      const chords = [
        [174.61, 220.0, 261.63, 329.63],
        [196.0, 246.94, 293.66, 329.63],
        [164.81, 196.0, 246.94, 293.66],
        [220.0, 261.63, 329.63, 392.0],
      ];

      let step = 0;

      const triggerArpeggio = () => {
        if (!audioCtxRef.current || !playingRef.current) return;
        const now = ctx.currentTime;
        const chord = chords[step % chords.length];
        step += 1;

        chord.forEach((freq, i) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          const noteStart = now + i * 0.22;

          osc.frequency.setValueAtTime(freq, noteStart);
          gain.gain.setValueAtTime(0.0001, noteStart);
          gain.gain.exponentialRampToValueAtTime(0.24 / chord.length, noteStart + 0.55);
          gain.gain.exponentialRampToValueAtTime(0.0001, noteStart + 3.8);

          osc.connect(gain);
          gain.connect(masterGain);
          osc.start(noteStart);
          osc.stop(noteStart + 4.0);
        });
      };

      triggerArpeggio();
      synthTimerRef.current = setInterval(triggerArpeggio, 4000);
    } catch {
      // Silently ignore if audio synthesis is unavailable
    }
  }, []);

  const toggleMusic = useCallback(async () => {
    if (playingRef.current) {
      playingRef.current = false;
      setIsPlaying(false);
      if (audioRef.current) {
        try {
          audioRef.current.pause();
        } catch {
          // Ignore pause error
        }
      }
      stopSynth();
      return;
    }

    playingRef.current = true;
    setIsPlaying(true);

    try {
      if (!audioRef.current) {
        const audio = new Audio(PORTRAIT_CONFIG.musicPath);
        audio.loop = true;
        audio.volume = PORTRAIT_CONFIG.musicVolume;
        audioRef.current = audio;
      }
      await audioRef.current.play();
    } catch {
      // Fall back cleanly to generative ambient chord arpeggio pad
      if (playingRef.current) {
        startSynthFallback();
      }
    }
  }, [startSynthFallback, stopSynth]);

  useEffect(() => {
    return () => {
      playingRef.current = false;
      if (audioRef.current) {
        try {
          audioRef.current.pause();
        } catch {
          // Ignore
        }
      }
      stopSynth();
    };
  }, [stopSynth]);

  return (
    <button
      type="button"
      onClick={toggleMusic}
      aria-label={isPlaying ? 'Pause background music' : 'Play background music'}
      aria-pressed={isPlaying}
      className="fixed top-4 right-4 sm:top-5 sm:right-6 z-40 flex items-center gap-2 px-3.5 py-2 rounded-full border border-white/15 bg-black/75 backdrop-blur-md text-zinc-200 hover:text-white hover:border-[#f2b5c8]/55 transition-all duration-300 cursor-pointer"
    >
      {isPlaying ? (
        <Volume2 className="w-4 h-4 text-[#f2b5c8]" />
      ) : (
        <VolumeX className="w-4 h-4 text-zinc-400" />
      )}

      {isPlaying ? (
        <span aria-hidden="true" className="flex items-end gap-[3px] h-3.5 pr-0.5">
          <span className="w-[2px] h-full bg-[#f2b5c8] rounded-full origin-bottom eq-bar-1" />
          <span className="w-[2px] h-full bg-[#fce7f3] rounded-full origin-bottom eq-bar-2" />
          <span className="w-[2px] h-full bg-[#f2b5c8] rounded-full origin-bottom eq-bar-3" />
        </span>
      ) : (
        <span className="text-[11px] uppercase tracking-[0.16em] font-medium text-zinc-300">
          Music
        </span>
      )}
    </button>
  );
}

// ============================================================================
// Component 3: PhotoUploader (Fallback Drag & Drop Picker)
// ============================================================================

function PhotoUploader({ onPhotoSelect }) {
  const inputRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleFile = (file) => {
    if (!file || !file.type.startsWith('image/')) return;
    try {
      const url = URL.createObjectURL(file);
      onPhotoSelect(url);
    } catch {
      // Ignore invalid file errors
    }
  };

  return (
    <div className="min-h-screen w-full flex flex-col items-center justify-center px-6 py-12 text-center animate-fade-blur">
      <p className="font-serif-poetic italic text-3xl sm:text-4xl text-[#f2b5c8] mb-3">
        Nisha – A Little Something for You
      </p>
      <p className="text-xs sm:text-sm text-zinc-400 max-w-md mb-8 leading-relaxed">
        Place <code className="text-zinc-200">Nisha.png</code> inside{' '}
        <code className="text-zinc-200">public/assets/</code>, or choose her
        photo below to render the typography portrait right now.
      </p>

      <div
        role="button"
        tabIndex={0}
        aria-label="Upload Nisha's photograph"
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') inputRef.current?.click();
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          handleFile(e.dataTransfer?.files?.[0]);
        }}
        className={`w-full max-w-sm p-10 rounded-3xl border border-dashed transition-all duration-300 cursor-pointer flex flex-col items-center gap-4 ${
          isDragging
            ? 'border-[#f2b5c8] bg-[#f2b5c8]/10'
            : 'border-white/20 bg-white/[0.02] hover:border-[#f2b5c8]/60 hover:bg-white/[0.04]'
        }`}
      >
        <div className="w-12 h-12 rounded-full bg-[#f2b5c8]/10 border border-[#f2b5c8]/30 flex items-center justify-center">
          <Upload className="w-5 h-5 text-[#f2b5c8]" />
        </div>
        <div>
          <p className="text-sm font-medium text-white">Tap or drop photo here</p>
          <p className="text-xs text-zinc-500 mt-1">PNG, JPG or WebP</p>
        </div>
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => handleFile(e.target.files?.[0])}
        />
      </div>
    </div>
  );
}

// ============================================================================
// Component 4: TypographyPortrait
// High-Resolution 960x1200 Offscreen `source-in` Luminance-Graded Engine
// + 5.8s Smooth Tiled Reveal + Interactive 2.5x Magnifying Loupe
// ============================================================================

function TypographyPortrait({ imageSrc, isBlackout, replayKey, onAssembled }) {
  const displayCanvasRef = useRef(null);
  const bakedMaskRef = useRef(null);
  const onAssembledRef = useRef(onAssembled);

  const [isReady, setIsReady] = useState(false);
  const [loupe, setLoupe] = useState({
    active: false,
    cssX: 0,
    cssY: 0,
    canvasW: 1,
    canvasH: 1,
  });

  useEffect(() => {
    onAssembledRef.current = onAssembled;
  }, [onAssembled]);

  useEffect(() => {
    setIsReady(false);
    setLoupe((prev) => (prev.active ? { ...prev, active: false } : prev));
  }, [replayKey, isBlackout, imageSrc]);

  useEffect(() => {
    if (!imageSrc || isBlackout) return;

    let cancelled = false;
    let rafId = null;

    const W = PORTRAIT_CONFIG.width;
    const H = PORTRAIT_CONFIG.height;

    const loadFontsWithTimeout = () =>
      new Promise((resolve) => {
        const timer = setTimeout(resolve, 700);
        if (document.fonts && document.fonts.ready) {
          document.fonts.ready
            .then(() => {
              clearTimeout(timer);
              resolve();
            })
            .catch(() => {
              clearTimeout(timer);
              resolve();
            });
        } else {
          clearTimeout(timer);
          resolve();
        }
      });

    const loadImage = (src) =>
      new Promise((resolve, reject) => {
        const img = new Image();
        // Only set crossOrigin for external origins; local paths stay untainted
        if (
          /^https?:\/\//i.test(src) &&
          !src.startsWith(window.location.origin)
        ) {
          img.crossOrigin = 'anonymous';
        }
        img.onload = () => {
          if (img.naturalWidth > 0) resolve(img);
          else reject(new Error('Image has zero width'));
        };
        img.onerror = () => reject(new Error('Failed to load image'));
        img.src = src;
      });

    const buildAndAnimate = async () => {
      try {
        const [img] = await Promise.all([
          loadImage(imageSrc),
          loadFontsWithTimeout(),
        ]);

        if (cancelled || !displayCanvasRef.current) return;

        // ------------------------------------------------------------------
        // Step A: Source Framing (srcCanvas, 960x1200)
        // ------------------------------------------------------------------
        const srcCanvas = document.createElement('canvas');
        srcCanvas.width = W;
        srcCanvas.height = H;
        const srcCtx = srcCanvas.getContext('2d', { willReadFrequently: true });
        if (!srcCtx) return;

        srcCtx.fillStyle = '#000000';
        srcCtx.fillRect(0, 0, W, H);

        const imgW = img.naturalWidth;
        const imgH = img.naturalHeight;
        const imgRatio = imgW / imgH;
        const boxRatio = W / H;

        let drawW = W;
        let drawH = H;
        let offsetX = 0;
        let offsetY = 0;

        if (imgRatio > boxRatio) {
          drawH = H;
          drawW = H * imgRatio;
          offsetX = (W - drawW) * 0.5;
        } else {
          drawW = W;
          drawH = W / imgRatio;
          // Raised slightly vertically (0.42) so face, hair & saree fit cleanly
          offsetY = (H - drawH) * 0.42;
        }

        srcCtx.drawImage(img, offsetX, offsetY, drawW, drawH);

        // ------------------------------------------------------------------
        // Step B: Unsharp Mask + Auto-Contrast + Subtle Blush Duotone
        // ------------------------------------------------------------------
        const blurCanvas = document.createElement('canvas');
        blurCanvas.width = 120;
        blurCanvas.height = 150;
        const blurCtx = blurCanvas.getContext('2d');
        if (blurCtx) {
          blurCtx.imageSmoothingEnabled = true;
          blurCtx.imageSmoothingQuality = 'high';
          blurCtx.drawImage(srcCanvas, 0, 0, 120, 150);
        }

        const lowFreqCanvas = document.createElement('canvas');
        lowFreqCanvas.width = W;
        lowFreqCanvas.height = H;
        const lowFreqCtx = lowFreqCanvas.getContext('2d', {
          willReadFrequently: true,
        });
        if (lowFreqCtx) {
          lowFreqCtx.imageSmoothingEnabled = true;
          lowFreqCtx.imageSmoothingQuality = 'high';
          lowFreqCtx.drawImage(blurCanvas, 0, 0, W, H);
        }

        const srcData = srcCtx.getImageData(0, 0, W, H);
        const lowData = lowFreqCtx.getImageData(0, 0, W, H);
        const srcPx = srcData.data;
        const lowPx = lowData.data;

        // Robust p2 / p98 luminance histogram (sampled every 4th pixel)
        const hist = new Uint32Array(256);
        let sampleCount = 0;
        for (let i = 0; i < srcPx.length; i += 16) {
          const lum = Math.round(
            0.299 * srcPx[i] + 0.587 * srcPx[i + 1] + 0.114 * srcPx[i + 2]
          );
          hist[lum] += 1;
          sampleCount += 1;
        }

        const p2Target = Math.floor(sampleCount * 0.02);
        const p98Target = Math.floor(sampleCount * 0.98);
        let acc = 0;
        let p2 = 8;
        let p98 = 242;
        let gotP2 = false;

        for (let bin = 0; bin < 256; bin++) {
          acc += hist[bin];
          if (!gotP2 && acc >= p2Target) {
            p2 = bin;
            gotP2 = true;
          }
          if (acc >= p98Target) {
            p98 = bin;
            break;
          }
        }

        p2 = clamp(p2, 0, 85);
        p98 = clamp(p98, 165, 255);
        const lumSpan = Math.max(40, p98 - p2);

        const artCanvas = document.createElement('canvas');
        artCanvas.width = W;
        artCanvas.height = H;
        const artCtx = artCanvas.getContext('2d');
        if (!artCtx) return;

        const outData = artCtx.createImageData(W, H);
        const outPx = outData.data;

        // Compact 96x120 brightness grid to guide per-word font weights
        const gridW = 96;
        const gridH = 120;
        const lumGrid = new Float32Array(gridW * gridH);
        const lumGridCounts = new Uint16Array(gridW * gridH);

        for (let y = 0; y < H; y++) {
          const ny = y / H;
          // Gentle top/bottom fades only across outermost 8%
          const edgeY =
            ny < 0.08
              ? ny / 0.08
              : ny > 0.92
              ? (1 - ny) / 0.08
              : 1;
          const gy = Math.min(gridH - 1, Math.floor(ny * gridH));
          const rowBase = y * W;

          for (let x = 0; x < W; x++) {
            const nx = x / W;
            const i = (rowBase + x) * 4;

            const r = srcPx[i];
            const g = srcPx[i + 1];
            const b = srcPx[i + 2];

            const lum = 0.299 * r + 0.587 * g + 0.114 * b;
            const lowLum =
              0.299 * lowPx[i] + 0.587 * lowPx[i + 1] + 0.114 * lowPx[i + 2];

            const L = clamp((lum - p2) / lumSpan, 0, 1);
            const Llow = clamp((lowLum - p2) / lumSpan, 0, 1);

            // Crisp unsharp detail boost preserves eyes, lashes, teeth, bindi & embroidery
            const Ld = clamp(L + 0.85 * (L - Llow), 0, 1);

            // Dark-background brightness lift blended with smooth S-curve
            const Lboost = Math.pow(Ld, 0.64);
            const smooth = Lboost * Lboost * (3 - 2 * Lboost);
            let v = clamp(Lboost * 0.68 + smooth * 0.32, 0, 1);

            // Very gentle wide elliptical vignette (fade only starts past 0.62)
            const dx = (nx - 0.5) / 0.5;
            const dy = (ny - 0.45) / 0.55;
            const dist = Math.hypot(dx, dy);
            let vig = 1;
            if (dist > 0.62) {
              const t = clamp((dist - 0.62) / (1.05 - 0.62), 0, 1);
              vig = 1 - t * t * (3 - 2 * t);
            }
            v *= vig * edgeY;

            // Subtle blush-pink accent derived from warmth/pinkness of source pixel
            const rose = clamp((r - g * 0.88 - b * 0.15) / 130, 0, 1);
            const roseMix = rose * 0.62;

            const baseR = 255 * v;
            const baseG = 246 * v;
            const baseB = 244 * v;

            const tintR = 248 * v;
            const tintG = 160 * v;
            const tintB = 192 * v;

            outPx[i] = Math.round(baseR * (1 - roseMix) + tintR * roseMix);
            outPx[i + 1] = Math.round(baseG * (1 - roseMix) + tintG * roseMix);
            outPx[i + 2] = Math.round(baseB * (1 - roseMix) + tintB * roseMix);
            outPx[i + 3] = 255;

            const gx = Math.min(gridW - 1, Math.floor(nx * gridW));
            const gi = gy * gridW + gx;
            lumGrid[gi] += v;
            lumGridCounts[gi] += 1;
          }
        }

        artCtx.putImageData(outData, 0, 0);

        for (let gi = 0; gi < lumGrid.length; gi++) {
          if (lumGridCounts[gi] > 0) {
            lumGrid[gi] /= lumGridCounts[gi];
          }
        }

        const sampleGridLum = (px, py) => {
          const gx = clamp(Math.floor((px / W) * gridW), 0, gridW - 1);
          const gy = clamp(Math.floor((py / H) * gridH), 0, gridH - 1);
          return lumGrid[gy * gridW + gx];
        };

        // ------------------------------------------------------------------
        // Step C: Luminance-Weighted Packed Typography Mask (maskCanvas)
        // ------------------------------------------------------------------
        const maskCanvas = document.createElement('canvas');
        maskCanvas.width = W;
        maskCanvas.height = H;
        const maskCtx = maskCanvas.getContext('2d');
        if (!maskCtx) return;

        maskCtx.clearRect(0, 0, W, H);
        maskCtx.fillStyle = '#FFFFFF';
        maskCtx.strokeStyle = '#FFFFFF';
        maskCtx.textBaseline = 'top';
        maskCtx.textAlign = 'left';

        const rowSizes = [12, 14, 16];
        let y = -2;
        let rowIdx = 0;
        let wordIdx = 0;

        while (y < H) {
          const fontSize = rowSizes[rowIdx % rowSizes.length];
          const rowStep = fontSize * 0.8;
          // Pseudo-random horizontal offset so words never form rigid columns
          let x = -Math.floor(hashRand(rowIdx * 13.7) * 95);

          while (x < W + 24) {
            const word = PORTRAIT_WORDS[wordIdx % PORTRAIT_WORDS.length];
            wordIdx += 1;

            // Approximate word center luminance to pick dynamic font weight
            const estWidth = word.length * fontSize * 0.44;
            const lum = sampleGridLum(x + estWidth * 0.5, y + fontSize * 0.45);

            let weight = 700;
            let gap = 3 + hashRand(wordIdx * 7.1) * 2;
            let stroke = false;

            if (lum > 0.52) {
              weight = 900;
              stroke = true;
              gap = 3 + hashRand(wordIdx * 3.3) * 1.6;
            } else if (lum < 0.26) {
              weight = 500;
              gap = 6 + hashRand(wordIdx * 5.9) * 3;
            }

            maskCtx.font = `${weight} ${fontSize}px ${PORTRAIT_CONFIG.fontStack}`;
            const measuredW = maskCtx.measureText(word).width;

            if (stroke) {
              maskCtx.lineWidth = 0.45;
              maskCtx.strokeText(word, x, y);
            }
            maskCtx.fillText(word, x, y);

            // Occasional subtle dot separator in mid/bright regions
            if (lum >= 0.26 && hashRand(wordIdx * 19.3) > 0.72) {
              const dotX = x + measuredW + gap * 0.4;
              maskCtx.fillText('·', dotX, y);
              x += measuredW + gap + 5;
            } else {
              x += measuredW + gap;
            }
          }

          y += rowStep;
          rowIdx += 1;
        }

        // ------------------------------------------------------------------
        // Step D: Pure `source-in` Composite (CRITICAL ORDER)
        // Zero raw photograph beneath! Only letter strokes carry light & blush.
        // ------------------------------------------------------------------
        maskCtx.globalCompositeOperation = 'source-in';
        maskCtx.drawImage(artCanvas, 0, 0, W, H);
        maskCtx.globalCompositeOperation = 'source-over';

        // Store finished portrait for instant static rest & 2.5x loupe
        bakedMaskRef.current = maskCanvas;

        // ------------------------------------------------------------------
        // Step 4: Graceful 5.8s Outward-Staggered Tiled Reveal (NO blinking!)
        // ------------------------------------------------------------------
        const displayCanvas = displayCanvasRef.current;
        if (!displayCanvas) return;
        const dCtx = displayCanvas.getContext('2d', { alpha: false });
        if (!dCtx) return;

        displayCanvas.width = W;
        displayCanvas.height = H;

        const bandHeight = 10; // 120 horizontal bands
        const tiles = [];
        const faceCenterX = W * 0.5;
        const faceCenterY = H * 0.42;
        const maxRadius = Math.hypot(W * 0.55, H * 0.6);

        const totalSec = PORTRAIT_CONFIG.assemblyDurationMs / 1000;
        const tileDurSec = 1.65;
        const maxDelaySec = Math.max(0.2, totalSec - tileDurSec);

        let tileSeed = 1;
        for (let ty = 0; ty < H; ty += bandHeight) {
          const th = Math.min(bandHeight, H - ty);
          const cols = 2 + (Math.floor(hashRand(ty * 0.37) * 2)); // 2 or 3 horizontal segments
          const colW = W / cols;

          for (let c = 0; c < cols; c++) {
            const tx = Math.round(c * colW);
            const tw = c === cols - 1 ? W - tx : Math.ceil(colW);

            const cx = tx + tw * 0.5;
            const cy = ty + th * 0.5;
            const distNorm = clamp(
              Math.hypot(cx - faceCenterX, cy - faceCenterY) / maxRadius,
              0,
              1
            );

            // Center eyes & smile emerge first, hair & saree settle gracefully outward
            const jitter = (hashRand(tileSeed * 29.1) - 0.5) * 0.22;
            const delay = clamp(
              (distNorm * 0.88 + jitter) * maxDelaySec,
              0,
              maxDelaySec
            );

            const offsetStartX = (hashRand(tileSeed * 11.3) * 2 - 1) * 26;
            const offsetStartY = (hashRand(tileSeed * 17.7) * 2 - 1) * 16;

            tiles.push({
              tx,
              ty,
              tw,
              th,
              delay,
              ox: offsetStartX,
              oy: offsetStartY,
            });
            tileSeed += 1;
          }
        }

        const startTime = performance.now();

        const renderReveal = (now) => {
          if (cancelled) return;

          const elapsedSec = (now - startTime) / 1000;

          dCtx.fillStyle = '#000000';
          dCtx.fillRect(0, 0, W, H);

          if (elapsedSec >= totalSec) {
            dCtx.globalAlpha = 1;
            dCtx.drawImage(maskCanvas, 0, 0, W, H);
            setIsReady(true);
            onAssembledRef.current?.();
            return; // Stop rAF completely (0% CPU usage at rest!)
          }

          for (let i = 0; i < tiles.length; i++) {
            const tile = tiles[i];
            const localP = (elapsedSec - tile.delay) / tileDurSec;
            if (localP <= 0) continue;

            const t = localP >= 1 ? 1 : localP;
            const ease = 1 - Math.pow(1 - t, 4); // Quartic ease-out
            const curX = tile.tx + tile.ox * (1 - ease);
            const curY = tile.ty + tile.oy * (1 - ease);

            dCtx.globalAlpha = ease;
            dCtx.drawImage(
              maskCanvas,
              tile.tx,
              tile.ty,
              tile.tw,
              tile.th,
              curX,
              curY,
              tile.tw,
              tile.th
            );
          }

          dCtx.globalAlpha = 1;
          rafId = requestAnimationFrame(renderReveal);
        };

        rafId = requestAnimationFrame(renderReveal);
      } catch {
        // Safely guard against unexpected canvas/image errors
      }
    };

    buildAndAnimate();

    return () => {
      cancelled = true;
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, [imageSrc, isBlackout, replayKey]);

  // ------------------------------------------------------------------
  // Step 5: Interactive Circular 2.5x Magnifying Loupe
  // ------------------------------------------------------------------
  const updateLoupeFromClient = useCallback((clientX, clientY) => {
    const canvas = displayCanvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    const cssX = clamp(clientX - rect.left, 0, rect.width);
    const cssY = clamp(clientY - rect.top, 0, rect.height);

    setLoupe({
      active: true,
      cssX,
      cssY,
      canvasW: rect.width,
      canvasH: rect.height,
    });
  }, []);

  const hideLoupe = useCallback(() => {
    setLoupe((prev) => (prev.active ? { ...prev, active: false } : prev));
  }, []);

  // Draw zoomed 2.5x slice directly into the loupe canvas
  const loupeCanvasRef = useRef(null);
  useEffect(() => {
    if (!loupe.active || !isReady || !bakedMaskRef.current || !loupeCanvasRef.current) {
      return;
    }

    const r = PORTRAIT_CONFIG.loupeRadiusCss;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const sizeCss = r * 2;
    const lc = loupeCanvasRef.current;

    if (lc.width !== Math.round(sizeCss * dpr) || lc.height !== Math.round(sizeCss * dpr)) {
      lc.width = Math.round(sizeCss * dpr);
      lc.height = Math.round(sizeCss * dpr);
    }

    const lCtx = lc.getContext('2d');
    if (!lCtx) return;

    const W = PORTRAIT_CONFIG.width;
    const H = PORTRAIT_CONFIG.height;
    const zoom = PORTRAIT_CONFIG.loupeZoom;

    const srcCenterX = (loupe.cssX / loupe.canvasW) * W;
    const srcCenterY = (loupe.cssY / loupe.canvasH) * H;
    const srcW = (sizeCss / loupe.canvasW) * (W / zoom);
    const srcH = (sizeCss / loupe.canvasH) * (H / zoom);

    lCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    lCtx.fillStyle = '#000000';
    lCtx.fillRect(0, 0, sizeCss, sizeCss);
    lCtx.drawImage(
      bakedMaskRef.current,
      srcCenterX - srcW * 0.5,
      srcCenterY - srcH * 0.5,
      srcW,
      srcH,
      0,
      0,
      sizeCss,
      sizeCss
    );
  }, [loupe, isReady]);

  const loupeR = PORTRAIT_CONFIG.loupeRadiusCss;

  return (
    <div className="relative flex flex-col items-center justify-center pt-12 sm:pt-14 px-4 select-none">
      {/* Whisper-soft breathing blush aura behind portrait */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute top-10 left-1/2 -translate-x-1/2 w-[300px] sm:w-[400px] h-[360px] sm:h-[480px] rounded-full blur-[95px] transition-opacity duration-[1800ms] ${
          isReady ? 'animate-breathe-aura opacity-60' : 'opacity-0'
        }`}
        style={{
          background:
            'radial-gradient(circle, rgba(242,181,200,0.22) 0%, rgba(252,231,243,0.08) 48%, rgba(0,0,0,0) 76%)',
        }}
      />

      {/* Supersampled Display Canvas Container */}
      <div
        className="relative z-10 overflow-visible touch-none"
        style={{
          width: 'min(90vw, 460px)',
          height: 'min(62vh, 575px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <div
          className="relative"
          onPointerEnter={(e) => {
            if (isReady && e.pointerType === 'mouse') {
              updateLoupeFromClient(e.clientX, e.clientY);
            }
          }}
          onPointerMove={(e) => {
            if (!isReady) return;
            if (e.pointerType === 'mouse' || e.buttons > 0 || loupe.active) {
              updateLoupeFromClient(e.clientX, e.clientY);
            }
          }}
          onPointerDown={(e) => {
            if (!isReady) return;
            updateLoupeFromClient(e.clientX, e.clientY);
          }}
          onPointerUp={hideLoupe}
          onPointerLeave={hideLoupe}
          onPointerCancel={hideLoupe}
        >
          <canvas
            ref={displayCanvasRef}
            role="img"
            aria-label="Typography portrait of Nisha formed entirely from readable meaningful words"
            style={{
              maxWidth: 'min(90vw, 460px)',
              maxHeight: 'min(62vh, 575px)',
              width: 'auto',
              height: 'auto',
              aspectRatio: '4 / 5',
              objectFit: 'contain',
              cursor: isReady ? 'crosshair' : 'default',
            }}
            className={`block transition-opacity duration-700 ${
              isBlackout ? 'opacity-0' : 'opacity-100'
            }`}
          />

          {/* Interactive Circular 2.5x Magnifying Loupe */}
          {isReady && loupe.active && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute z-30 rounded-full overflow-hidden border border-[#f2b5c8]/45 shadow-[0_12px_40px_rgba(0,0,0,0.85),0_0_24px_rgba(242,181,200,0.2)]"
              style={{
                width: `${loupeR * 2}px`,
                height: `${loupeR * 2}px`,
                left: `${loupe.cssX - loupeR}px`,
                top: `${loupe.cssY - loupeR}px`,
                backgroundColor: '#000000',
              }}
            >
              <canvas
                ref={loupeCanvasRef}
                style={{
                  width: `${loupeR * 2}px`,
                  height: `${loupeR * 2}px`,
                }}
                className="block"
              />
            </div>
          )}
        </div>
      </div>

      {/* Whisper-subtle reading hint below portrait after reveal */}
      <p
        className={`mt-2 text-[11px] uppercase tracking-[0.22em] transition-opacity duration-1000 ${
          isReady ? 'opacity-100' : 'opacity-0'
        }`}
        style={{ color: 'rgba(255,255,255,0.32)' }}
      >
        hover or hold portrait to read every word
      </p>
    </div>
  );
}

// ============================================================================
// Component 5: QuestionSection
// ============================================================================

function QuestionSection({ visible, showMainQuestion, onSelectAnswer }) {
  if (!visible) return null;

  return (
    <section
      aria-live="polite"
      className="w-full max-w-xl mx-auto px-6 pt-3 pb-6 text-center"
    >
      <p className="font-serif-poetic italic text-2xl sm:text-3xl text-[#f2b5c8] tracking-wide animate-fade-blur">
        Nisha, ek sawaal tha...
      </p>

      {showMainQuestion && (
        <div className="mt-2 animate-fade-blur">
          <h2 className="font-serif-poetic text-4xl sm:text-5xl font-medium text-white tracking-tight mb-6">
            U still mad at me? 🥺
          </h2>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5 sm:gap-4">
            <button
              type="button"
              onClick={() => onSelectAnswer('yes')}
              aria-label={RESPONSES.yes.ariaLabel}
              className="w-full sm:w-44 py-3.5 px-6 rounded-full border border-white/15 bg-white/[0.04] text-sm sm:text-base font-medium tracking-wider text-white hover:border-[#f2b5c8]/65 hover:bg-[#f2b5c8]/12 hover:shadow-[0_0_24px_rgba(242,181,200,0.22)] active:scale-[0.98] transition-all duration-300 cursor-pointer"
            >
              {RESPONSES.yes.label}
            </button>

            <button
              type="button"
              onClick={() => onSelectAnswer('no')}
              aria-label={RESPONSES.no.ariaLabel}
              className="w-full sm:w-44 py-3.5 px-6 rounded-full border border-white/15 bg-white/[0.04] text-sm sm:text-base font-medium tracking-wider text-white hover:border-[#f2b5c8]/65 hover:bg-[#f2b5c8]/12 hover:shadow-[0_0_24px_rgba(242,181,200,0.22)] active:scale-[0.98] transition-all duration-300 cursor-pointer"
            >
              {RESPONSES.no.label}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}

// ============================================================================
// Component 6: ResponseSection
// ============================================================================

function ResponseSection({ answer, onSwitchAnswer }) {
  if (!answer) return null;

  const otherKey = answer === 'yes' ? 'no' : 'yes';

  return (
    <section
      aria-live="polite"
      className="w-full max-w-xl mx-auto px-6 pt-3 pb-4 text-center animate-fade-blur"
    >
      <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full border border-[#f2b5c8]/30 bg-[#f2b5c8]/[0.08] text-[11px] uppercase tracking-[0.2em] text-[#f2b5c8] mb-3.5">
        <span>{RESPONSES[answer].label}</span>
      </div>

      <p className="font-serif-poetic text-2xl sm:text-3xl text-white leading-snug tracking-tight">
        &ldquo;{RESPONSES[answer].reply}&rdquo;
      </p>

      <button
        type="button"
        onClick={() => onSwitchAnswer(otherKey)}
        className="mt-4 text-xs text-zinc-400 hover:text-[#f2b5c8] transition-colors duration-300 underline underline-offset-4 decoration-white/20 hover:decoration-[#f2b5c8]/60 cursor-pointer"
      >
        Wait, let me see the other answer
      </button>
    </section>
  );
}

// ============================================================================
// Component 7: FinalMessage
// ============================================================================

function FinalMessage({ visible, onReplay }) {
  if (!visible) return null;

  return (
    <footer className="w-full max-w-lg mx-auto px-6 pt-4 pb-12 text-center animate-fade-blur">
      <div
        aria-hidden="true"
        className="mx-auto w-24 h-px mb-6"
        style={{
          background:
            'linear-gradient(90deg, rgba(242,181,200,0) 0%, rgba(242,181,200,0.6) 50%, rgba(242,181,200,0) 100%)',
        }}
      />

      <p className="font-serif-poetic italic text-2xl sm:text-3xl text-zinc-100 leading-relaxed drop-shadow-[0_0_22px_rgba(242,181,200,0.28)]">
        No pressure to stop being mad.
        <br />I just wanted to make you smile.
      </p>

      <button
        type="button"
        onClick={onReplay}
        aria-label="Replay the experience"
        className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-white/15 bg-white/[0.03] text-xs uppercase tracking-[0.2em] text-zinc-200 hover:text-white hover:border-[#f2b5c8]/50 hover:bg-[#f2b5c8]/12 transition-all duration-300 cursor-pointer"
      >
        <RotateCcw className="w-3.5 h-3.5 text-[#f2b5c8]" />
        <span>Replay</span>
      </button>
    </footer>
  );
}

// ============================================================================
// Main App Content & Exported ErrorBoundary-Wrapped App
// ============================================================================

function NishaExperience() {
  const [photoSrc, setPhotoSrc] = useState(null);
  const [stage, setStage] = useState('checking'); // 'checking' | 'upload' | 'blackout' | 'assembling' | 'question' | 'responded' | 'final'
  const [showMainQuestion, setShowMainQuestion] = useState(false);
  const [answer, setAnswer] = useState(null);
  const [replayKey, setReplayKey] = useState(0);

  const changePhotoInputRef = useRef(null);
  const timersRef = useRef([]);

  const clearAllTimers = useCallback(() => {
    timersRef.current.forEach((id) => clearTimeout(id));
    timersRef.current = [];
  }, []);

  const scheduleTimer = useCallback((fn, delay) => {
    const id = setTimeout(fn, delay);
    timersRef.current.push(id);
    return id;
  }, []);

  const startExperience = useCallback(
    (src) => {
      clearAllTimers();
      setPhotoSrc(src);
      setAnswer(null);
      setShowMainQuestion(false);
      setStage('blackout');
      setReplayKey((k) => k + 1);

      scheduleTimer(() => {
        setStage('assembling');
      }, 450);
    },
    [clearAllTimers, scheduleTimer]
  );

  // Auto-probe local photo paths in order; fall back cleanly to PhotoUploader
  useEffect(() => {
    let active = true;
    const candidates = PORTRAIT_CONFIG.imageCandidates;

    const tryCandidate = (index) => {
      if (!active) return;
      if (index >= candidates.length) {
        setStage('upload');
        return;
      }

      const probe = new Image();
      probe.onload = () => {
        if (active && probe.naturalWidth > 0) {
          startExperience(candidates[index]);
        } else if (active) {
          tryCandidate(index + 1);
        }
      };
      probe.onerror = () => {
        if (active) tryCandidate(index + 1);
      };
      probe.src = candidates[index];
    };

    tryCandidate(0);

    return () => {
      active = false;
      clearAllTimers();
    };
  }, [startExperience, clearAllTimers]);

  const handlePortraitAssembled = useCallback(() => {
    setStage((current) => {
      if (current !== 'assembling') return current;
      return 'question';
    });

    scheduleTimer(() => {
      setShowMainQuestion(true);
    }, 950);
  }, [scheduleTimer]);

  const handleSelectAnswer = useCallback(
    (choice) => {
      clearAllTimers();
      setAnswer(choice);
      setStage('responded');

      scheduleTimer(() => {
        setStage('final');
      }, 1400);
    },
    [clearAllTimers, scheduleTimer]
  );

  const handleSwitchAnswer = useCallback((choice) => {
    setAnswer(choice);
  }, []);

  const handleReplay = useCallback(() => {
    if (!photoSrc) return;
    window.scrollTo({ top: 0, behavior: 'smooth' });
    startExperience(photoSrc);
  }, [photoSrc, startExperience]);

  const handleSwapPhoto = (e) => {
    const file = e.target.files?.[0];
    if (!file || !file.type.startsWith('image/')) return;
    const url = URL.createObjectURL(file);
    startExperience(url);
    e.target.value = '';
  };

  return (
    <div
      style={{
        backgroundColor: '#000000',
        minHeight: '100vh',
        color: '#ffffff',
      }}
      className="min-h-screen w-full bg-black text-white relative selection:bg-[#f2b5c8]/30 selection:text-white"
    >
      <GlobalStyles />

      {/* Top-right floating Music Player */}
      <MusicPlayer />

      {/* Subtle top-left PHOTO button */}
      {photoSrc && stage !== 'upload' && (
        <>
          <input
            ref={changePhotoInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleSwapPhoto}
          />
          <button
            type="button"
            onClick={() => changePhotoInputRef.current?.click()}
            aria-label="Change photograph"
            title="Change photograph"
            className="fixed top-4 left-4 sm:top-5 sm:left-6 z-40 flex items-center gap-2 p-2 sm:px-3.5 sm:py-2 rounded-full border border-white/15 bg-black/75 backdrop-blur-md text-zinc-300 hover:text-white hover:border-[#f2b5c8]/50 transition-all duration-300 cursor-pointer"
          >
            <Upload className="w-4 h-4 text-[#f2b5c8]/90" />
            <span className="hidden sm:inline text-[11px] uppercase tracking-[0.16em] font-medium">
              Photo
            </span>
          </button>
        </>
      )}

      {/* Stage views */}
      {stage === 'checking' && (
        <div
          style={{ backgroundColor: '#000000', minHeight: '100vh' }}
          className="min-h-screen bg-black"
        />
      )}

      {stage === 'upload' && <PhotoUploader onPhotoSelect={startExperience} />}

      {stage !== 'checking' && stage !== 'upload' && (
        <main className="min-h-screen w-full flex flex-col items-center justify-start pb-8">
          <TypographyPortrait
            imageSrc={photoSrc}
            isBlackout={stage === 'blackout'}
            replayKey={replayKey}
            onAssembled={handlePortraitAssembled}
          />

          <QuestionSection
            visible={stage === 'question'}
            showMainQuestion={showMainQuestion}
            onSelectAnswer={handleSelectAnswer}
          />

          <ResponseSection
            answer={stage === 'responded' || stage === 'final' ? answer : null}
            onSwitchAnswer={handleSwitchAnswer}
          />

          <FinalMessage visible={stage === 'final'} onReplay={handleReplay} />
        </main>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <NishaExperience />
    </ErrorBoundary>
  );
}