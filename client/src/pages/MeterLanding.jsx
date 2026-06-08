import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import { Volume2, VolumeX, Moon, Sun, Zap, Sparkles, Sliders, Leaf, X, HelpCircle } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import './MeterLanding.css';

// Sound generator using Web Audio API - cached shared context to eliminate click delay/latency
let sharedAudioCtx = null;
const playClickSound = (soundEnabled) => {
  if (!soundEnabled) return;
  try {
    if (!sharedAudioCtx) {
      sharedAudioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (sharedAudioCtx.state === 'suspended') {
      sharedAudioCtx.resume();
    }
    const audioCtx = sharedAudioCtx;
    const osc = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();

    osc.type = 'sine';
    // Frequency sweeps smoothly like an electromagnetic wave
    osc.frequency.setValueAtTime(220, audioCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(580, audioCtx.currentTime + 0.18);

    // Gain envelope: smooth rise and decay to avoid pop/clicks
    gainNode.gain.setValueAtTime(0.001, audioCtx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.08, audioCtx.currentTime + 0.05);
    gainNode.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.22);

    osc.connect(gainNode);
    gainNode.connect(audioCtx.destination);

    osc.start();
    osc.stop(audioCtx.currentTime + 0.24);
  } catch (e) {
    console.warn(e);
  }
};

// Simulated barcode heights array
const barcode = [12, 6, 15, 8, 14, 5, 16, 9, 11, 4, 15, 7, 13, 6, 12, 9, 14, 5, 11, 8];

export const MeterLanding = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const canvasRef = useRef(null);
  const { isAuthenticated, login, register, user, logout } = useAuth();

  // UI state
  const [displayValue, setDisplayValue] = useState('103.126');
  const [activeMode, setActiveMode] = useState(0); // 0: kWh, 1: Load (kW), 2: Cost (₹), 3: Carbon (tCO2)
  const [backlight, setBacklight] = useState('green'); // green, cyan, amber
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [theme, setTheme] = useState('dark');
  const [loadInput, setLoadInput] = useState(65); // 0-100 load slider
  const [resetPulse, setResetPulse] = useState(false);
  const [transitioning, setTransitioning] = useState(false);
  const [activeInfoTab, setActiveInfoTab] = useState(null); // 'about', 'conserve', 'analyze', 'optimize'

  // Onboarding Tour State
  const [tourActive, setTourActive] = useState(false);
  const [tourStep, setTourStep] = useState(1);
  const [tourLoading, setTourLoading] = useState(false);

  const tourSteps = [
    {
      step: 1,
      title: "Welcome to ElecTrack!",
      description: "Discover how to track, manage, and optimize your household electricity consumption and subsidies. Let's take a quick guided tour of our dashboard systems!",
      selector: null,
      position: "center"
    },
    {
      step: 2,
      title: "Smart Meter Core LCD",
      description: "This simulates your physical smart meter. The LCD screen displays active cumulative usage (kWh), live demand (kW), estimated billing (INR), and carbon offset (tCO2).",
      selector: ".tour-target-lcd",
      position: "right"
    },
    {
      step: 3,
      title: "Capacitive Touch Controls",
      description: "Interact with the physical meter controls: click MODE to cycle active readings, LIGHT to change the LCD theme colors, and RESET to trigger system diagnostics.",
      selector: ".tour-target-controls",
      position: "right"
    },
    {
      step: 4,
      title: "Live Load Demand Simulator",
      description: "Adjust this load demand slider to simulate home load spikes. Watch how gauge LED ticks light up, telemetry parameters change, and grid animations accelerate.",
      selector: ".tour-target-slider",
      position: "top"
    },
    {
      step: 5,
      title: "Analytical Dashboard Portal",
      description: "Ready to explore the fully functional dashboard? Let's enter the control console! Click Next to log into our demo workspace and continue the tour.",
      selector: ".tour-target-portal",
      position: "top"
    }
  ];

  // Mouse parallax 3D rotation coordinates
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const meterRef = useRef(null);

  // Sound toggler
  const toggleSound = () => {
    setSoundEnabled(p => !p);
    playClickSound(!soundEnabled);
  };

  // Theme toggler
  const toggleTheme = () => {
    playClickSound(soundEnabled);
    setTheme(theme === 'dark' ? 'light' : 'dark');
  };

  // Info tab toggler
  const toggleInfoTab = (tab) => {
    playClickSound(soundEnabled);
    if (activeInfoTab === tab) {
      setActiveInfoTab(null);
    } else {
      setActiveInfoTab(tab);
    }
  };

  // Sync theme with document.body class
  useEffect(() => {
    document.body.classList.remove('light', 'dark');
    document.body.classList.add(theme);
    return () => {
      document.body.classList.remove('light', 'dark');
    };
  }, [theme]);

  // Mouse move handler for 3D parallax tilt
  useEffect(() => {
    const handleMouseMove = (e) => {
      if (transitioning) return;
      const { clientX, clientY } = e;
      const w = window.innerWidth;
      const h = window.innerHeight;
      // Normalized coordinates (-1 to 1)
      const x = (clientX - w / 2) / (w / 2);
      const y = (clientY - h / 2) / (h / 2);
      setMousePos({ x, y });
    };

    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, [transitioning]);

  // Onboarding Tour Trigger & Sync
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const isTourParam = params.get('tour') === 'active';
    const isFirstVisit = !localStorage.getItem('electrack_visited');

    if (isTourParam) {
      setTourActive(true);
      setTourStep(1);
      // Clean query parameter to prevent loop
      navigate('/', { replace: true });
    } else if (isFirstVisit) {
      const timer = setTimeout(() => {
        setTourActive(true);
        setTourStep(1);
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [location.search, navigate]);

  const handleSkipTour = async () => {
    setTourActive(false);
    localStorage.setItem('electrack_visited', 'true');
    if (user?.email === 'demo@electrack.com') {
      try {
        await logout();
      } catch (err) {
        console.error("Logout during tour skip failed:", err);
      }
      navigate('/login');
    }
  };

  const handleNextStep = async () => {
    if (tourStep < 5) {
      setTourStep(prev => prev + 1);
    } else {
      setTourLoading(true);
      if (!isAuthenticated) {
        try {
          await login('demo@electrack.com', 'demopass123');
        } catch (err) {
          try {
            await register('Demo User', 'demo@electrack.com', 'demopass123', 'Demo-101');
          } catch (regErr) {
            console.error("Auto login/register failed:", regErr);
          }
        }
      }
      setTourLoading(false);
      setTourActive(false);
      localStorage.setItem('electrack_visited', 'true');
      
      // Trigger deep dive transition animation!
      setTransitioning(true);
      document.body.classList.add('exit-zoom-active');
      setTimeout(() => {
        navigate('/dashboard?tour=active&step=6');
      }, 750);
    }
  };

  const handleBackStep = () => {
    if (tourStep > 1) {
      setTourStep(prev => prev - 1);
    }
  };

  const tourHighlightRef = useRef(null);
  const tourTooltipRef = useRef(null);

  useEffect(() => {
    if (!tourActive) return;

    const updatePosition = () => {
      const stepConfig = tourSteps.find(s => s.step === tourStep);
      if (!stepConfig) return;

      const highlight = tourHighlightRef.current;
      const tooltip = tourTooltipRef.current;
      if (!highlight || !tooltip) return;

      if (!stepConfig.selector) {
        highlight.style.display = 'none';
        tooltip.style.position = 'fixed';
        tooltip.style.top = '50%';
        tooltip.style.left = '50%';
        tooltip.style.transform = 'translate(-50%, -50%)';
        return;
      }

      const el = document.querySelector(stepConfig.selector);
      if (!el) {
        highlight.style.display = 'none';
        tooltip.style.position = 'fixed';
        tooltip.style.top = '50%';
        tooltip.style.left = '50%';
        tooltip.style.transform = 'translate(-50%, -50%)';
        return;
      }

      const rect = el.getBoundingClientRect();
      const scrollY = window.scrollY;
      const scrollX = window.scrollX;

      highlight.style.display = 'block';
      highlight.style.top = `${rect.top + scrollY - 6}px`;
      highlight.style.left = `${rect.left + scrollX - 6}px`;
      highlight.style.width = `${rect.width + 12}px`;
      highlight.style.height = `${rect.height + 12}px`;

      tooltip.style.position = 'absolute';
      tooltip.style.transform = 'none';

      const gap = 16;
      let top = 0;
      let left = 0;

      if (stepConfig.position === 'right') {
        left = rect.right + scrollX + gap;
        top = rect.top + scrollY + (rect.height - tooltip.offsetHeight) / 2;
        if (left + tooltip.offsetWidth > window.innerWidth) {
          left = rect.left + scrollX - tooltip.offsetWidth - gap;
        }
      } else if (stepConfig.position === 'left') {
        left = rect.left + scrollX - tooltip.offsetWidth - gap;
        top = rect.top + scrollY + (rect.height - tooltip.offsetHeight) / 2;
      } else if (stepConfig.position === 'top') {
        left = rect.left + scrollX + (rect.width - tooltip.offsetWidth) / 2;
        top = rect.top + scrollY - tooltip.offsetHeight - gap;
      } else {
        left = rect.left + scrollX + (rect.width - tooltip.offsetWidth) / 2;
        top = rect.bottom + scrollY + gap;
      }

      left = Math.max(12, Math.min(window.innerWidth - tooltip.offsetWidth - 12, left));
      top = Math.max(12, Math.min(document.documentElement.scrollHeight - tooltip.offsetHeight - 12, top));

      tooltip.style.top = `${top}px`;
      tooltip.style.left = `${left}px`;
    };

    updatePosition();
    const timer = setTimeout(updatePosition, 100);

    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition);

    return () => {
      clearTimeout(timer);
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition);
    };
  }, [tourActive, tourStep]);

  // Dynamic LCD readout values based on loadInput and activeMode
  const calculatedReadout = useMemo(() => {
    if (activeMode === 0) {
      // Cumulative kWh simulation
      return '103.126';
    }
    if (activeMode === 1) {
      // Real-time active load demand
      const demand = (loadInput * 0.12).toFixed(3);
      return `${demand.padStart(7, '0')}`;
    }
    if (activeMode === 2) {
      // Real-time billing forecast
      const cost = (loadInput * 1.45).toFixed(2);
      return `₹ ${cost.padStart(6, '0')}`;
    }
    if (activeMode === 3) {
      // Carbon savings offset
      const co2 = (loadInput * 0.0054).toFixed(4);
      return `${co2.padStart(7, '0')}`;
    }
    return '000.000';
  }, [activeMode, loadInput]);

  useEffect(() => {
    setDisplayValue(calculatedReadout);
  }, [calculatedReadout]);

  // Mode cycle bezel button
  const cycleMode = () => {
    playClickSound(soundEnabled);
    setResetPulse(true);
    setTimeout(() => setResetPulse(false), 200);
    setActiveMode(prev => (prev + 1) % 4);
  };

  // Backlight theme bezel button
  const cycleBacklight = () => {
    playClickSound(soundEnabled);
    const colors = ['green', 'cyan', 'pink', 'purple', 'amber', 'red'];
    const nextIdx = (colors.indexOf(backlight) + 1) % colors.length;
    setBacklight(colors[nextIdx]);
  };

  // Hardware reset sequence
  const resetHardware = () => {
    playClickSound(soundEnabled);
    setResetPulse(true);
    setDisplayValue('SYS-INIT');

    let frame = 0;
    const interval = setInterval(() => {
      frame++;
      if (frame >= 30) {
        setResetPulse(false);
        setDisplayValue(calculatedReadout);
        clearInterval(interval);
        return;
      }
      if (frame % 4 === 0) setDisplayValue('888.888');
      else if (frame % 4 === 2) setDisplayValue('       ');
    }, 60);
  };

  const leftFlagRef = useRef(null);
  const rightFlagRef = useRef(null);

  // Refs to avoid canvas recreation on state updates
  const loadInputRef = useRef(loadInput);
  const backlightRef = useRef(backlight);
  const themeRef = useRef(theme);
  const mousePosRef = useRef(mousePos);

  useEffect(() => { loadInputRef.current = loadInput; }, [loadInput]);
  useEffect(() => { backlightRef.current = backlight; }, [backlight]);
  useEffect(() => { themeRef.current = theme; }, [theme]);
  useEffect(() => { mousePosRef.current = mousePos; }, [mousePos]);

  // Canvas 3D wireframe grid & warp particle renderer
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let animationFrameId;

    const resizeCanvas = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    // 3D wireframe grid parameters
    const gridWidth = 32;
    const gridDepth = 18;
    const spacing = 46;
    const focalLength = 680;
    let time = 0;

    let currentYaw = 0;
    let currentPitch = 0.42;

    // Warp speed speed particles
    const particles = [];
    const maxParticles = 40;

    const rgbMap = {
      green: '0, 255, 136',
      cyan: '0, 229, 255',
      pink: '255, 0, 127',
      purple: '153, 51, 255',
      amber: '255, 170, 0',
      red: '255, 51, 51'
    };

    class Particle {
      constructor() {
        this.reset();
      }
      reset() {
        this.angle = Math.random() * Math.PI * 2;
        this.dist = Math.random() * 100 + 10;
        this.speed = (1.2 + Math.random() * 2.8) * (0.8 + loadInputRef.current * 0.012);
        this.len = 8 + Math.random() * 14;
        this.alpha = Math.random() * 0.45 + 0.08;
      }
      update(w, h) {
        this.dist += this.speed;
        if (this.dist > Math.max(w, h) * 0.7) {
          this.reset();
        }
      }
      draw(ctx, w, h, rgb) {
        const cx = w / 2;
        const cy = h / 2;
        const x1 = cx + Math.cos(this.angle) * this.dist;
        const y1 = cy + Math.sin(this.angle) * this.dist;
        const x2 = cx + Math.cos(this.angle) * (this.dist + this.len);
        const y2 = cy + Math.sin(this.angle) * (this.dist + this.len);

        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.strokeStyle = `rgba(${rgb}, ${this.alpha * (1 - this.dist / (Math.max(w, h) * 0.7))})`;
        ctx.lineWidth = 0.5;
        ctx.stroke();
      }
    }

    for (let i = 0; i < maxParticles; i++) {
      particles.push(new Particle());
    }

    const drawLoop = () => {
      const w = canvas.width;
      const h = canvas.height;
      const theme = themeRef.current;
      const backlight = backlightRef.current;
      const loadInput = loadInputRef.current;
      const mousePos = mousePosRef.current;
      const rgb = rgbMap[backlight] || '0, 255, 136';

      // Clear overlay with trailing glow effect
      ctx.fillStyle = theme === 'dark' ? 'rgba(5, 7, 10, 0.25)' : 'rgba(248, 250, 252, 0.25)';
      ctx.fillRect(0, 0, w, h);

      // 1. Draw speed lines
      particles.forEach(p => {
        p.update(w, h);
        p.draw(ctx, w, h, rgb);
      });

      // 2. Compute 3D wireframe mesh grid points
      const projected = [];
      const targetYaw = mousePos.x * 0.16;
      const targetPitch = 0.40 + mousePos.y * 0.12;

      currentYaw += (targetYaw - currentYaw) * 0.08;
      currentPitch += (targetPitch - currentPitch) * 0.08;

      const cosY = Math.cos(currentYaw);
      const sinY = Math.sin(currentYaw);
      const cosP = Math.cos(currentPitch);
      const sinP = Math.sin(currentPitch);

      const centerY = h / 2 + 130;
      const amp = 10 + loadInput * 0.24;
      const speedScale = 0.6 + loadInput * 0.006;
      time += 0.015;

      for (let gz = 0; gz < gridDepth; gz++) {
        projected[gz] = [];
        for (let gx = 0; gx < gridWidth; gx++) {
          const xVal = (gx - (gridWidth - 1) / 2) * spacing;
          const zVal = (gz - (gridDepth - 1) / 2) * spacing;
          const dist = Math.sqrt(xVal * xVal + zVal * zVal);

          // Grid elevation wave formula
          let yVal = Math.sin(dist * 0.005 - time * speedScale) * Math.cos(xVal * 0.003 - time * 0.4) * amp;
          yVal += Math.sin(xVal * 0.008 + time * 1.1) * Math.cos(zVal * 0.008 + time * 0.7) * (amp * 0.35);

          // Flatten mesh edges
          const edgeFactorX = Math.sin((gx / (gridWidth - 1)) * Math.PI);
          const edgeFactorZ = Math.sin((gz / (gridDepth - 1)) * Math.PI);
          yVal *= edgeFactorX * edgeFactorZ;

          // 3D rotations
          const rx1 = xVal * cosY - zVal * sinY;
          const rz1 = xVal * sinY + zVal * cosY;
          const ry2 = yVal * cosP - rz1 * sinP;
          const rz2 = yVal * sinP + rz1 * cosP;
          const rz3 = rz2 + 550;

          // Perspective Projection
          const scale = focalLength / rz3;
          const sx = w / 2 + rx1 * scale;
          const sy = centerY + ry2 * scale;

          projected[gz][gx] = { x: sx, y: sy, z: rz3 };
        }
      }

      // 3. Draw horizontal grid lines
      for (let gz = 0; gz < gridDepth; gz++) {
        ctx.beginPath();
        for (let gx = 0; gx < gridWidth; gx++) {
          const pt = projected[gz][gx];
          if (gx === 0) ctx.moveTo(pt.x, pt.y);
          else ctx.lineTo(pt.x, pt.y);
        }
        const avgZ = projected[gz][Math.floor(gridWidth / 2)].z;
        const alpha = Math.max(0.01, Math.min(0.55, (950 - avgZ) / 750));
        ctx.strokeStyle = `rgba(${rgb}, ${alpha * (theme === 'dark' ? 1.0 : 0.65)})`;
        ctx.lineWidth = avgZ < 450 ? 0.8 : 0.45;
        ctx.stroke();
      }

      // 4. Draw vertical grid lines
      for (let gx = 0; gx < gridWidth; gx++) {
        for (let gz = 0; gz < gridDepth - 1; gz++) {
          const pt1 = projected[gz][gx];
          const pt2 = projected[gz + 1][gx];
          const avgZ = (pt1.z + pt2.z) / 2;
          const alpha = Math.max(0.01, Math.min(0.55, (950 - avgZ) / 750));
          ctx.beginPath();
          ctx.moveTo(pt1.x, pt1.y);
          ctx.lineTo(pt2.x, pt2.y);
          ctx.strokeStyle = `rgba(${rgb}, ${alpha * (theme === 'dark' ? 1.0 : 0.65)})`;
          ctx.lineWidth = avgZ < 450 ? 0.8 : 0.45;
          ctx.stroke();
        }
      }

      // 5. Draw HUD dashed anchors and position DOM telemetry flags
      const leftAnchorGz = 9;
      const leftAnchorGx = 5;
      const rightAnchorGz = 11;
      const rightAnchorGx = 26;

      if (projected[leftAnchorGz] && projected[leftAnchorGz][leftAnchorGx]) {
        const pt = projected[leftAnchorGz][leftAnchorGx];
        const lineLen = 100;

        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.moveTo(pt.x, pt.y);
        ctx.lineTo(pt.x, pt.y - lineLen);
        ctx.strokeStyle = `rgba(${rgb}, 0.55)`;
        ctx.lineWidth = 0.8;
        ctx.stroke();
        ctx.setLineDash([]);

        // Node dot
        ctx.beginPath();
        ctx.arc(pt.x, pt.y - lineLen, 2.5, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${rgb}, 1.0)`;
        ctx.shadowColor = `rgba(${rgb}, 0.8)`;
        ctx.shadowBlur = 8;
        ctx.fill();
        ctx.shadowBlur = 0;

        // Position Left DOM card
        if (leftFlagRef.current) {
          leftFlagRef.current.style.transform = `translate(${pt.x}px, ${pt.y - lineLen}px)`;
          leftFlagRef.current.style.opacity = 1;
        }
      }

      if (projected[rightAnchorGz] && projected[rightAnchorGz][rightAnchorGx]) {
        const pt = projected[rightAnchorGz][rightAnchorGx];
        const lineLen = 120;

        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.moveTo(pt.x, pt.y);
        ctx.lineTo(pt.x, pt.y - lineLen);
        ctx.strokeStyle = `rgba(${rgb}, 0.55)`;
        ctx.lineWidth = 0.8;
        ctx.stroke();
        ctx.setLineDash([]);

        // Node dot
        ctx.beginPath();
        ctx.arc(pt.x, pt.y - lineLen, 2.5, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${rgb}, 1.0)`;
        ctx.shadowColor = `rgba(${rgb}, 0.8)`;
        ctx.shadowBlur = 8;
        ctx.fill();
        ctx.shadowBlur = 0;

        // Position Right DOM card
        if (rightFlagRef.current) {
          rightFlagRef.current.style.transform = `translate(${pt.x}px, ${pt.y - lineLen}px)`;
          rightFlagRef.current.style.opacity = 1;
        }
      }

      animationFrameId = requestAnimationFrame(drawLoop);
    };

    drawLoop();

    return () => {
      window.removeEventListener('resize', resizeCanvas);
      cancelAnimationFrame(animationFrameId);
    };
  }, []);

  // Deep dive zoom enter trigger
  const handleDeepDive = () => {
    playClickSound(soundEnabled);
    setTransitioning(true);
    // Apply speed line flashes to body
    document.body.classList.add('exit-zoom-active');
    setTimeout(() => {
      navigate('/dashboard');
    }, 750);
  };

  // Compute skeuomorphic 3D tilt styles
  const meterTransformStyle = useMemo(() => {
    if (transitioning) {
      return {
        transform: 'scale(14) translateZ(800px)',
        opacity: 0,
        filter: 'blur(30px)',
        transition: 'transform 0.75s cubic-bezier(0.85, 0, 0.15, 1), opacity 0.75s ease-in, filter 0.7s ease-in'
      };
    }
    // Subtle tilt: up to 12 degrees rotation based on cursor pos
    const rotateY = mousePos.x * 12;
    const rotateX = -mousePos.y * 12;
    return {
      transform: `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale(1)`,
      transition: 'transform 0.15s ease-out',
      '--rx': `${-mousePos.x * 25}px`,
      '--ry': `${-mousePos.y * 25}px`
    };
  }, [mousePos, transitioning]);

  return (
    <div className={`meter-landing theme-${theme} backlight-${backlight} ${transitioning ? 'portal-warp-active' : ''}`}>
      {/* Background Spark Canvas */}
      <canvas ref={canvasRef} className="electric-canvas-bg" />

      {/* Minimalism Header Nav */}
      <nav className="landing-navbar">
        {/* Placeholder to maintain centered alignment of nav links */}
        <div style={{ width: '160px' }} className="hidden md:block" />

        {/* Floating Coffee style minimalist links */}
        <div className="landing-nav-links">
          <span className={`nav-link-item ${activeInfoTab === 'about' ? 'active' : ''}`} onClick={() => toggleInfoTab('about')}>About</span>
          <span className={`nav-link-item ${activeInfoTab === 'conserve' ? 'active' : ''}`} onClick={() => toggleInfoTab('conserve')}>Conserve</span>
          <span className={`nav-link-item ${activeInfoTab === 'analyze' ? 'active' : ''}`} onClick={() => toggleInfoTab('analyze')}>Analyze</span>
          <span className={`nav-link-item ${activeInfoTab === 'optimize' ? 'active' : ''}`} onClick={() => toggleInfoTab('optimize')}>Optimize</span>
        </div>

        <div className="nav-controls">
          {isAuthenticated ? (
            <Link to="/dashboard" className="nav-portal-badge glow-green">
              Dashboard
            </Link>
          ) : (
            <Link to="/login" className="nav-portal-badge">
              Sign In
            </Link>
          )}

          <button
            onClick={() => {
              setTourStep(1);
              setTourActive(true);
              playClickSound(soundEnabled);
            }}
            className="nav-btn"
            title="Start Onboarding Tour"
          >
            <HelpCircle size={16} />
          </button>

          <button onClick={toggleSound} className="nav-btn" title="Toggle audio feedback">
            {soundEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
          </button>

          <button onClick={toggleTheme} className="nav-btn" title="Toggle theme">
            {theme === 'dark' ? <Sun size={16} className="text-amber-400" /> : <Moon size={16} className="text-slate-600" />}
          </button>
        </div>
      </nav>

      {/* Main Core Viewport */}
      <div className="meter-center-viewport">
        <div
          ref={meterRef}
          className="skeuo-meter-core"
          style={meterTransformStyle}
        >
          {/* Glass dome reflection overlay */}
          <div className="glass-reflection-cap" />

          {/* Glowing concentric outer bezel ring */}
          <div className="bezel-ring-outer animate-spin-slow" />
          <div className="bezel-ring-inner animate-spin-reverse" />

          {/* Circular dial gauge ticks */}
          <div className="gauge-tick-ring">
            {Array.from({ length: 24 }).map((_, i) => {
              const activeCount = Math.round((loadInput / 100) * 24);
              const isActive = i < activeCount;
              const angle = i * 15;

              let glowClass = '';
              if (isActive) {
                if (i >= 18) glowClass = 'tick-glow-red';
                else if (i >= 13) glowClass = 'tick-glow-orange';
                else glowClass = `tick-glow-${backlight}`;
              }

              return (
                <div
                  key={i}
                  className={`gauge-led-tick ${glowClass}`}
                  style={{ transform: `rotate(${angle}deg) translateY(-135px)` }}
                />
              );
            })}
          </div>

          {/* Internal Casing Plate */}
          <div className="internal-meter-plate">
            {/* Holographic Radar vector grids */}
            <div className="radar-grid-ring" />
            <div className="radar-axis-x" />
            <div className="radar-axis-y" />

            {/* Title labels */}
            <div className="plate-brand">ac STATIC kWh METER</div>
            <div className="plate-desc">ELECTRACK SMART DOME</div>

            {/* LCD Screen Backlight & Holographic Fusion Core */}
            <div
              className={`lcd-screen color-${backlight} ${resetPulse ? 'flash-pulse' : ''} tour-target-lcd`}
              style={{ '--core-speed': `${Math.max(0.25, (110 - loadInput) / 80)}s` }}
            >
              <div className="lcd-grid-lines" />

              {/* Rotating Plasma Orbs in the background */}
              <div className="lcd-plasma-core">
                <div className="plasma-orb core-inner" />
                <div className="plasma-orb core-outer animate-spin-slow" style={{ animationDuration: 'var(--core-speed)' }} />
              </div>

              {/* Real-time Oscillating Waveform Grid */}
              <div className="lcd-waveform-overlay">
                <svg className="lcd-wave-svg" viewBox="0 0 160 20" fill="none">
                  <path
                    d="M 0 10 Q 20 2 40 10 T 80 10 T 120 10 T 160 10"
                    stroke="currentColor"
                    strokeWidth="1.2"
                    strokeLinecap="round"
                    opacity="0.35"
                  />
                  <path
                    d="M 0 10 Q 20 18 40 10 T 80 10 T 120 10 T 160 10"
                    stroke="currentColor"
                    strokeWidth="0.8"
                    strokeLinecap="round"
                    opacity="0.2"
                  />
                </svg>
              </div>

              <div className="lcd-digit-output font-lcd">{displayValue}</div>

              <div className="lcd-unit font-lcd">
                {activeMode === 0 && ' kWh'}
                {activeMode === 1 && ' kW'}
                {activeMode === 2 && ' INR'}
                {activeMode === 3 && ' tCO2'}
              </div>

              {/* Interactive Led Mode Indicator */}
              <div className="lcd-badge-row">
                <span className="lcd-indicator-led-active" />
                <span className="lcd-indicator-label">
                  {activeMode === 0 && 'TOTAL-CUMUL'}
                  {activeMode === 1 && 'ACTIVE-LOAD'}
                  {activeMode === 2 && 'BILL-ESTIM'}
                  {activeMode === 3 && 'CO2-OFFSET'}
                </span>
              </div>
            </div>

            {/* Hardware specifications */}
            <div className="plate-specs-grid">
              <span>1Ph 2W</span>
              <span>240V</span>
              <span>5-30A</span>
              <span>Cl. 1.0</span>
            </div>

            {/* Keypad bezel capacitive touchpads */}
            <div className="plate-switches-box tour-target-controls">
              <button
                onClick={cycleMode}
                className="bezel-btn btn-mode circular-cap"
                title="Cycle telemetry metrics"
              >
                <span className={`touch-led mode-led-${activeMode}`} />
                <span>MODE</span>
              </button>
              <button
                onClick={cycleBacklight}
                className="bezel-btn btn-light circular-cap"
                title="Adjust LCD backlight colors"
              >
                <span className="touch-led" />
                <span>LIGHT</span>
              </button>
              <button
                onClick={resetHardware}
                className="bezel-btn btn-reset circular-cap"
                title="Perform hardware system diagnostic reset"
              >
                <span className="touch-led-red" />
                <span>RESET</span>
              </button>
            </div>

            {/* Optical Sensor Probe Port */}
            <div className="optical-sensor-probe">
              <div className="sensor-lens" />
            </div>

            {/* Serial code info */}
            <div className="plate-barcode-serial">
              <span className="serial-no font-lcd">S/N E-202610442</span>
              <div className="barcode-bars">
                {barcode.map((h, i) => (
                  <div key={i} className="barcode-bar-tick" style={{ height: `${h * 0.7}px` }} />
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Interactive Loader Sandbox Slider */}
        <div className="sandbox-panel tour-target-slider animate-slide-up">
          <div className="hud-corner tl" />
          <div className="hud-corner tr" />
          <div className="hud-corner bl" />
          <div className="hud-corner br" />

          <div className="sandbox-slider-row">
            <span className="flex items-center gap-1.5 text-xs text-meter-text-dim font-bold uppercase tracking-wider">
              <Sliders size={12} className="slider-icon-accent" />
              Adjust Grid Load Demand
            </span>
            <strong className="text-sm font-lcd text-white tracking-wide">
              {loadInput}% load
            </strong>
          </div>

          <input
            type="range"
            min="10"
            max="100"
            value={loadInput}
            onChange={(e) => {
              setLoadInput(Number(e.target.value));
              if (Math.random() > 0.6) playClickSound(soundEnabled);
            }}
            className="sandbox-input-slider"
          />

          <div className="sandbox-description-text">
            Simulate high demand spikes to observe dynamic gauge tick increments and grid discharge flow speeds.
          </div>

          {/* Call to action "Deep Dive" button */}
          <button
            onClick={handleDeepDive}
            className="landing-portal-enter-btn tour-target-portal"
          >
            {isAuthenticated ? 'Go to Dashboard' : 'Enter Control Console'}
          </button>
        </div>
      </div>

      {/* Project Spec Info Drawer */}
      <div className={`info-spec-drawer ${activeInfoTab ? 'drawer-open' : ''} glass-panel`}>
        {activeInfoTab && (
          <div className="drawer-content animate-fade-in">
            <div className="drawer-header">
              <span className="drawer-tab-indicator">
                {activeInfoTab === 'about' && <Sparkles size={14} className="drawer-icon-accent" />}
                {activeInfoTab === 'conserve' && <Leaf size={14} className="drawer-icon-accent" />}
                {activeInfoTab === 'analyze' && <Sliders size={14} className="drawer-icon-accent" />}
                {activeInfoTab === 'optimize' && <Zap size={14} className="drawer-icon-accent" />}
                {activeInfoTab.toUpperCase()}
              </span>
              <button className="drawer-close-btn" onClick={() => toggleInfoTab(null)} title="Close Panel">
                <X size={14} />
              </button>
            </div>

            <div className="drawer-body">
              {activeInfoTab === 'about' && (
                <>
                  <h2 className="drawer-stagger-item">ElecTrack Platform</h2>
                  <p className="drawer-lead-text drawer-stagger-item">
                    An intelligent energy management and subsidy tracking platform designed to optimize electricity consumption and monitor household budgets.
                  </p>

                  {/* Hologram status indicator */}
                  <div className="drawer-stagger-item hologram-status-badge">
                    <span className="pulse-dot green" />
                    <span className="badge-text font-lcd">SYSTEM TELEMETRY ONLINE</span>
                  </div>

                  <div className="diagnostic-flow-timeline">
                    <div className="flow-node drawer-stagger-item">
                      <div className="node-indicator">
                        <span className="node-dot" />
                        <span className="node-line" />
                      </div>
                      <div className="node-content">
                        <h4>Subsidy Threshold Monitoring</h4>
                        <p>Real-time alerts when approaching tier-limit caps to preserve subsidized utility rates.</p>
                      </div>
                    </div>

                    <div className="flow-node drawer-stagger-item">
                      <div className="node-indicator">
                        <span className="node-dot" />
                      </div>
                      <div className="node-content">
                        <h4>Predictive Billing Engine</h4>
                        <p>Forecasting algorithms that estimate final monthly charges based on active load demand histories.</p>
                      </div>
                    </div>
                  </div>
                </>
              )}

              {activeInfoTab === 'conserve' && (
                <>
                  <h2 className="drawer-stagger-item">Energy Conservation</h2>
                  <p className="drawer-lead-text drawer-stagger-item">
                    Staying within subsidized quotas is the most effective way to lower energy cost and environmental impact.
                  </p>

                  {/* Pulsing conserve progress bar */}
                  <div className="drawer-stagger-item conserve-progress-box">
                    <div className="flex justify-between text-[10px] font-bold text-meter-text-dim mb-1.5 font-mono">
                      <span>SUBSIDY ALLOWANCE CAP</span>
                      <span className="text-[#00ff88]">82.4% REMAINING</span>
                    </div>
                    <div className="conserve-progress-bar-bg">
                      <div className="conserve-progress-bar-fill" />
                    </div>
                  </div>

                  <ul className="drawer-bullet-points">
                    <li className="drawer-stagger-item">💡 <strong>Threshold Alerts:</strong> Automatically tracks your remaining allowance and flags peak hours.</li>
                    <li className="drawer-stagger-item">🌍 <strong>Carbon Indexing:</strong> Translates energy reductions directly into metric tonnes of CO₂ offsets.</li>
                    <li className="drawer-stagger-item">🔄 <strong>Dynamic Budgeting:</strong> Suggests load offsets to stay under tiered pricing thresholds.</li>
                  </ul>
                </>
              )}

              {activeInfoTab === 'analyze' && (
                <>
                  <h2 className="drawer-stagger-item">Telemetry & Analytics</h2>
                  <p className="drawer-lead-text drawer-stagger-item">
                    Gain deep, granular insight into energy trends, period cycles, and active daily loads.
                  </p>

                  {/* Live telemetry animated bar waves */}
                  <div className="drawer-stagger-item mini-telemetry-box">
                    <span className="text-[10px] font-bold text-meter-text-dim font-mono block mb-2">LIVE REAL-TIME TELEMETRY SPECTRUM</span>
                    <div className="mini-telemetry-chart">
                      <div className="telemetry-bar" style={{ '--h': '16px', '--delay': '0.1s' }} />
                      <div className="telemetry-bar" style={{ '--h': '26px', '--delay': '0.3s' }} />
                      <div className="telemetry-bar" style={{ '--h': '10px', '--delay': '0.5s' }} />
                      <div className="telemetry-bar" style={{ '--h': '32px', '--delay': '0.2s' }} />
                      <div className="telemetry-bar" style={{ '--h': '18px', '--delay': '0.4s' }} />
                      <div className="telemetry-bar" style={{ '--h': '24px', '--delay': '0.6s' }} />
                      <div className="telemetry-bar" style={{ '--h': '8px', '--delay': '0.3s' }} />
                      <div className="telemetry-bar" style={{ '--h': '14px', '--delay': '0.5s' }} />
                    </div>
                  </div>

                  <ul className="drawer-bullet-points">
                    <li className="drawer-stagger-item">📊 <strong>Interactive Dashboards:</strong> Visualize consumption histories and compare seasonal data.</li>
                    <li className="drawer-stagger-item">⏱️ <strong>Active Load Demand:</strong> Monitor current kW output and identify high-draw appliances.</li>
                    <li className="drawer-stagger-item">📂 <strong>Audit Logs:</strong> Archive monthly statements and utility invoices in a central secure hub.</li>
                  </ul>
                </>
              )}

              {activeInfoTab === 'optimize' && (
                <>
                  <h2 className="drawer-stagger-item">Smart Optimization</h2>
                  <p className="drawer-lead-text drawer-stagger-item">
                    Avoid expensive peak rates by planning high-consumption chores around optimized scheduling windows.
                  </p>

                  {/* Optimization bezier flow waves */}
                  <div className="drawer-stagger-item mini-flow-box">
                    <span className="text-[10px] font-bold text-meter-text-dim font-mono block mb-2">LOAD-BALANCING HARMONIC WAVE</span>
                    <div className="mini-flow-svg-wrapper">
                      <svg className="mini-flow-svg harmonic-wave-svg" viewBox="0 0 120 20" fill="none">
                        <path d="M 0 10 Q 15 2 30 10 T 60 10 T 90 10 T 120 10" stroke="url(#wave-grad)" strokeWidth="1.5" strokeLinecap="round" />
                        <defs>
                          <linearGradient id="wave-grad" x1="0" y1="0" x2="1" y2="0">
                            <stop offset="0%" stopColor="currentColor" stopOpacity="0.2" />
                            <stop offset="50%" stopColor="currentColor" stopOpacity="1" />
                            <stop offset="100%" stopColor="currentColor" stopOpacity="0.2" />
                          </linearGradient>
                        </defs>
                      </svg>
                    </div>
                  </div>

                  <ul className="drawer-bullet-points">
                    <li className="drawer-stagger-item">⚡ <strong>Peak Rate Shifting:</strong> Recommends optimal operating hours for water heaters, EV chargers, and HVAC systems.</li>
                    <li className="drawer-stagger-item">📈 <strong>Cost Projection:</strong> Calculates real-time grid pricing projections.</li>
                    <li className="drawer-stagger-item">🔔 <strong>Subsidy Preservation:</strong> Prevents accidental transition to non-subsidized billing tiers.</li>
                  </ul>
                </>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Floating HUD Telemetry Flags */}
      <div ref={leftFlagRef} className="hud-data-flag left-flag" style={{ opacity: 0 }}>
        <div className="hud-flag-dot" />
        <div className="hud-flag-card">
          <div className="hud-flag-header">● SYSTEM LOAD</div>
          <div className="hud-flag-body">
            <div>COOLERS: ACTIVE</div>
            <div>VOLTAGE: 240.2 V</div>
            <div>GBIS 30A | EEDA 50A</div>
            <div>STABILITY: 99.8%</div>
            <div>SYS STATUS: STABLE</div>
          </div>
        </div>
      </div>

      <div ref={rightFlagRef} className="hud-data-flag right-flag" style={{ opacity: 0 }}>
        <div className="hud-flag-dot" />
        <div className="hud-flag-card">
          <div className="hud-flag-header">● GRID COST LOG</div>
          <div className="hud-flag-body">
            <div>RATE: ₹ 7.15 / kWh</div>
            <div>EST. COST: ₹ {(loadInput * 2.45).toFixed(2)}</div>
            <div>CO₂ EMIS: {(loadInput * 0.0054).toFixed(4)} t</div>
            <div>ALLOWANCE: 82.4%</div>
            <div>FREQUENCY: {(49.8 + loadInput * 0.004).toFixed(2)} Hz</div>
          </div>
        </div>
      </div>

      {/* Onboarding Tour Spotlight & Dialog */}
      {tourActive && (
        <>
          <div className="tour-overlay-mask" onClick={handleSkipTour} />
          <div ref={tourHighlightRef} className="tour-highlight-box" />
          <div ref={tourTooltipRef} className="tour-tooltip-card">
            <div className="tour-tooltip-header">
              <span className="tour-tooltip-title">
                {tourSteps.find(s => s.step === tourStep)?.title}
              </span>
              <span className="tour-tooltip-step">
                Step {tourStep} of 14
              </span>
            </div>
            <div className="tour-tooltip-description">
              {tourSteps.find(s => s.step === tourStep)?.description}
            </div>
            <div className="tour-tooltip-buttons">
              <button onClick={handleSkipTour} className="tour-btn-skip">
                Skip Tour
              </button>
              <div className="tour-btn-nav">
                <button
                  onClick={handleBackStep}
                  disabled={tourStep === 1 || tourLoading}
                  className="tour-btn"
                >
                  Back
                </button>
                <button
                  onClick={handleNextStep}
                  disabled={tourLoading}
                  className="tour-btn tour-btn-primary"
                >
                  {tourLoading ? (
                    <>
                      <span className="tour-loader-spinner" />
                      Loading...
                    </>
                  ) : tourStep === 5 ? (
                    'Enter Dashboard'
                  ) : (
                    'Next'
                  )}
                </button>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default MeterLanding;
