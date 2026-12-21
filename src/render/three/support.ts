/**
 * WebGL2 support, kept in its own module with no import of `three`: the preview screen asks this
 * question on every render, and pulling the 3D library in to answer it would defeat the lazy chunk.
 */
export function supportsWebGL2(): boolean {
  try {
    const probe = document.createElement('canvas');
    return probe.getContext('webgl2') !== null;
  } catch {
    return false;
  }
}
