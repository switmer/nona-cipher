// Nona Cipher playground — UI and experiments only. Official rules live in cipher.mjs.
import {encode, decode} from './cipher.mjs';

const SYMBOLS = '0ABCDEFGHI';
const VECTORS = [
  ['DOG', 2, '2HCAD7'],
  ['OWL', 2, '2C0DFBD4'],
  ['NONA', 2, '2BHC0BHB7'],
  ['MOSS', 3, '3CIDEEGEG0'],
  ['OTIS', 6, '6IABEEAD7'],
  ['NIGHT', 3, '3DDICDF01'],
  ['CANDY', 7, '7BAH00IGE0'],
  ['CRUSH', 4, '4ABGBHDGIB3'],
  ['HI DAD', 2, '2AGH_HBH6']
];

export function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function lettersOf(message) {
  return message.trim().toUpperCase().split(/\s+/).map(word =>
    [...word].map(letter => ({letter, value: letter.charCodeAt(0) - 64}))
  );
}

function checksumDigits(digits, weighted = false) {
  const list = [...digits].map(Number);
  const total = list.reduce((sum, digit, i) => sum + digit * (weighted && i % 2 === 1 ? 2 : 1), 0);
  return {total, check: String(total % 10)};
}

function toLetters(number) {
  return [...String(number)].map(digit => SYMBOLS[Number(digit)]).join('');
}

function toDigits(word) {
  return [...word.toUpperCase()].map(char => {
    const index = SYMBOLS.indexOf(char);
    return index === -1 ? null : String(index);
  }).join('');
}

export function encodeTrace(message, key) {
  const official = encode(message, key);
  const groups = lettersOf(message);
  const joined = groups.map(parts => parts.map(part => String(part.value)).join(''));
  const products = joined.map(word => String(BigInt(word) * BigInt(key)));
  const encoded = products.map(toLetters);
  const digits = joined.join('');
  const {total, check} = checksumDigits(digits);
  return {key, groups, joined, products, encoded, payload: encoded.join('_'), digits, digitSum: total, check, official};
}

export function decodeTrace(cipher) {
  const raw = String(cipher).trim();
  const key = Number(raw[0]);
  const received = raw.at(-1);
  const payload = raw.slice(1, -1).toUpperCase();
  const encodedWords = payload.split('_');
  const trace = {cipher: raw, key, received, payload, encodedWords, products: [], quotients: [], divideError: null, formatError: null, official: null};

  try {
    trace.official = decode(raw);
  } catch (error) {
    trace.error = error.message;
  }

  if (!/^[1-9]/.test(raw) || !/^[0-9]$/.test(received ?? '')) {
    trace.formatError = 'A cipher should start with a key (1–9) and end with a checksum (0–9).';
    return trace;
  }
  if (!/^[A-I][A-I0]*(?:_[A-I][A-I0]*)*$/.test(payload)) {
    trace.formatError = 'The middle should only use letters A–I, zeros, and underscores. J–Z are not allowed here.';
    return trace;
  }

  try {
    trace.products = encodedWords.map(word => BigInt(toDigits(word)));
    trace.quotients = trace.products.map(product => {
      if (product % BigInt(key) !== 0n) throw new Error('Word does not divide evenly');
      return String(product / BigInt(key));
    });
    const {total, check} = checksumDigits(trace.quotients.join(''));
    trace.digitSum = total;
    trace.calculated = check;
  } catch (error) {
    trace.divideError = error.message;
  }
  return trace;
}

export function countReadings(words) {
  return words.reduce((total, list) => total * BigInt(list.length), 1n);
}

export function formatCount(value) {
  const digits = String(value).replace('-', '');
  const grouped = digits.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return String(value).startsWith('-') ? `-${grouped}` : grouped;
}

export function buildSentence(picks, blank = '____') {
  return picks.map(pick => pick || blank).join(' ');
}

const decodeState = {cipher: '', picks: []};

function syncDecodePicks(cipher, wordCount) {
  if (decodeState.cipher !== cipher || decodeState.picks.length !== wordCount) {
    decodeState.cipher = cipher;
    decodeState.picks = Array.from({length: wordCount}, () => null);
  }
}

