import { type ReactNode, useRef, useState } from 'react';

interface Tilt3DCardProps {
  children: ReactNode;
  className?: string;
  maxTilt?: number;
  liftPx?: number;
}

export function Tilt3DCard({
  children,
  className = '',
  maxTilt = 8,
  liftPx = 6,
}: Tilt3DCardProps) {
  const frameRef = useRef<HTMLDivElement | null>(null);
  const [tilt, setTilt] = useState<{ rx: number; ry: number; gx: number; gy: number; active: boolean }>({
    rx: 0,
    ry: 0,
    gx: 50,
    gy: 35,
    active: false,
  });

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse' || !frameRef.current) return;
    const rect = frameRef.current.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const ry = (px - 0.5) * 2 * maxTilt;
    const rx = (0.5 - py) * 2 * maxTilt;
    setTilt({
      rx,
      ry,
      gx: px * 100,
      gy: py * 100,
      active: true,
    });
  };

  const handlePointerLeave = () => {
    setTilt((prev) => ({ ...prev, rx: 0, ry: 0, active: false }));
  };

  return (
    <div
      ref={frameRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={`relative ${className}`}
      style={{ perspective: '950px' }}
    >
      <div
        className="relative w-full h-full will-change-transform"
        style={{
          transformStyle: 'preserve-3d',
          transform: tilt.active
            ? `rotateX(${tilt.rx.toFixed(2)}deg) rotateY(${tilt.ry.toFixed(2)}deg) translate3d(0, -${liftPx}px, 14px)`
            : 'rotateX(0deg) rotateY(0deg) translate3d(0, 0, 0)',
          transition: tilt.active
            ? 'transform 110ms cubic-bezier(0.22, 1, 0.36, 1)'
            : 'transform 380ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      >
        {children}

        {/* Subtle Specular Glare Sheen */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[inherit] transition-opacity duration-200"
          style={{
            opacity: tilt.active ? 1 : 0,
            background: `radial-gradient(circle at ${tilt.gx.toFixed(1)}% ${tilt.gy.toFixed(1)}%, rgba(255,255,255,0.17), rgba(225,29,72,0.06) 38%, transparent 70%)`,
          }}
        />
      </div>
    </div>
  );
}
