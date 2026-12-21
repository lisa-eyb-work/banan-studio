import { DocumentStore } from '../core/commands/document-store';
import { parseProjectText } from '../core/io/parse';
import demoFile from '../data/demo-pattern.json';
import braceletFile from '../data/bracelet-pattern.json';

/**
 * The demo opens as a real project: it is parsed by the same import path a user's file takes,
 * so the first thing on screen is proof that the format and the renderer agree.
 */
export const demoDocument = parseProjectText(JSON.stringify(demoFile));

/** The knot-bracelet demo opens through the same path, so both crafts are real projects. */
export const braceletDocument = parseProjectText(JSON.stringify(braceletFile));

/** The app opens on the bracelet: that is the product now. */
export const startDocument = braceletDocument;

export const documentStore = new DocumentStore(startDocument, {
  checkInvariants: import.meta.env.DEV,
});
