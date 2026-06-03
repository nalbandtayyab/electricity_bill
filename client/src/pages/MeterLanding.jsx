import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Volume2, VolumeX, Moon, Sun, Zap, Sparkles, Sliders, Leaf, X } from 'lucide-react';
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
    const osc1 = audioCtx.createOscillator();
    const osc2 = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();

    osc1.type = 'triangle';
    osc1.frequency.setValueAtTime(800, audioCtx.currentTime);
    osc1.frequency.exponentialRampToValueAtTime(100, audioCtx.currentTime + 0.05);

    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(1200, audioCtx.currentTime);
    osc2.frequency.exponentialRampToValueAtTime(300, audioCtx.currentTime + 0.04);

    gainNode.gain.setValueAtTime(0.12, audioCtx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.005, audioCtx.currentTime + 0.05);

    osc1.connect(gainNode);
    osc2.connect(gainNode);
    gainNode.connect(audioCtx.destination);

    osc1.start();
    osc2.start();
    osc1.stop(audioCtx.currentTime + 0.06);
    osc2.stop(audioCtx.currentTime + 0.06);
  } catch (e) {
    console.warn(e);
  }
};

// Simulated barcode heights array
const barcode = [12, 6, 15, 8, 14, 5, 16, 9, 11, 4, 15, 7, 13, 6, 12, 9, 14, 5, 11, 8];

export const MeterLanding = () => {
  const navigate = useNavigate();
  const canvasRef = useRef(null);
  const { isAuthenticated } = useAuth();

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
    const colors = ['green', 'cyan', 'amber'];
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

  // Canvas electric bezier currents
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

    // Grid nodes / bezier flow generators
    const sparks = [];
    const maxSparks = 35;

    class Spark {
      constructor() {
        this.history = [];
        this.reset();
      }

      reset() {
        // Randomly choose an outer corner or side edge
        const side = Math.floor(Math.random() * 4);
        const w = canvas.width;
        const h = canvas.height;

        if (side === 0) { // Top
          this.x = Math.random() * w;
          this.y = -10;
        } else if (side === 1) { // Right
          this.x = w + 10;
          this.y = Math.random() * h;
        } else if (side === 2) { // Bottom
          this.x = Math.random() * w;
          this.y = h + 10;
        } else { // Left
          this.x = -10;
          this.y = Math.random() * h;
        }

        // Center target point (where the meter core rests)
        this.targetX = w / 2;
        this.targetY = h / 2;

        this.progress = 0;
        this.history = [];
        // speed scaling based on the load input
        this.speed = (0.003 + Math.random() * 0.006) * (0.5 + loadInput / 100);
        this.size = Math.random() * 1.5 + 1.2;
        this.color = backlight === 'green' 
          ? `rgba(0, 255, 136, ${Math.random() * 0.6 + 0.3})`
          : backlight === 'cyan'
            ? `rgba(0, 229, 255, ${Math.random() * 0.6 + 0.3})`
            : `rgba(255, 170, 0, ${Math.random() * 0.6 + 0.3})`;

        // Random control coordinates for curvy bezier path
        const deviation = Math.random() * 200 - 100;
        this.cp1x = (this.x + this.targetX) / 2 + deviation;
        this.cp1y = (this.y + this.targetY) / 2 - deviation;
      }

      update() {
        this.progress += this.speed;
        if (this.progress >= 1) {
          this.reset();
        } else {
          // Quadratic Bezier interpolation formula to track history path
          const t = this.progress;
          const mt = 1 - t;
          const currX = mt * mt * this.x + 2 * mt * t * this.cp1x + t * t * this.targetX;
          const currY = mt * mt * this.y + 2 * mt * t * this.cp1y + t * t * this.targetY;
          this.history.push({ x: currX, y: currY });
          if (this.history.length > 5) {
            this.history.shift();
          }
        }
      }

      draw() {
        if (this.history.length < 2) return;
        ctx.beginPath();
        ctx.moveTo(this.history[0].x, this.history[0].y);
        for (let i = 1; i < this.history.length; i++) {
          ctx.lineTo(this.history[i].x, this.history[i].y);
        }
        ctx.lineWidth = this.size;
        ctx.strokeStyle = this.color;
        ctx.lineCap = 'round';
        ctx.shadowColor = this.color;
        ctx.shadowBlur = 10;
        ctx.stroke();
        ctx.shadowBlur = 0;
      }
    }

    for (let i = 0; i < maxSparks; i++) {
      sparks.push(new Spark());
    }

    const drawLoop = () => {
      // Semi-transparent overlay to create a fluid tail trailing glow
      ctx.fillStyle = theme === 'dark' ? 'rgba(10, 10, 10, 0.22)' : 'rgba(248, 250, 252, 0.22)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      sparks.forEach(s => {
        s.update();
        s.draw();
      });

      animationFrameId = requestAnimationFrame(drawLoop);
    };

    drawLoop();

    return () => {
      window.removeEventListener('resize', resizeCanvas);
      cancelAnimationFrame(animationFrameId);
    };
  }, [loadInput, backlight, theme]);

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
    <div className={`meter-landing theme-${theme} ${transitioning ? 'portal-warp-active' : ''}`}>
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
            
            {/* Title labels */}
            <div className="plate-brand">ac STATIC kWh METER</div>
            <div className="plate-desc">ELECTRACK SMART DOME</div>

            {/* LCD Screen Backlight */}
            <div className={`lcd-screen color-${backlight} ${resetPulse ? 'flash-pulse' : ''}`}>
              <div className="lcd-grid-lines" />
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

            {/* Keypad bezel mechanical switches */}
            <div className="plate-switches-box">
              <button 
                onClick={cycleMode} 
                className="bezel-btn btn-mode"
                title="Cycle telemetry metrics"
              >
                <span>MODE</span>
              </button>
              <button 
                onClick={cycleBacklight} 
                className="bezel-btn btn-light"
                title="Adjust LCD backlight colors"
              >
                <span>LIGHT</span>
              </button>
              <button 
                onClick={resetHardware} 
                className="bezel-btn btn-reset"
                title="Perform hardware system diagnostic reset"
              >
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
        <div className="sandbox-panel animate-slide-up">
          <div className="hud-corner tl" />
          <div className="hud-corner tr" />
          <div className="hud-corner bl" />
          <div className="hud-corner br" />

          <div className="sandbox-slider-row">
            <span className="flex items-center gap-1.5 text-xs text-meter-text-dim font-bold uppercase tracking-wider">
              <Sliders size={12} className="text-meter-green" />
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
            className="landing-portal-enter-btn"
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
                {activeInfoTab === 'about' && <Sparkles size={14} className="text-meter-green" />}
                {activeInfoTab === 'conserve' && <Leaf size={14} className="text-meter-green" />}
                {activeInfoTab === 'analyze' && <Sliders size={14} className="text-meter-cyan" />}
                {activeInfoTab === 'optimize' && <Zap size={14} className="text-meter-amber" />}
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
                      <svg className="mini-flow-svg" viewBox="0 0 120 20" fill="none">
                        <path d="M 0 10 Q 15 2 30 10 T 60 10 T 90 10 T 120 10" stroke="url(#wave-grad)" strokeWidth="1.5" strokeLinecap="round" />
                        <defs>
                          <linearGradient id="wave-grad" x1="0" y1="0" x2="1" y2="0">
                            <stop offset="0%" stopColor="#00ff88" stopOpacity="0.2" />
                            <stop offset="50%" stopColor="#00ff88" stopOpacity="1" />
                            <stop offset="100%" stopColor="#00ff88" stopOpacity="0.2" />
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
    </div>
  );
};

export default MeterLanding;