function renderAssemble(cipher, result, quotients) {
  const words = result.words;
  syncDecodePicks(cipher.trim(), words.length);
  const picks = decodeState.picks;
  const solved = picks.filter(Boolean).length;
  const total = countReadings(words);
  const slots = words.map((_, i) => {
    const picked = picks[i];
    return `<span class="decoded-slot${picked ? '' : ' is-blank'}">${escapeHtml(picked || '____')}</span>`;
  }).join('');
  const cards = words.map((list, i) => `
    <article class="word-card">
      <header>
        <h4>Word ${i + 1}</h4>
        <p class="math quotient">${escapeHtml(String(quotients[i]))}</p>
        <p class="reading-count">${list.length} reading${list.length === 1 ? '' : 's'}</p>
      </header>
      <div class="reading-choices" role="group" aria-label="Readings for word ${i + 1}">
        ${list.map(word => {
          const selected = picks[i] === word;
          return `<button type="button" data-decode-word="${i}" data-reading="${escapeHtml(word)}" aria-pressed="${selected ? 'true' : 'false'}">${escapeHtml(word)}</button>`;
        }).join('')}
      </div>
    </article>`).join('');
  const truncated = result.truncated
    ? '<p>Some words have more readings than we can list here. Every reading we have is shown below, and none of them is cut short.</p>'
    : '';
  const combo = total === 1n
    ? '1 mathematically possible sentence.'
    : `${formatCount(total)} mathematically possible sentences. Can you find the one Nona meant?`;
  return `
    <section class="step decode-assemble">
      <h3>5. Pick the words that make sense</h3>
      <p>Each number can be read in different ways. Pick the words that make sense.</p>
      ${truncated}
      <div class="decoded-message" aria-live="polite">
        <h4>Your decoded message</h4>
        <p class="decoded-words">${slots}</p>
        <p class="solve-progress">${solved} of ${words.length} word${words.length === 1 ? '' : 's'} solved</p>
      </div>
      <div class="word-cards">${cards}</div>
      <p class="combo-note">${combo}</p>
      <button type="button" class="ghost" data-decode-reset>Start over</button>
    </section>`;
}

function padEven(digits) {
  return digits.length % 2 === 1 ? `0${digits}` : digits;
}

function splitFixed(digits) {
  const padded = padEven(digits);
  const letters = [];
  for (let i = 0; i < padded.length; i += 2) {
    const value = Number(padded.slice(i, i + 2));
    if (value < 1 || value > 26) return {ok: false, padded, letters};
    letters.push(String.fromCharCode(64 + value));
  }
  return {ok: true, padded, letters, text: letters.join('')};
}

export function labEncode(message, key, {fixedWidth = false, weighted = false} = {}) {
  if (!Number.isInteger(key) || key < 1 || key > 9) throw new Error('Key must be 1–9');
  if (typeof message !== 'string' || !/^[A-Za-z\s]+$/.test(message) || !message.trim()) throw new Error('Use letters and spaces');
  const groups = lettersOf(message);
  const joined = groups.map(parts => parts.map(part => (
    fixedWidth ? String(part.value).padStart(2, '0') : String(part.value)
  )).join(''));
  const products = joined.map(word => String(BigInt(word) * BigInt(key)));
  const encoded = products.map(toLetters);
  const {total, check} = checksumDigits(joined.join(''), weighted);
  return {
    key,
    groups,
    joined,
    products,
    encoded,
    payload: encoded.join('_'),
    digitSum: total,
    check,
    cipher: `${key}${encoded.join('_')}${check}`,
    official: encode(message, key),
    fixedWidth,
    weighted
  };
}

export function labDecode(cipher, {fixedWidth = false, weighted = false} = {}) {
  const raw = String(cipher).trim().toUpperCase();
  if (!/^[1-9][A-I0_]+[0-9]$/.test(raw)) throw new Error('That does not look like a cipher yet.');
  const key = Number(raw[0]);
  const received = raw.at(-1);
  const words = raw.slice(1, -1).split('_').map(word => {
    if (!/^[A-I][A-I0]*$/.test(word)) throw new Error('The middle should only use letters A–I, zeros, and underscores.');
    const product = BigInt(toDigits(word));
    if (product % BigInt(key) !== 0n) throw new Error('Word does not divide evenly');
    return String(product / BigInt(key));
  });
  const {check} = checksumDigits(words.join(''), weighted);
  const readings = words.map(word => fixedWidth ? splitFixed(word) : {text: word, digits: word});
  return {key, received, calculated: check, checksumValid: received === check, words, readings, officialAttempt: safeOfficialDecode(raw)};
}

