import rough from 'roughjs';
import { CanvasElement } from '../types';

const imageCache = new Map<string, HTMLImageElement>();

/**
 * Deterministic positive integer seed derived from element ID so Rough.js
 * produces identical hand-drawn jitter across every canvas redraw.
 */
const getElementSeed = (id: string): number => {
  let hash = 2166136261;
  for (let i = 0; i < id.length; i++) {
    hash ^= id.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash & 0x7fffffff) || 1;
};

export const renderElementToCanvas = (
  ctx: CanvasRenderingContext2D,
  rc: any,
  element: CanvasElement
) => {
  ctx.save();
  ctx.globalAlpha = (element.opacity ?? 100) / 100;

  // Apply rotation if any
  if (element.rotation) {
    const cx = element.x + element.width / 2;
    const cy = element.y + element.height / 2;
    ctx.translate(cx, cy);
    ctx.rotate((element.rotation * Math.PI) / 180);
    ctx.translate(-cx, -cy);
  }

  const roughOptions: any = {
    seed: getElementSeed(element.id),
    stroke: element.strokeColor,
    strokeWidth: element.strokeWidth,
    roughness: element.roughness ?? 1,
    bowing: element.bowing ?? 1,
  };

  if (element.backgroundColor && element.backgroundColor !== 'transparent') {
    roughOptions.fill = element.backgroundColor;
    roughOptions.fillStyle = element.fillStyle || 'hachure';
  }

  if (element.strokeStyle === 'dashed') {
    roughOptions.strokeLineDash = [8, 8];
  } else if (element.strokeStyle === 'dotted') {
    roughOptions.strokeLineDash = [3, 4];
  }

  const { x, y, width, height } = element;

  switch (element.type) {
    case 'rectangle': {
      rc.rectangle(x, y, width, height, roughOptions);
      break;
    }

    case 'circle': {
      const cx = x + width / 2;
      const cy = y + height / 2;
      rc.ellipse(cx, cy, Math.abs(width), Math.abs(height), roughOptions);
      break;
    }

    case 'diamond': {
      const top: [number, number] = [x + width / 2, y];
      const right: [number, number] = [x + width, y + height / 2];
      const bottom: [number, number] = [x + width / 2, y + height];
      const left: [number, number] = [x, y + height / 2];
      rc.polygon([top, right, bottom, left], roughOptions);
      break;
    }

    case 'line': {
      const x2 = x + width;
      const y2 = y + height;
      rc.line(x, y, x2, y2, roughOptions);
      break;
    }

    case 'arrow': {
      const x2 = x + width;
      const y2 = y + height;
      rc.line(x, y, x2, y2, roughOptions);

      // Arrowhead calculations
      const angle = Math.atan2(height, width);
      const headLength = Math.max(12, element.strokeWidth * 4);
      const arrowP1: [number, number] = [
        x2 - headLength * Math.cos(angle - Math.PI / 6),
        y2 - headLength * Math.sin(angle - Math.PI / 6),
      ];
      const arrowP2: [number, number] = [
        x2 - headLength * Math.cos(angle + Math.PI / 6),
        y2 - headLength * Math.sin(angle + Math.PI / 6),
      ];
      rc.line(x2, y2, arrowP1[0], arrowP1[1], roughOptions);
      rc.line(x2, y2, arrowP2[0], arrowP2[1], roughOptions);
      break;
    }

    case 'pencil': {
      if (element.points && element.points.length > 1) {
        const pts: [number, number][] = element.points.map((p) => [x + p.x, y + p.y]);
        rc.linearPath(pts, {
          ...roughOptions,
          roughness: 0.5,
        });
      }
      break;
    }

    case 'text': {
      if (element.text) {
        ctx.font = `${element.fontSize || 22}px ${element.fontFamily || 'Caveat, cursive'}`;
        ctx.fillStyle = element.strokeColor || '#1e1e1e';
        ctx.textBaseline = 'top';

        const lines = element.text.split('\n');
        const lineHeight = (element.fontSize || 22) * 1.25;

        lines.forEach((line, index) => {
          ctx.fillText(line, x, y + index * lineHeight);
        });
      }
      break;
    }

    case 'image': {
      if (element.imageUrl) {
        let img = imageCache.get(element.imageUrl);
        if (!img) {
          img = new Image();
          img.src = element.imageUrl;
          imageCache.set(element.imageUrl, img);
        }
        if (img.complete && img.naturalWidth > 0) {
          ctx.drawImage(img, x, y, width, height);
        } else {
          const cachedImg = img;
          cachedImg.onload = () => {
            ctx.drawImage(cachedImg, x, y, width, height);
          };
        }
      }
      break;
    }

    default:
      break;
  }

  ctx.restore();
};

export const isPointInsideElement = (px: number, py: number, el: CanvasElement): boolean => {
  const minX = Math.min(el.x, el.x + el.width);
  const maxX = Math.max(el.x, el.x + el.width);
  const minY = Math.min(el.y, el.y + el.height);
  const maxY = Math.max(el.y, el.y + el.height);

  // Buffer padding for lines and thin elements
  const padding = Math.max(8, el.strokeWidth * 2);

  if (el.type === 'line' || el.type === 'arrow') {
    // Distance from point to line segment
    const x1 = el.x;
    const y1 = el.y;
    const x2 = el.x + el.width;
    const y2 = el.y + el.height;
    const lineLen = Math.hypot(x2 - x1, y2 - y1);
    if (lineLen === 0) return Math.hypot(px - x1, py - y1) < padding;

    const t = Math.max(0, Math.min(1, ((px - x1) * (x2 - x1) + (py - y1) * (y2 - y1)) / (lineLen * lineLen)));
    const projX = x1 + t * (x2 - x1);
    const projY = y1 + t * (y2 - y1);
    return Math.hypot(px - projX, py - projY) < padding;
  }

  if (el.type === 'pencil' && el.points) {
    return el.points.some((pt) => Math.hypot(px - (el.x + pt.x), py - (el.y + pt.y)) < padding);
  }

  return px >= minX - padding && px <= maxX + padding && py >= minY - padding && py <= maxY + padding;
};
