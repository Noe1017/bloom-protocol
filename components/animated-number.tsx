"use client";

import { useEffect, useRef, useState } from "react";

// 数字滚动组件 —— 从 0 滚动到目标值（easeOutCubic）
// 用 setInterval 而非 rAF：后台标签页 rAF 会被冻结导致数字卡死
interface AnimatedNumberProps {
  value: number;
  decimals?: number;
  duration?: number;
  className?: string;
}

export default function AnimatedNumber({
  value,
  decimals = 2,
  duration = 1200,
  className,
}: AnimatedNumberProps) {
  const [display, setDisplay] = useState(0);
  const prevValue = useRef(value);

  useEffect(() => {
    const target = value;
    const startValue = prevValue.current;
    prevValue.current = target;
    const start = performance.now();
    const iv = setInterval(() => {
      const elapsed = performance.now() - start;
      if (document.hidden) {
        // 后台节流时直接到位
        setDisplay(target);
        clearInterval(iv);
        return;
      }
      const t = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(startValue + (target - startValue) * eased);
      if (t >= 1) clearInterval(iv);
    }, 30);
    return () => clearInterval(iv);
  }, [value, duration]);

  return <span className={className}>{display.toFixed(decimals)}</span>;
}
