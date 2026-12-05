import {test} from 'node:test';
import assert from 'node:assert/strict';
import {encode, decode} from './cipher.mjs';
import {countReadings, formatCount, buildSentence} from './playground.mjs';

// The old Decode UI stopped assembling sentences once it hit 24 combinations,
// and then broke out of the word loop. That produced partial sentences.
function oldAssembleReadings(words, cap = 24) {
  let messages = [''];
  let capped = false;
  for (const options of words) {
    const next = [];
    for (const prefix of messages) {
      for (const word of options) {
        next.push(prefix ? `${prefix} ${word}` : word);
        if (next.length >= cap) {
          capped = true;
          break;
        }
      }
      if (capped) break;
    }
    messages = next;
    if (capped) break;
  }
  return {messages, capped};
}

const CUTE_WORDS = [
  ['DAE', 'DO'],
  ['BEAEBA', 'BEAEU', 'BEOBA', 'BEOU', 'YAEBA', 'YAEU', 'YOBA', 'YOU'],
  ['THIADAA', 'THIADK', 'THINAA', 'THINK'],
  ['CATAI', 'CATS'],
  ['AAHE', 'ARE', 'KHE'],
  ['CBATE', 'CUTE']
];

test('countReadings is 768 for 2 × 8 × 4 × 2 × 3 × 2 options', () => {
  assert.equal(CUTE_WORDS.map(list => list.length).join('×'), '2×8×4×2×3×2');
  assert.equal(countReadings(CUTE_WORDS), 768n);
  assert.equal(formatCount(countReadings(CUTE_WORDS)), '768');
});

test('every complete sentence has exactly one reading per word', () => {
  const intended = ['DO', 'YOU', 'THINK', 'CATS', 'ARE', 'CUTE'];
  intended.forEach((word, i) => assert.ok(CUTE_WORDS[i].includes(word)));
  const sentence = buildSentence(intended);
  const tokens = sentence.split(' ');
  assert.equal(tokens.length, CUTE_WORDS.length);
  tokens.forEach((token, i) => assert.ok(CUTE_WORDS[i].includes(token)));
  assert.equal(sentence, 'DO YOU THINK CATS ARE CUTE');
});

test('unsolved words still reserve a slot, so a message is never cut short', () => {
  const partial = ['DO', null, 'THINK', null, null, 'CUTE'];
  const tokens = buildSentence(partial).split(' ');
  assert.equal(tokens.length, 6);
  assert.deepEqual(tokens, ['DO', '____', 'THINK', '____', '____', 'CUTE']);
});

test('the old capped list would have failed the complete-sentence check', () => {
  const assembled = oldAssembleReadings(CUTE_WORDS, 24);
  assert.equal(assembled.capped, true);
  assert.equal(assembled.messages.length, 24);
  const incomplete = assembled.messages.filter(text => text.split(' ').length !== CUTE_WORDS.length);
  assert.ok(incomplete.length > 0, 'old assembler should have emitted cut-off sentences');
  for (const text of incomplete) {
    assert.ok(text.split(' ').length < CUTE_WORDS.length);
  }
});

test('DO YOU THINK CATS ARE CUTE decodes to those 768 readings', () => {
  const cipher = encode('DO YOU THINK CATS ARE CUTE', 2);
  assert.equal(cipher, '2HC0_E0C0DB_DAGHBHBB_FBD0CH_BCG0_FDBDA06');
  const result = decode(cipher);
  assert.equal(result.checksumValid, true);
  assert.deepEqual(result.words.map(list => list.length), [2, 8, 4, 2, 3, 2]);
  assert.equal(countReadings(result.words), 768n);
  'DO YOU THINK CATS ARE CUTE'.split(' ').forEach((word, i) => {
    assert.ok(result.words[i].includes(word));
  });
});

test('2BG09 has the two readings ACE and ME', () => {
  const result = decode('2BG09');
  assert.equal(result.checksumValid, true);
  assert.deepEqual([...result.words[0]].sort(), ['ACE', 'ME']);
  assert.equal(countReadings(result.words), 2n);
});

test('formatCount groups large BigInt products with commas', () => {
  const words = Array.from({length: 10}, () => Array(100).fill('A'));
  const total = countReadings(words);
  assert.equal(total, 100n ** 10n);
  assert.equal(formatCount(total), '100,000,000,000,000,000,000');
});
