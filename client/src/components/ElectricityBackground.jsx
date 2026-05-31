import React, { useEffect, useRef } from 'react';

export const ElectricityBackground = () => {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let animationFrameId;

    let width = window.innerWidth;
    let height = window.innerHeight;
    canvas.width = width;
    canvas.height = height;

    const handleResize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width;
      canvas.height = height;
    };
    window.addEventListener('resize', handleResize);

    // Configuration for electricity waves
    const lines = [];
    const numLines = 4;
    
    for (let i = 0; i < numLines; i++) {
      lines.push({
        y: height / 2,
        amplitude: 40 + Math.random() * 60,
        frequency: 0.002 + Math.random() * 0.003,
        speed: 0.01 + Math.random() * 0.02,
        offset: Math.random() * Math.PI * 2,
        color: i % 2 === 0 ? 'rgba(0, 255, 136, 0.15)' : 'rgba(0, 204, 255, 0.15)',
        thickness: 1 + Math.random() * 2
      });
    }

    let time = 0;

    const render = () => {
      time += 1;
      ctx.clearRect(0, 0, width, height);

      // Draw subtle grid
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.02)';
      ctx.lineWidth = 1;
      const gridSize = 40;
      for (let x = 0; x < width; x += gridSize) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }
      for (let y = 0; y < height; y += gridSize) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }

      // Draw flowing electricity lines
      lines.forEach(line => {
        ctx.beginPath();
        ctx.moveTo(0, line.y);
        
        for (let x = 0; x < width; x += 10) {
          // Complex sine wave for electrical feel
          const yOffset = 
            Math.sin(x * line.frequency + time * line.speed + line.offset) * line.amplitude +
            Math.sin(x * line.frequency * 2.5 - time * (line.speed * 1.5)) * (line.amplitude * 0.3);
            
          ctx.lineTo(x, line.y + yOffset);
        }
        
        ctx.strokeStyle = line.color;
        ctx.lineWidth = line.thickness;
        ctx.shadowColor = line.color.replace('0.15', '0.8');
        ctx.shadowBlur = 15;
        ctx.stroke();
        
        // Reset shadow for next draw
        ctx.shadowBlur = 0;
      });

      // Occasional spark/flash effect
      if (Math.random() > 0.98) {
        ctx.fillStyle = 'rgba(0, 255, 136, 0.03)';
        ctx.fillRect(0, 0, width, height);
      }

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(animationFrameId);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 pointer-events-none z-[-1] opacity-60"
      style={{ background: 'linear-gradient(to bottom, #0a0e12, #0d131a)' }}
    />
  );
};
