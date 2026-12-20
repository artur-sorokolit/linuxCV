export const formatTime = (iso: string): string => `${iso.slice(0, 16).replace('T', ' ')} UTC`;
