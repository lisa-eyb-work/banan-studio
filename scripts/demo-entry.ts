import { rasterizeText } from '../src/core/text/raster';

// The demo generator runs this inside headless Chrome, so the baked pattern is produced by
// exactly the same rasteriser the app uses at runtime.
interface RasterRequest {
  text: string;
  family: string;
  weight: number;
  widthBeads: number;
  pxPerBead: number;
  threshold: number;
}

declare global {
  interface Window {
    bananRasterize: (request: RasterRequest) => {
      width: number;
      height: number;
      data: number[];
      pxPerBead: number;
      fontSizePx: number;
    };
  }
}

window.bananRasterize = (request) => {
  const result = rasterizeText(request);
  return {
    width: result.mask.width,
    height: result.mask.height,
    data: Array.from(result.mask.data),
    pxPerBead: result.pxPerBead,
    fontSizePx: result.fontSizePx,
  };
};
