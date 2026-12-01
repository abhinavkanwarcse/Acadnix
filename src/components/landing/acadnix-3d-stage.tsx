"use client";

import React, { useEffect, useRef, useState } from "react";
import { Bot, Code2, Sparkles, Trophy, GraduationCap } from "lucide-react";

export function Acadnix3DStage() {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [rotation, setRotation] = useState({ x: -10, y: 18 });
  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef({ x: 0, y: 0, rotX: -10, rotY: 18 });

  useEffect(() => {
    if (isDragging) return;
    let frame = 0;
    let angle = 0;
    const tick = () => {
      angle += 0.012;
      setRotation({
        x: Math.sin(angle * 0.8) * 10 - 6,
        y: Math.sin(angle * 0.55) * 22,
      });
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [isDragging]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    setIsDragging(true);
    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      rotX: rotation.x,
      rotY: rotation.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isDragging) {
      const dx = e.clientX - dragStartRef.current.x;
      const dy = e.clientY - dragStartRef.current.y;
      setRotation({
        x: Math.max(-40, Math.min(40, dragStartRef.current.rotX - dy * 0.35)),
        y: dragStartRef.current.rotY + dx * 0.45,
      });
      return;
    }
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) return;
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    setRotation({ x: -ny * 18, y: nx * 24 });
  };

  return (
    <div
      ref={stageRef}
      onPointerDown={handlePointerDown}
      onPointerUp={() => setIsDragging(false)}
      onPointerLeave={() => setIsDragging(false)}
      onPointerMove={handlePointerMove}
      className="relative w-full max-w-[420px] h-[340px] sm:h-[400px] mx-auto flex items-center justify-center cursor-grab active:cursor-grabbing select-none"
      style={{ perspective: "1100px" }}
      title="Drag or hover to rotate the 3D Acadnix model"
    >
      {/* Colorful Backlight Halo */}
      <div className="absolute w-64 h-64 sm:w-80 sm:h-80 rounded-full bg-gradient-to-tr from-fuchsia-500/35 via-indigo-500/35 to-cyan-400/35 blur-3xl animate-pulse-glow pointer-events-none" />

      {/* Interactive 3D Cube + Orbital Rings Assembly */}
      <div
        className="relative w-48 h-48 sm:w-56 sm:h-56"
        style={{
          transformStyle: "preserve-3d",
          transform: `rotateX(${rotation.x}deg) rotateY(${rotation.y}deg)`,
          transition: isDragging ? "none" : "transform 120ms ease-out",
        }}
      >
        {/* 3D Orbital Ring 1 (Cyan) */}
        <div
          className="absolute -inset-12 rounded-full border-2 border-cyan-400/55 shadow-[0_0_25px_rgba(34,211,238,0.45)] pointer-events-none"
          style={{ transform: "rotateX(72deg) rotateY(15deg)" }}
        />
        {/* 3D Orbital Ring 2 (Pink/Purple) */}
        <div
          className="absolute -inset-16 rounded-full border-2 border-fuchsia-400/45 shadow-[0_0_25px_rgba(232,121,249,0.4)] pointer-events-none"
          style={{ transform: "rotateX(-65deg) rotateY(32deg)" }}
        />
        {/* 3D Orbital Ring 3 (Amber) */}
        <div
          className="absolute -inset-8 rounded-full border border-amber-400/45 pointer-events-none"
          style={{ transform: "rotateY(78deg) rotateX(18deg)" }}
        />

        {/* 6 Faces of the 3D Acadnix Holo-Cube */}
        {/* Front Face */}
        <div
          className="absolute inset-0 rounded-3xl overflow-hidden border-2 border-white/40 shadow-[0_0_40px_rgba(99,102,241,0.5)] bg-[#070b1a]"
          style={{ transform: "translateZ(96px)" }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/acadnix-logo.jpg" alt="Acadnix 3D Model Front" className="w-full h-full object-cover" draggable={false} />
          <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-white/10 to-cyan-300/20 pointer-events-none" />
        </div>

        {/* Back Face */}
        <div
          className="absolute inset-0 rounded-3xl overflow-hidden border-2 border-purple-400/40 bg-[#070b1a]"
          style={{ transform: "rotateY(180deg) translateZ(96px)" }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/acadnix-logo.jpg" alt="Acadnix 3D Model Back" className="w-full h-full object-cover opacity-90" draggable={false} />
        </div>

        {/* Right Face */}
        <div
          className="absolute inset-0 rounded-3xl border border-cyan-400/40 bg-gradient-to-br from-indigo-600/80 via-purple-600/75 to-cyan-500/80 backdrop-blur-md flex flex-col items-center justify-center text-white p-4"
          style={{ transform: "rotateY(90deg) translateZ(96px)" }}
        >
          <Bot className="w-10 h-10 mb-2 drop-shadow" />
          <span className="font-extrabold text-sm">Gemini 3.8 AI</span>
          <span className="text-[11px] text-white/80">Tutor & Quiz Engine</span>
        </div>

        {/* Left Face */}
        <div
          className="absolute inset-0 rounded-3xl border border-fuchsia-400/40 bg-gradient-to-br from-fuchsia-600/80 via-rose-500/75 to-amber-500/80 backdrop-blur-md flex flex-col items-center justify-center text-white p-4"
          style={{ transform: "rotateY(-90deg) translateZ(96px)" }}
        >
          <Code2 className="w-10 h-10 mb-2 drop-shadow" />
          <span className="font-extrabold text-sm">DSA + C++20</span>
          <span className="text-[11px] text-white/80">Proctored Sandbox</span>
        </div>

        {/* Top Face */}
        <div
          className="absolute inset-0 rounded-3xl border border-emerald-400/40 bg-gradient-to-br from-emerald-500/80 via-teal-500/75 to-cyan-500/80 backdrop-blur-md flex flex-col items-center justify-center text-white p-4"
          style={{ transform: "rotateX(90deg) translateZ(96px)" }}
        >
          <GraduationCap className="w-10 h-10 mb-2 drop-shadow" />
          <span className="font-extrabold text-sm">SGPA & Syllabus</span>
          <span className="text-[11px] text-white/80">75% Attendance OS</span>
        </div>

        {/* Bottom Face */}
        <div
          className="absolute inset-0 rounded-3xl border border-amber-400/40 bg-gradient-to-br from-amber-500/80 via-orange-500/75 to-rose-500/80 backdrop-blur-md flex flex-col items-center justify-center text-white p-4"
          style={{ transform: "rotateX(-90deg) translateZ(96px)" }}
        >
          <Trophy className="w-10 h-10 mb-2 drop-shadow" />
          <span className="font-extrabold text-sm">Daily Arena</span>
          <span className="text-[11px] text-white/80">Live Leaderboard</span>
        </div>
      </div>

      {/* Floating 3D Glass Badges */}
      <div className="absolute top-4 left-2 sm:left-0 px-3 py-1.5 rounded-2xl bg-card/85 backdrop-blur-md border border-indigo-500/30 shadow-lg flex items-center gap-1.5 text-xs font-bold text-foreground animate-float-slow pointer-events-none">
        <Sparkles className="w-3.5 h-3.5 text-amber-500" />
        <span>Drag 3D Cube</span>
      </div>
      <div className="absolute bottom-5 right-2 sm:right-0 px-3 py-1.5 rounded-2xl bg-gradient-to-r from-indigo-600 to-cyan-500 text-white shadow-lg flex items-center gap-1.5 text-xs font-bold animate-float-reverse pointer-events-none">
        <Bot className="w-3.5 h-3.5" />
        <span>Interactive 3D OS</span>
      </div>
    </div>
  );
}