function safeOfficialDecode(cipher) {
  try {
    return decode(cipher);
  } catch (error) {
    return {error: error.message};
  }
}

export function detectiveCases() {
  const dog = encode('DOG', 2);
  const nextCheck = String((Number(dog.at(-1)) + 1) % 10);
  const divideBroken = `${dog[0]}${dog.slice(1, -2)}E${dog.at(-1)}`;
  const letterBroken = dog.replace('C', 'J');
  return [
    {
      id: 'checksum',
      title: 'A sneaky typo',
      intro: `Start with a real message for DOG, then change the last digit. Cipher:`,
      cipher: `${dog.slice(0, -1)}${nextCheck}`,
      prompt: 'What went wrong?',
      choices: [
        {id: 'checksum', label: 'The checksum does not match'},
        {id: 'divide', label: 'A word does not divide evenly by the key'},
        {id: 'letter', label: 'There is a letter that is not allowed'},
        {id: 'split', label: 'The numbers cannot be split into letters'}
      ],
      answer: 'checksum',
      hint: 'Decode it the usual way, then add the digits after you divide. Compare that total with the last number in the cipher.',
      reveal: `The original cipher for DOG with key 2 is ${dog}. This version ends in ${nextCheck} instead of ${dog.at(-1)}. The words still decode, but the checksum check fails. That is exactly what the checksum is for: catching a copying mistake.`
    },
    {
      id: 'divide',
      title: 'It will not divide',
      intro: 'This started as DOG too, but one letter in the middle changed. Cipher:',
      cipher: divideBroken,
      prompt: 'What went wrong?',
      choices: [
        {id: 'checksum', label: 'The checksum does not match'},
        {id: 'divide', label: 'A word does not divide evenly by the key'},
        {id: 'letter', label: 'There is a letter that is not allowed'},
        {id: 'split', label: 'The numbers cannot be split into letters'}
      ],
      answer: 'divide',
      hint: 'The first digit is the key. Turn the letters back into digits, then ask: does that number divide by the key with no remainder?',
      reveal: 'HCAE turns into 8315. The key is 2, and 8315 is odd, so it does not divide evenly. A valid cipher always divides cleanly, so this one has a mistake in the middle, not just in the checksum.'
    },
    {
      id: 'letter',
      title: 'A letter that does not belong',
      intro: 'Someone slipped a later letter of the alphabet into the payload. Cipher:',
      cipher: letterBroken,
      prompt: 'What went wrong?',
      choices: [
        {id: 'checksum', label: 'The checksum does not match'},
        {id: 'divide', label: 'A word does not divide evenly by the key'},
        {id: 'letter', label: 'There is a letter that is not allowed'},
        {id: 'split', label: 'The numbers cannot be split into letters'}
      ],
      answer: 'letter',
      hint: 'After the key and before the checksum, the only letters you should see are A through I. Zero is allowed. J through Z are not.',
      reveal: 'The letter J is the problem. In this cipher, A–I stand for digits 1–9. J would mean 10, which is two digits, so it is not allowed in the payload. The official decoder rejects this before it even starts the math.'
    },
    {
      id: 'split',
      title: 'Numbers that will not turn into letters',
      intro: 'This one divides, and the checksum is even consistent with the new digits. Still, it is not a real message. Cipher:',
      cipher: '2HC000',
      prompt: 'What went wrong?',
      choices: [
        {id: 'checksum', label: 'The checksum does not match'},
        {id: 'divide', label: 'A word does not divide evenly by the key'},
        {id: 'letter', label: 'There is a letter that is not allowed'},
        {id: 'split', label: 'The numbers cannot be split into letters'}
      ],
      answer: 'split',
      hint: 'HC00 becomes 8300. Divide by 2, then try to chop the result into numbers from 1 to 26. Watch out for that leftover zero.',
      reveal: '8300 ÷ 2 = 4150. The digits 4, 1, and 5 can become D, A, and E, but the last 0 cannot start a letter (A is 1, not 0), and 50 is bigger than 26. So there is no valid way to turn 4150 into letters. The checksum is 0, which matches 4+1+5+0, but a matching checksum does not mean the message is readable.'
    },
    {
      id: 'ambiguity',
      title: 'One cipher. Two real words.',
      intro: 'This cipher is not broken. It is a puzzle. Cipher:',
      cipher: '2BG09',
      prompt: 'How many real words can you find?',
      choices: [
        {id: 'one', label: 'Only one real word'},
        {id: 'two', label: 'Two real words'},
        {id: 'checksum', label: 'It looks like a word, but the checksum is wrong'},
        {id: 'none', label: 'It cannot be split into letters'}
      ],
      answer: 'two',
      hint: 'BG0 becomes 270. Divide by 2, then try more than one way to group the digits into letters.',
      reveal: '270 ÷ 2 = 135. Read 1-3-5 and you get ACE. Read 13-5 and you get ME. Both are real words, and both pass the checksum. The checksum adds the same digits either way, so it cannot tell them apart. That is why YELLO can also pass: a checksum checks the math, not which word you meant.'
    }
  ];
}

