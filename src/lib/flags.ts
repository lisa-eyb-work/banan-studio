/**
 * The product is knot bracelets. The bead loom is finished, tested and kept behind this flag
 * rather than deleted: flip it (or set VITE_ENABLE_BEADS=true) and the bead craft comes back
 * in the project switcher with no other change.
 */
export const FLAGS = {
  beads: import.meta.env.VITE_ENABLE_BEADS === 'true',
} as const;
