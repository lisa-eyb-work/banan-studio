import { IMAGE_DEFAULTS, imageFileName, imageSize, paintPattern } from '../../render/export-image';
import type { PatternDocument } from '../../core/model/document';

/** Renders the pattern at export size and hands it to the browser's download path. */
export async function downloadPatternPng(doc: PatternDocument): Promise<string> {
  const canvas = document.createElement('canvas');
  const size = imageSize(doc, IMAGE_DEFAULTS);
  canvas.width = size.width;
  canvas.height = size.height;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('canvas-unavailable');
  paintPattern(context, doc, IMAGE_DEFAULTS);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('png-encode-failed');
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = imageFileName(doc);
  anchor.rel = 'noopener';
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
  return anchor.download;
}
