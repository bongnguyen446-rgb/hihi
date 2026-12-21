import React, { useEffect, useState } from 'react';

const RAW_LOGO_URL = '/assets/aistudio/z7631739429381_7d05e90c5e908fc0f51ebfd345468e53_483aad81.jpg';

let cachedCleanDataUrl: string | null = null;
let processingPromise: Promise<string | null> | null = null;

/**
 * Removes the solid black JPG background client-side while preserving
 * vivid brand colors and the solid white letters inside F / P / T.
 * Also auto-crops empty margins so the logo displays crisply at any size.
 */
function buildTransparentLogo(): Promise<string | null> {
  if (cachedCleanDataUrl) return Promise.resolve(cachedCleanDataUrl);
  if (processingPromise) return processingPromise;

  processingPromise = new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const w = img.naturalWidth;
        const h = img.naturalHeight;
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.drawImage(img, 0, 0);
        const imageData = ctx.getImageData(0, 0, w, h);
        const d = imageData.data;

        let minX = w;
        let minY = h;
        let maxX = 0;
        let maxY = 0;

        for (let i = 0; i < d.length; i += 4) {
          const r = d[i];
          const g = d[i + 1];
          const b = d[i + 2];
          const maxCh = Math.max(r, g, b);

          if (maxCh <= 22) {
            d[i + 3] = 0;
          } else if (maxCh < 68) {
            // Smooth anti-aliased edge transition to avoid dark halo fringes
            d[i + 3] = Math.round(((maxCh - 22) / (68 - 22)) * 255);
          }

          if (d[i + 3] > 20) {
            const px = (i / 4) % w;
            const py = Math.floor(i / 4 / w);
            if (px < minX) minX = px;
            if (px > maxX) maxX = px;
            if (py < minY) minY = py;
            if (py > maxY) maxY = py;
          }
        }

        ctx.putImageData(imageData, 0, 0);

        if (maxX > minX && maxY > minY) {
          const pad = 6;
          const sx = Math.max(0, minX - pad);
          const sy = Math.max(0, minY - pad);
          const sw = Math.min(w - sx, maxX - minX + 1 + pad * 2);
          const sh = Math.min(h - sy, maxY - minY + 1 + pad * 2);

          const out = document.createElement('canvas');
          out.width = sw;
          out.height = sh;
          const octx = out.getContext('2d');
          if (octx) {
            octx.drawImage(canvas, sx, sy, sw, sh, 0, 0, sw, sh);
            cachedCleanDataUrl = out.toDataURL('image/png');
            resolve(cachedCleanDataUrl);
            return;
          }
        }

        cachedCleanDataUrl = canvas.toDataURL('image/png');
        resolve(cachedCleanDataUrl);
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = RAW_LOGO_URL;
  });

  return processingPromise;
}

interface Props {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASSES: Record<'sm' | 'md' | 'lg', string> = {
  sm: 'h-9 md:h-10',
  md: 'h-11 md:h-12',
  lg: 'h-12 md:h-14',
};

export const BrandLogo: React.FC<Props> = ({ size = 'md', className = '' }) => {
  const [src, setSrc] = useState<string>(cachedCleanDataUrl || RAW_LOGO_URL);
  const [isClean, setIsClean] = useState<boolean>(Boolean(cachedCleanDataUrl));

  useEffect(() => {
    if (cachedCleanDataUrl) {
      setSrc(cachedCleanDataUrl);
      setIsClean(true);
      return;
    }
    let alive = true;
    buildTransparentLogo().then((cleanUrl) => {
      if (alive && cleanUrl) {
        setSrc(cleanUrl);
        setIsClean(true);
      }
    });
    return () => {
      alive = false;
    };
  }, []);

  return (
    <div
      className={`inline-flex items-center shrink-0 select-none pointer-events-none ${className}`}
      aria-label="FPT Schools"
    >
      <img
        src={src}
        alt="FPT Schools"
        draggable={false}
        className={`${SIZE_CLASSES[size]} w-auto object-contain transition-opacity duration-200 ${
          isClean
            ? 'opacity-100 drop-shadow-[0_1px_2px_rgba(255,255,255,0.95)] drop-shadow-[0_2px_8px_rgba(255,255,255,0.85)]'
            : 'opacity-0'
        }`}
      />
    </div>
  );
};
