import { DocumentStore } from '../core/commands/document-store';
import { parseProjectText } from '../core/io/parse';
import demoFile from '../data/demo-pattern.json';

/**
 * The demo opens as a real project: it is parsed by the same import path a user's file takes,
 * so the first thing on screen is proof that the format and the renderer agree.
 */
export const demoDocument = parseProjectText(JSON.stringify(demoFile));

export const documentStore = new DocumentStore(demoDocument, {
  checkInvariants: import.meta.env.DEV,
});
