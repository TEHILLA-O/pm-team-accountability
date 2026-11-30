const PUNITIVE =
  /\b(fail\w*|blame\w*|poor|lazy|disappoint\w*|unacceptable|negligen\w*|shame\w*|punish\w*)\b/i;

export function hasDash(text: string): boolean {
  return /[-—–]/.test(text);
}

export function isPunitive(text: string): boolean {
  return PUNITIVE.test(text);
}

export function sanitizeCopy(text: string): string {
  return text
    .replace(/[—–]/g, ", ")
    .replace(/\s+-\s+/g, ", ")
    .replace(/-/g, " ")
    .replace(/\s+,/g, ",")
    .replace(/\s{2,}/g, " ")
    .replace(/\s+([,.])/g, "$1")
    .trim();
}

export function cleanUserCopy(text: string, fallback: string): string {
  const cleaned = sanitizeCopy(text);
  if (!cleaned || isPunitive(cleaned) || hasDash(cleaned)) return fallback;
  return cleaned;
}

export function assertSupportive(text: string): void {
  if (hasDash(text) || isPunitive(text)) {
    throw new Error(`Copy is not supportive: ${text}`);
  }
}
