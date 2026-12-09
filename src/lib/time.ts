// Kept free of other imports so client-side scripts can use it without pulling in the showcase data.
export function formatTimestamp(sec: number): string {
  const whole = Math.floor(sec);
  const minutes = Math.floor(whole / 60);
  const seconds = whole % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}
