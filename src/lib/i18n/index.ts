import { ar, type MessageKey } from './ar';

export type { MessageKey };
export const t = (key: MessageKey): string => ar[key];
