'use client';

import { useEffect, useRef } from 'react';

// 光标彗星扫尾特效（Neverland 风格）：
// 光标移动时沿轨迹撒出细小光点粒子，向后飘散、渐隐，形成"彗星扫尾"。
// 品牌色：emerald 为主，点缀金色；canvas 绘制，单层 rAF，性能开销小。
export function CursorTrail() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    // 触屏设备无 hover，不启用；尊重系统"减弱动态效果"设置
    if (window.matchMedia('(pointer: coarse)').matches) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = 0;
    let height = 0;
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    type Particle = {
      x: number;
      y: number;
      vx: number;
      vy: number;
      life: number;
      max: number;
      size: number;
      color: string;
    };
    const particles: Particle[] = [];
    const COLORS = ['#34d399', '#a7f3d0', '#6ee7b7', '#fbbf24', '#fde68a'];

    let px = -100;
    let py = -100;
    const onMove = (e: MouseEvent) => {
      const dx = e.clientX - px;
      const dy = e.clientY - py;
      const dist = Math.hypot(dx, dy);
      if (px < 0 || dist < 6) {
        px = e.clientX;
        py = e.clientY;
        return;
      }
      // 按移动距离撒粒子：约每 16px 一颗，单次最多 5 颗
      const count = Math.min(Math.floor(dist / 16), 5);
      for (let i = 0; i < count; i++) {
        const t = (i + 1) / (count + 1);
        const x = px + dx * t;
        const y = py + dy * t;
        // 速度与移动方向相反（向后飘）+ 随机散开，形成扫尾
        const sp = 1 + Math.random() * 2.4;
        const ang = Math.atan2(dy, dx) + Math.PI + (Math.random() - 0.5) * 1.3;
        particles.push({
          x,
          y,
          vx: Math.cos(ang) * sp,
          vy: Math.sin(ang) * sp,
          life: 0,
          max: 26 + Math.random() * 30,
          size: 1 + Math.random() * 2.2,
          color: COLORS[(Math.random() * COLORS.length) | 0],
        });
      }
      px = e.clientX;
      py = e.clientY;
      if (particles.length > 260) particles.splice(0, particles.length - 260);
    };
    window.addEventListener('mousemove', onMove, { passive: true });

    let raf = 0;
    const tick = () => {
      ctx.clearRect(0, 0, width, height);

      // 彗星头部：光标处一小团柔光
      if (px >= 0) {
        const g = ctx.createRadialGradient(px, py, 0, px, py, 16);
        g.addColorStop(0, 'rgba(167,243,208,0.55)');
        g.addColorStop(1, 'rgba(167,243,208,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(px, py, 16, 0, Math.PI * 2);
        ctx.fill();
      }

      // 尾迹粒子：向后飘散、收缩、渐隐
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life++;
        if (p.life >= p.max) {
          particles.splice(i, 1);
          continue;
        }
        p.x += p.vx;
        p.y += p.vy;
        p.vx *= 0.95;
        p.vy *= 0.95;
        const k = 1 - p.life / p.max;
        ctx.globalAlpha = k * 0.9;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (0.35 + k * 0.65), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('resize', resize);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden
      className="pointer-events-none fixed inset-0 z-[70]"
      style={{ mixBlendMode: 'screen' }}
    />
  );
}
