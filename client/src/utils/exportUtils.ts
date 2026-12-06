import { jsPDF } from 'jspdf';
import rough from 'roughjs';
import { CanvasElement } from '../types';
import { renderElementToCanvas } from './roughRenderer';

export const getCanvasBoundingBox = (elements: CanvasElement[]) => {
  if (elements.length === 0) {
    return { minX: 0, minY: 0, maxX: 800, maxY: 600, width: 800, height: 600 };
  }

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  elements.forEach((el) => {
    const x1 = Math.min(el.x, el.x + el.width);
    const x2 = Math.max(el.x, el.x + el.width);
    const y1 = Math.min(el.y, el.y + el.height);
    const y2 = Math.max(el.y, el.y + el.height);

    minX = Math.min(minX, x1);
    minY = Math.min(minY, y1);
    maxX = Math.max(maxX, x2);
    maxY = Math.max(maxY, y2);
  });

  const padding = 40;
  return {
    minX: minX - padding,
    minY: minY - padding,
    maxX: maxX + padding,
    maxY: maxY + padding,
    width: Math.max(100, maxX - minX + padding * 2),
    height: Math.max(100, maxY - minY + padding * 2),
  };
};

export const exportToCanvas = (
  elements: CanvasElement[],
  backgroundColor = '#ffffff'
): HTMLCanvasElement => {
  const bbox = getCanvasBoundingBox(elements);
  const canvas = document.createElement('canvas');
  canvas.width = bbox.width;
  canvas.height = bbox.height;

  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  // Background
  ctx.fillStyle = backgroundColor;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.translate(-bbox.minX, -bbox.minY);
  const rc = rough.canvas(canvas);

  elements.forEach((el) => {
    renderElementToCanvas(ctx, rc, el);
  });

  return canvas;
};

export const exportToPNG = (
  elements: CanvasElement[],
  fileName = 'scalidraw-whiteboard.png'
) => {
  const canvas = exportToCanvas(elements, '#ffffff');
  const dataUrl = canvas.toDataURL('image/png');

  const link = document.createElement('a');
  link.download = fileName;
  link.href = dataUrl;
  link.click();
};

export const exportToPDF = (
  elements: CanvasElement[],
  fileName = 'scalidraw-whiteboard.pdf'
) => {
  const canvas = exportToCanvas(elements, '#ffffff');
  const imgData = canvas.toDataURL('image/png');

  const orientation = canvas.width > canvas.height ? 'landscape' : 'portrait';
  const pdf = new jsPDF({
    orientation,
    unit: 'px',
    format: [canvas.width, canvas.height],
  });

  pdf.addImage(imgData, 'PNG', 0, 0, canvas.width, canvas.height);
  pdf.save(fileName);
};

export const copyCanvasToClipboard = async (elements: CanvasElement[]): Promise<boolean> => {
  try {
    const canvas = exportToCanvas(elements, '#ffffff');
    return new Promise((resolve) => {
      canvas.toBlob(async (blob) => {
        if (!blob) return resolve(false);
        try {
          await navigator.clipboard.write([
            new ClipboardItem({ 'image/png': blob }),
          ]);
          resolve(true);
        } catch (err) {
          console.error('Clipboard copy failed:', err);
          resolve(false);
        }
      });
    });
  } catch (err) {
    return false;
  }
};
