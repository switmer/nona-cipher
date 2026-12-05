// Nona Cipher v1.2 — Created by Dad and Nona. MIT License.
const symbols = '0ABCDEFGHI';
const checksum = words => String(words.join('').split('').reduce((sum, d) => (sum + Number(d)) % 10, 0));

export function encode(message, key) {
  if (!Number.isInteger(key) || key < 1 || key > 9) throw new Error('Key must be 1–9');
  if (typeof message !== 'string' || !/^[A-Za-z\s]+$/.test(message) || !message.trim()) throw new Error('Use letters and spaces');
  const words = message.trim().toUpperCase().split(/\s+/).map(word => [...word].map(c => c.charCodeAt(0) - 64).join(''));
  const payload = words.map(word => [...String(BigInt(word) * BigInt(key))].map(d => symbols[Number(d)]).join('')).join('_');
  return `${key}${payload}${checksum(words)}`;
}

// Return at most limit readings per word. Dynamic programming avoids exponential work.
function readings(digits, limit) {
  const dp = Array.from({length: digits.length + 1}, () => ({values: [], truncated: false}));
  dp[digits.length].values = [''];
  for (let i = digits.length - 1; i >= 0; i--) {
    if (digits[i] === '0') continue;
    const out = dp[i];
    for (const width of [1, 2]) {
      if (i + width > digits.length) continue;
      const n = Number(digits.slice(i, i + width));
      if (n < 1 || n > 26) continue;
      const tail = dp[i + width];
      out.truncated ||= tail.truncated;
      for (const value of tail.values) {
        if (out.values.length === limit) { out.truncated = true; break; }
        out.values.push(String.fromCharCode(64 + n) + value);
      }
    }
  }
  return dp[0];
}

export function decode(cipher, {limit = 100} = {}) {
  if (!Number.isInteger(limit) || limit < 1) throw new Error('Limit must be a positive integer');
  if (typeof cipher !== 'string' || !/^[1-9][A-I][A-I0]*(?:_[A-I][A-I0]*)*[0-9]$/i.test(cipher)) throw new Error('Invalid cipher format');
  const key = Number(cipher[0]);
  const received = cipher.at(-1);
  const words = cipher.slice(1, -1).toUpperCase().split('_').map(word => {
    const n = BigInt([...word].map(c => symbols.indexOf(c)).join(''));
    if (n % BigInt(key) !== 0n) throw new Error('Word does not divide evenly');
    return String(n / BigInt(key));
  });
  const calculated = checksum(words);
  const candidates = words.map(word => readings(word, limit));
  if (candidates.some(word => word.values.length === 0)) throw new Error('No valid letter interpretation');
  return {key, receivedChecksum: received, calculatedChecksum: calculated, checksumValid: received === calculated, words: candidates.map(word => word.values), truncated: candidates.some(word => word.truncated)};
}
