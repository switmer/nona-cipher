# The Nona Cipher

**Created by Dad and Nona.**

A pencil-and-paper cipher for secret messages, multiplication, division, and checking your math. Open source under the MIT License.

## Playground

[Open the playground](https://switmer.github.io/nona-cipher/) to encode and decode messages, hunt for mistakes in Detective mode, and try experimental rules in the Lab.

## Try it

Encode `HI DAD` with key `2`:

1. A = 1 through Z = 26: `HI` becomes `89`; `DAD` becomes `414`.
2. Multiply each word by 2: `178` and `828`.
3. Replace digits 1–9 with A–I; leave 0 as 0. Separate words with `_`: `AGH_HBH`.
4. Add the original digits: 8 + 9 + 4 + 1 + 4 = 26. Keep the last digit, 6.
5. Put the key first and checksum last: **`2AGH_HBH6`**.

To decode, reverse the steps and check the checksum. Some words have multiple possible readings; that is part of the puzzle.

- [Specification v1.2](SPEC.md)
- [Proposals and experiments (RFCs)](RFC.md)
- [Reference implementation](cipher.mjs)
- [Tests](cipher.test.mjs)
- [MIT License](LICENSE)

Run the tests with Node.js 18 or later: `node --test cipher.test.mjs`.

This is a recreational cipher, not secure encryption. The key is visible and the checksum is not authentication. Keep real passwords and private information out of it.