export const TEST_VECTORS = VECTORS;

function $(id) {
  return document.getElementById(id);
}

function tiles(items) {
  return `<div class="tiles">${items.map(text => `<span class="tile">${escapeHtml(text)}</span>`).join('')}</div>`;
}

function renderEncode() {
  const message = $('encode-message').value;
  const key = Number($('encode-key').value);
  const out = $('encode-out');
  if (!message.trim()) {
    out.innerHTML = '<p class="notice">Type a message to see every step.</p>';
    return;
  }
  try {
    const trace = encodeTrace(message, key);
    out.innerHTML = `
      <div class="steps">
        <section class="step">
          <h3>1. Letters to numbers</h3>
          ${trace.groups.map((parts, i) => `<div class="word-group">${tiles(parts.map(part => `${part.letter} = ${part.value}`))}</div>`).join('')}
        </section>
        <section class="step">
          <h3>2. Join the numbers in each word</h3>
          ${trace.groups.map((parts, i) => `<p class="math">${escapeHtml(parts.map(part => part.letter).join(''))} → ${escapeHtml(trace.joined[i])}</p>`).join('')}
        </section>
        <section class="step">
          <h3>3. Multiply by the key</h3>
          ${trace.joined.map((word, i) => `<p class="math">${escapeHtml(word)} × ${trace.key} = ${escapeHtml(trace.products[i])}</p>`).join('')}
        </section>
        <section class="step">
          <h3>4. Digits to letters (0 stays 0)</h3>
          ${trace.products.map((product, i) => `<p class="math">${escapeHtml(product)} → ${escapeHtml(trace.encoded[i])}</p>`).join('')}
        </section>
        <section class="step">
          <h3>5. Underscores between words</h3>
          <p class="math">${escapeHtml(trace.payload)}</p>
        </section>
        <section class="step">
          <h3>6. Checksum: add the step-2 digits and keep the last digit</h3>
          <p class="math">${[...trace.digits].join(' + ')} = ${trace.digitSum} → ${trace.check}</p>
        </section>
        <section class="result">
          <div>
            <div class="badge ok">Final cipher</div>
            <div class="cipher" id="encode-cipher">${escapeHtml(trace.official)}</div>
          </div>
          <button type="button" class="action" data-copy="${escapeHtml(trace.official)}">Copy</button>
        </section>
      </div>`;
  } catch (error) {
    const punctuation = /Use letters and spaces/.test(error.message);
    out.innerHTML = `<p class="error">${punctuation ? 'Letters and spaces only — no punctuation. That idea is still an RFC!' : escapeHtml(error.message)}</p>`;
  }
}

