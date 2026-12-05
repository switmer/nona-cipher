# Nona Cipher v1.2

Creators: Dad and Nona. December 2026.

## Rules

1. Turn letters into numbers: A = 1, B = 2, … Z = 26.
2. Join the numbers in each word.
3. Multiply each word by the same key (1–9).
4. Turn each resulting digit 1–9 into A–I. Zero stays 0.
5. Put an underscore between words.
6. Put the key at the beginning and the checksum at the end.

Checksum: add all the individual digits from step 2 across every word and keep the last digit of the sum (modulo 10).

## Format

`[KEY][PAYLOAD][CHECKSUM]`

A key is one digit from 1 to 9. A payload consists of one or more nonempty encoded words separated by single underscores. An encoded word begins with A–I and contains only A–I or 0. The checksum is one digit from 0 to 9. Canonical output is uppercase. The reference encoder accepts ASCII letters and whitespace, folds case, trims and collapses whitespace, and rejects punctuation rather than silently discarding it. Case and original whitespace are not preserved.

## Decoding

Read the first and last digits, split the payload on underscores, convert A–I to digits 1–9, and divide each word by the key. Each result must be a whole number. Add the digits of every quotient and compare the last digit of that sum to the checksum. Split each quotient into one- or two-digit values between 1 and 26, without leading zeros. Convert each value into its corresponding letter. If no split exists, the message is invalid. If multiple splits exist, the receiver must use context to choose; the checksum cannot distinguish them.

Example: `2AGH_HBH6` gives 178 ÷ 2 = 89 and 828 ÷ 2 = 414. The digit sum is 26, so the checksum is 6. One reading is HI DAD.

## Test vectors

| Message | Key | Cipher |
|---|---:|---|
| DOG | 2 | `2HCAD7` |
| OWL | 2 | `2C0DFBD4` |
| NONA | 2 | `2BHC0BHB7` |
| MOSS | 3 | `3CIDEEGEG0` |
| OTIS | 6 | `6IABEEAD7` |
| NIGHT | 3 | `3DDICDF01` |
| CANDY | 7 | `7BAH00IGE0` |
| CRUSH | 4 | `4ABGBHDGIB3` |
| HI DAD | 2 | `2AGH_HBH6` |

## Limitations

DAD and DN both become 414. The digit-sum checksum misses some mistakes, including digit swaps. It does not guarantee integrity or authenticity. This is not secure encryption. The embedded key is public.

## History

- v1.0: alphabet positions, arithmetic, digit substitution, embedded key.
- v1.1: appended checksum.
- v1.2: each word is encoded separately, underscores mark spaces, numerical zeros stay 0. Earlier payloads used underscores for zero and are not automatically distinguishable from v1.2.

RFCs are optional ideas, not part of the specification until adopted.
