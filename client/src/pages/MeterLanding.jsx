import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import './MeterLanding.css';

// Generate random barcode bar heights
const generateBarcode = () => {
  const bars = [];
  for (let i = 0; i < 30; i++) {
    bars.push(Math.random() * 18 + 6);
  }
  return bars;
};

// Generate particle positions
const generateParticles = (count) => {
  return Array.from({ length: count }, (_, i) => ({
    id: i,
    left: Math.random() * 100,
    delay: Math.random() * 6,
    duration: Math.random() * 3 + 3,
    size: Math.random() * 2 + 1.5,
  }));
};

export const MeterLanding = () => {
  const navigate = useNavigate();
  const [displayValue, setDisplayValue] = useState('000.000');
  const [isVisible, setIsVisible] = useState(false);

  const barcode = useMemo(() => generateBarcode(), []);
  const particles = useMemo(() => generateParticles(25), []);

  // Animated counter for the LCD display
  useEffect(() => {
    setIsVisible(true);
    let frame = 0;
    const targetValue = 103.126;
    const totalFrames = 90;

    const interval = setInterval(() => {
      frame++;
      if (frame >= totalFrames) {
        setDisplayValue('103.126');
        clearInterval(interval);
        return;
      }
      const progress = frame / totalFrames;
      // Eased progress
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = (eased * targetValue).toFixed(3);
      // Pad with leading zeros
      const padded = current.padStart(7, '0');
      setDisplayValue(padded);
    }, 30);

    return () => clearInterval(interval);
  }, []);

  const handleEnter = () => {
    navigate('/login');
  };

  return (
    <div className="meter-landing circuit-bg">
      {/* Floating Particles */}
      <div className="meter-particles">
        {particles.map((p) => (
          <div
            key={p.id}
            className="particle"
            style={{
              left: `${p.left}%`,
              animationDelay: `${p.delay}s`,
              animationDuration: `${p.duration}s`,
              width: `${p.size}px`,
              height: `${p.size}px`,
            }}
          />
        ))}
      </div>

      {/* Main Meter Body */}
      <div
        className="meter-body"
        style={{
          opacity: isVisible ? 1 : 0,
          transform: isVisible ? 'translateY(0) scale(1)' : 'translateY(30px) scale(0.95)',
          transition: 'all 0.8s cubic-bezier(0.16, 1, 0.3, 1)',
        }}
      >
        {/* Header */}
        <div className="meter-header">
          <div className="meter-header-title">Powered by Consumer</div>
          <div className="meter-header-model">ac STATIC kWh METER</div>
        </div>

        {/* LCD Display */}
        <div className="meter-lcd">
          <div className="meter-lcd-digits">{displayValue}</div>
          <div className="meter-lcd-unit">.Wh</div>
          {/* Certification badge area */}
          <div
            style={{
              position: 'absolute',
              top: '8px',
              right: '10px',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '2px',
            }}
          >
            <div className="meter-status-badge">
              <div className="meter-led" />
              ACTIVE
            </div>
          </div>
        </div>

        {/* Specs Row */}
        <div className="meter-specs">
          <span className="meter-spec-item">1Ph 2W</span>
          <span className="meter-spec-item">240V</span>
          <span className="meter-spec-item">5-30A</span>
          <span className="meter-spec-item">50Hz</span>
          <span className="meter-spec-item">Cl. 1.0</span>
        </div>

        {/* Serial & Barcode */}
        <div className="meter-info">
          <div>
            <div className="meter-serial">10442638</div>
            <div className="meter-barcode">
              {barcode.map((h, i) => (
                <div
                  key={i}
                  className="meter-barcode-bar"
                  style={{ height: `${h}px` }}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Optical Port */}
        <div className="meter-optical" />

        {/* Powered By */}
        <div className="meter-powered">
          <div className="meter-powered-label">Property of</div>
          <div className="meter-powered-brand">ELECTRACK</div>
        </div>
      </div>

      {/* Enter Button */}
      <button
        className="meter-enter-btn"
        onClick={handleEnter}
        style={{
          opacity: isVisible ? 1 : 0,
          transform: isVisible ? 'translateY(0)' : 'translateY(20px)',
          transition: 'all 0.8s cubic-bezier(0.16, 1, 0.3, 1) 0.3s',
        }}
      >
        Enter Meter →
      </button>

      {/* Tagline */}
      <p
        className="meter-tagline"
        style={{
          opacity: isVisible ? 1 : 0,
          transition: 'opacity 0.8s ease 0.6s',
        }}
      >
        Your intelligent <span>power budget</span> assistant
      </p>
    </div>
  );
};

export default MeterLanding;