function renderDecode() {
  const cipher = $('decode-cipher').value;
  const out = $('decode-out');
  if (!cipher.trim()) {
    out.innerHTML = '<p class="notice">Paste a cipher to crack it step by step.</p>';
    return;
  }
  const trace = decodeTrace(cipher);
  const parts = [];
  parts.push(`
    <section class="step">
      <h3>1. Read the key and checksum</h3>
      <p class="math">Key = ${escapeHtml(String(trace.key || '?'))} · Received checksum = ${escapeHtml(String(trace.received || '?'))}</p>
    </section>
    <section class="step">
      <h3>2. Split the words at underscores</h3>
      ${trace.encodedWords?.length ? tiles(trace.encodedWords) : '<p>No words to split yet.</p>'}
    </section>`);

  if (trace.formatError) {
    parts.push(`<p class="error">${escapeHtml(trace.formatError)}</p>`);
    out.innerHTML = `<div class="steps">${parts.join('')}</div>`;
    return;
  }
  if (trace.divideError) {
    parts.push(`
      <section class="step">
        <h3>3. Letters back to digits</h3>
        ${trace.encodedWords.map((word, i) => `<p class="math">${escapeHtml(word)} → ${escapeHtml(String(trace.products[i] ?? '?'))}</p>`).join('')}
      </section>
      <p class="error">This word does not divide evenly by the key. That means there is a mistake in the cipher.</p>`);
    out.innerHTML = `<div class="steps">${parts.join('')}</div>`;
    return;
  }

  parts.push(`
    <section class="step">
      <h3>3. Letters back to digits, then divide by the key</h3>
      ${trace.encodedWords.map((word, i) => `<p class="math">${escapeHtml(word)} → ${escapeHtml(String(trace.products[i]))} ÷ ${trace.key} = ${escapeHtml(trace.quotients[i])}</p>`).join('')}
    </section>
    <section class="step">
      <h3>4. Check the checksum</h3>
      <p class="math">${[...trace.quotients.join('')].join(' + ')} = ${trace.digitSum} → ${trace.calculated}</p>
      <p><span class="badge ${trace.calculated === trace.received ? 'ok' : 'bad'}">${trace.calculated === trace.received ? 'Checksum valid' : 'Checksum invalid'}</span>
      Received ${escapeHtml(trace.received)}, calculated ${escapeHtml(trace.calculated)}.</p>
    </section>`);

  if (!trace.official || trace.official.error) {
    parts.push(`<p class="error">${escapeHtml(trace.error || 'No valid letter interpretation.')} After dividing, the digits could not be split into alphabet positions from 1 to 26.</p>`);
    out.innerHTML = `<div class="steps">${parts.join('')}</div>`;
    return;
  }

  const result = trace.official;
  parts.push(renderAssemble(trace.cipher, result, trace.quotients));
  out.innerHTML = `<div class="steps">${parts.join('')}</div>`;
}

function renderDetective() {
  const root = $('detective-out');
  root.innerHTML = detectiveCases().map((puzzle, index) => `
    <article class="case" data-case="${puzzle.id}">
      <h3>${index + 1}. ${escapeHtml(puzzle.title)}</h3>
      <p>${escapeHtml(puzzle.intro)}</p>
      <p class="cipher math">${escapeHtml(puzzle.cipher)}</p>
      <p>${escapeHtml(puzzle.prompt)}</p>
      <div class="choices">
        ${puzzle.choices.map(choice => `<button type="button" data-choice="${choice.id}">${escapeHtml(choice.label)}</button>`).join('')}
      </div>
      <div class="actions">
        <button type="button" class="ghost" data-hint>Hint</button>
        <button type="button" class="ghost" data-reveal>Reveal</button>
      </div>
      <p class="notice" data-feedback hidden></p>
      <div class="reveal" data-hint-box hidden>${escapeHtml(puzzle.hint)}</div>
      <div class="reveal" data-reveal-box hidden>${escapeHtml(puzzle.reveal)}</div>
    </article>`).join('');
}

