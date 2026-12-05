import {test} from 'node:test';
import assert from 'node:assert/strict';
import {encode, decode} from './cipher.mjs';
const vectors = [
  ['DOG',2,'2HCAD7'], ['OWL',2,'2C0DFBD4'], ['NONA',2,'2BHC0BHB7'],
  ['MOSS',3,'3CIDEEGEG0'], ['OTIS',6,'6IABEEAD7'], ['NIGHT',3,'3DDICDF01'],
  ['CANDY',7,'7BAH00IGE0'], ['CRUSH',4,'4ABGBHDGIB3'], ['HI DAD',2,'2AGH_HBH6']
];
for (const [message,key,cipher] of vectors) test(message, () => {
  assert.equal(encode(message,key),cipher);
  const result = decode(cipher);
  assert.equal(result.checksumValid,true);
  message.split(' ').forEach((word,i) => assert.ok(result.words[i].includes(word)));
});
test('checksum mismatch', () => assert.equal(decode('4ABGBHDGIB2').checksumValid,false));
test('ambiguity is explicit', () => {
  assert.equal(encode('DAD',2),encode('DN',2));
  assert.ok(decode(encode('DAD',2)).words[0].includes('DN'));
});
test('normalization and invalid input', () => {
  assert.equal(encode(' hi   dad ',2),'2AGH_HBH6');
  assert.throws(() => encode('HI!',2));
  assert.throws(() => decode('0ABC1'));
  assert.throws(() => decode('2A0'));
  assert.throws(() => decode('1I00'));
});
test('bounded candidate results', () => assert.equal(decode(encode('DAD',2),{limit:1}).truncated,true));
test('large integers remain exact', () => {
  const message = 'ZZZZZZZZZZZZZZZZZZZZ';
  const cipher = encode(message,9);
  assert.equal(decode(cipher,{limit:1}).checksumValid,true);
});
