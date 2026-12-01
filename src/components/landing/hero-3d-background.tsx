"use client";

import React, { useEffect, useRef, useState } from "react";

interface Particle3D {
  x: number;
  y: number;
  z: number;
  color: string;
  size: number;
}

const PALETTE = ["#6366f1", "#a855f7", "#ec4899", "#06b6d4", "#10b981", "#f59e0b"];

export function Hero3DBackground() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const tiltRef = useRef({ x: 0, y: 0 });

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      const nx = (e.clientX / window.innerWidth - 0.5) * 2;
      const ny = (e.clientY / window.innerHeight - 0.5) * 2;
      tiltRef.current = { x: nx, y: ny };
      setTilt({ x: nx, y: ny });
    };
    window.addEventListener("mousemove", handleMouseMove, { passive: true });
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId = 0;
    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener("resize", resize);

    const particles: Particle3D[] = Array.from({ length: 85 }, (_, i) => ({
      x: (Math.random() - 0.5) * 1600,
      y: (Math.random() - 0.5) * 1000,
      z: Math.random() * 1000 + 100,
      color: PALETTE[i % PALETTE.length],
      size: Math.random() * 2.2 + 1.1,
    }));

    const render = () => {
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      const cx = w / 2 + tiltRef.current.x * 45;
      const cy = h / 2 + tiltRef.current.y * 35;

      for (const p of particles) {
        p.z -= 1.4;
        if (p.z <= 20) {
          p.z = 1100;
          p.x = (Math.random() - 0.5) * 1600;
          p.y = (Math.random() - 0.5) * 1000;
        }
        const scale = 420 / p.z;
        const sx = cx + p.x * scale;
        const sy = cy + p.y * scale;
        const radius = Math.max(0.6, p.size * scale);
        const alpha = Math.min(0.85, Math.max(0.1, 1 - p.z / 1100));

        ctx.beginPath();
        ctx.arc(sx, sy, radius, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.globalAlpha = alpha;
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
      {/* 3D Starfield / Particle Canvas */}
      <canvas ref={canvasRef} className="absolute inset-0 opacity-65 dark:opacity-85" />

      {/* 3D Perspective Cyber-Grid Floor */}
      <div className="absolute inset-x-0 bottom-0 h-[55vh] opacity-45 dark:opacity-65" style={{ perspective: "900px" }}>
        <div
          className="w-full h-[145%] origin-bottom bg-grid-pattern"
          style={{
            transform: `rotateX(68deg) translateY(${tilt.y * 12}px) translateX(${tilt.x * -16}px) scale(1.35)`,
            maskImage: "linear-gradient(to top, rgba(0,0,0,0.9) 0%, transparent 82%)",
            WebkitMaskImage: "linear-gradient(to top, rgba(0,0,0,0.9) 0%, transparent 82%)",
            transition: "transform 160ms ease-out",
          }}
        />
      </div>

      {/* Vibrant Multi-Color Aurora Glow Orbs */}
      <div
        className="absolute -top-36 -left-36 w-[28rem] sm:w-[620px] h-[28rem] sm:h-[620px] bg-gradient-to-br from-fuchsia-500/25 via-indigo-500/25 to-transparent rounded-full blur-[120px] animate-float-slow"
        style={{
          transform: `translate3d(${tilt.x * 26}px, ${tilt.y * 26}px, 0)`,
          transition: "transform 220ms ease-out",
        }}
      />
      <div
        className="absolute top-1/4 -right-36 w-[24rem] sm:w-[540px] h-[24rem] sm:h-[540px] bg-gradient-to-bl from-cyan-400/25 via-blue-500/20 to-transparent rounded-full blur-[110px] animate-float-reverse"
        style={{
          transform: `translate3d(${tilt.x * -28}px, ${tilt.y * -22}px, 0)`,
          transition: "transform 220ms ease-out",
        }}
      />
      <div className="absolute bottom-8 left-1/4 w-[24rem] sm:w-[520px] h-[24rem] sm:h-[520px] bg-gradient-to-tr from-amber-400/15 via-rose-500/20 to-purple-500/15 rounded-full blur-[130px] animate-pulse-glow" />

      {/* Subtle 3D Acadnix Logo Watermark in Deep Space */}
      <div className="absolute inset-0 flex items-center justify-center" style={{ perspective: "1200px" }}>
        <div
          className="relative flex items-center justify-center opacity-10 dark:opacity-20"
          style={{
            transformStyle: "preserve-3d",
            transform: `translate3d(${tilt.x * 32}px, ${tilt.y * 22}px, 0) rotateX(${-tilt.y * 12 + 6}deg) rotateY(${tilt.x * 16}deg)`,
            transition: "transform 180ms ease-out",
          }}
        >
          <div className="w-72 h-72 sm:w-96 sm:h-96 rounded-[3rem] overflow-hidden ring-2 ring-cyan-400/30 shadow-[0_0_120px_rgba(99,102,241,0.45)]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/acadnix-logo.jpg" alt="" aria-hidden="true" className="w-full h-full object-cover" />
          </div>
        </div>
      </div>
    </div>
  );
}