function renderLab() {
  const message = $('lab-message').value;
  const cipherInput = $('lab-cipher').value.trim();
  const key = Number($('lab-key').value);
  const fixedWidth = $('rfc001').checked;
  const weighted = $('rfc002').checked;
  const out = $('lab-out');
  if (!fixedWidth && !weighted) {
    out.innerHTML = '<p class="notice">Turn on an experiment to compare it with the official cipher. These toggles are not official rules.</p>';
    return;
  }
  let encoded;
  try {
    encoded = labEncode(message, key, {fixedWidth, weighted});
  } catch (error) {
    out.innerHTML = `<p class="error">${/Use letters and spaces/.test(error.message) ? 'Letters and spaces only — no punctuation.' : escapeHtml(error.message)}</p>`;
    return;
  }

  let decoded = '';
  const source = cipherInput || encoded.cipher;
  try {
    const result = labDecode(source, {fixedWidth, weighted});
    const texts = result.readings.map(item => item.text || (item.ok ? item.text : '—'));
    const readable = result.readings.every(item => !fixedWidth || item.ok);
    decoded = `
      <section class="step">
        <h3>Lab decode of ${escapeHtml(source)}</h3>
        <p><span class="badge ${result.checksumValid ? 'ok' : 'bad'}">${result.checksumValid ? 'Checksum valid' : 'Checksum invalid'}</span>
        ${weighted ? 'Using the weighted checksum. ' : 'Using the official digit-sum checksum. '}
        Received ${escapeHtml(result.received)}, calculated ${escapeHtml(result.calculated)}.</p>
        ${fixedWidth ? result.readings.map((item, i) => `<p class="math">${escapeHtml(result.words[i])} → ${escapeHtml(item.padded)} → ${item.ok ? escapeHtml(item.letters.join(' + ')) + ' → ' + escapeHtml(item.text) : 'cannot split in pairs from 01 to 26'}</p>`).join('') : `<p class="math">${escapeHtml(texts.join(' '))}</p>`}
        ${readable && fixedWidth ? `<p>Fixed-width reading: <strong>${escapeHtml(result.readings.map(item => item.text).join(' '))}</strong></p>` : ''}
      </section>`;
  } catch (error) {
    decoded = `<p class="error">${escapeHtml(error.message)}</p>`;
  }

  const swapNote = weighted ? `
    <section class="step">
      <h3>Why a stronger checksum?</h3>
      <p>DOG with key 2 has digits 4, 1, 5, 7. Swap 1 and 5 and you get 4, 5, 1, 7. The official sum is still 17, so the last digit is still 7. The weighted sum changes: 4+2·1+5+2·7 = 25, but 4+2·5+1+2·7 = 29. The last digits are 5 and 9, so the swap gets caught.</p>
    </section>` : '';

  const fixedNote = fixedWidth ? `
    <section class="step">
      <h3>Why fixed-width letters?</h3>
      <p>Official ACE and ME can both become 135, because 1-3-5 and 13-5 are both legal. In this experiment, ACE is 01 03 05 → 010305, and ME is 13 05 → 1305. After dividing, we restore a leading zero if the length is odd, then always cut in pairs. One cipher, one reading.</p>
    </section>` : '';

  out.innerHTML = `
    <p><span class="badge lab">Experimental, not official</span></p>
    <div class="compare">
      <div class="col">
        <h3>Official v1.2</h3>
        <p class="math">${escapeHtml(encoded.official)}</p>
      </div>
      <div class="col">
        <h3>Lab version</h3>
        <p class="math">${escapeHtml(encoded.cipher)}</p>
      </div>
    </div>
    <div class="steps" style="margin-top:0.8rem">
      <section class="step">
        <h3>Lab encoding steps</h3>
        ${encoded.groups.map((parts, i) => `<p class="math">${escapeHtml(parts.map(part => part.letter).join(''))} → ${escapeHtml(encoded.joined[i])} × ${encoded.key} = ${escapeHtml(encoded.products[i])} → ${escapeHtml(encoded.encoded[i])}</p>`).join('')}
        <p class="math">Checksum digits: ${[...encoded.joined.join('')].join(weighted ? ' and ' : ' + ')}${weighted ? ' (odd places × 1, even places × 2, starting at 1)' : ''} → ${encoded.digitSum} → ${encoded.check}</p>
      </section>
      ${fixedNote}
      ${swapNote}
      ${decoded}
    </div>
    <p>If you like an experiment, it can stay an RFC until you and Nona decide to adopt it.</p>`;
}

async function copyText(text, button) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const field = document.createElement('textarea');
    field.value = text;
    document.body.appendChild(field);
    field.select();
    document.execCommand('copy');
    field.remove();
  }
  const original = button.textContent;
  button.textContent = 'Copied!';
  setTimeout(() => { button.textContent = original; }, 1600);
}

function setKey(container, value) {
  container.querySelector('input[type="hidden"]').value = String(value);
  for (const button of container.querySelectorAll('.key-btn')) {
    button.setAttribute('aria-pressed', button.dataset.key === String(value) ? 'true' : 'false');
  }
}

function switchTab(id) {
  for (const button of document.querySelectorAll('.tab')) {
    const selected = button.dataset.tab === id;
    button.setAttribute('aria-selected', selected ? 'true' : 'false');
  }
  for (const panel of document.querySelectorAll('.panel')) {
    panel.hidden = panel.id !== `panel-${id}`;
  }
  if (id === 'encode') renderEncode();
  if (id === 'decode') renderDecode();
  if (id === 'lab') renderLab();
}

function init() {
  renderDetective();
  renderEncode();

  document.querySelector('.tabs').addEventListener('click', event => {
    const button = event.target.closest('.tab');
    if (button) switchTab(button.dataset.tab);
  });

  for (const picker of document.querySelectorAll('.keys')) {
    picker.addEventListener('click', event => {
      const button = event.target.closest('.key-btn');
      if (!button) return;
      setKey(picker, button.dataset.key);
      if (picker.dataset.mode === 'encode') renderEncode();
      if (picker.dataset.mode === 'lab') renderLab();
    });
  }

  $('encode-message').addEventListener('input', renderEncode);
  $('decode-cipher').addEventListener('input', renderDecode);
  $('lab-message').addEventListener('input', renderLab);
  $('lab-cipher').addEventListener('input', renderLab);
  $('rfc001').addEventListener('change', renderLab);
  $('rfc002').addEventListener('change', renderLab);

  document.addEventListener('click', event => {
    const copy = event.target.closest('[data-copy]');
    if (copy) {
      copyText(copy.dataset.copy, copy);
      return;
    }
    if (event.target.closest('[data-decode-reset]')) {
      decodeState.picks = decodeState.picks.map(() => null);
      renderDecode();
      return;
    }
    const pick = event.target.closest('[data-decode-word]');
    if (pick) {
      const index = Number(pick.dataset.decodeWord);
      const reading = pick.dataset.reading;
      decodeState.picks[index] = decodeState.picks[index] === reading ? null : reading;
      renderDecode();
      return;
    }
    const example = event.target.closest('[data-example]');
    if (example) {
      const [message, key] = example.dataset.example.split('|');
      if (example.dataset.target === 'decode') {
        $('decode-cipher').value = message;
        switchTab('decode');
        renderDecode();
      } else if (example.dataset.target === 'lab') {
        $('lab-message').value = message;
        setKey(document.querySelector('.keys[data-mode="lab"]'), key);
        renderLab();
      } else {
        $('encode-message').value = message;
        setKey(document.querySelector('.keys[data-mode="encode"]'), key);
        switchTab('encode');
        renderEncode();
      }
      return;
    }
    const card = event.target.closest('.case');
    if (!card) return;
    const puzzle = detectiveCases().find(item => item.id === card.dataset.case);
    if (event.target.closest('[data-hint]')) {
      card.querySelector('[data-hint-box]').hidden = false;
    }
    if (event.target.closest('[data-reveal]')) {
      card.querySelector('[data-reveal-box]').hidden = false;
    }
    const choice = event.target.closest('[data-choice]');
    if (choice && puzzle) {
      for (const button of card.querySelectorAll('[data-choice]')) button.dataset.state = '';
      const feedback = card.querySelector('[data-feedback]');
      const right = choice.dataset.choice === puzzle.answer;
      choice.dataset.state = right ? 'right' : 'wrong';
      feedback.hidden = false;
      feedback.textContent = right ? 'Yes. That is it.' : 'Not quite. Try another guess, or use a hint.';
      if (right) card.querySelector('[data-reveal-box]').hidden = false;
    }
  });
}

if (typeof document !== 'undefined') {
  init();
}
