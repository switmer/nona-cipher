# Requests for Comments

Created for discussion by Dad and Nona. No proposal changes the cipher until adopted. Keep it fun and usable with pencil and paper.

| RFC | Idea | Status |
|---|---|---|
| 001 | Remove ambiguity | Open |
| 002 | Stronger checksum | Open |
| 003 | Error correction | Experimental |
| 004 | Shorter messages | Experimental |
| 005 | Hidden keys | Open |
| 006 | Larger keys | Open |
| 007 | Spaces and punctuation | Spaces adopted in v1.2; punctuation open |
| 008 | Alternative number systems | Experimental |

## RFC-001: Remove ambiguity
DAD and DN both become 414. Try fixed-width values 01–26 (restore a lost leading zero after division), or use A=10 through Z=35 to avoid leading zeros entirely. Longer messages, but unique letter boundaries.

## RFC-002: Stronger checksum
Swapping digits leaves the sum unchanged. Try weighting alternating positions by 1 and 2 before summing. More work, but some swaps become detectable.

## RFC-003: Error correction
Can a second check number help locate and repair one incorrect digit? Extra clues cost extra characters; they do not necessarily guarantee correction.

## RFC-004: Shorter messages
Try a larger output alphabet or shorthand for repeating letters (for instance, six As as 6A). A larger base can improve representation efficiency; exploiting repetition is compression. Define an unambiguous format before using shorthand.

## RFC-005: Hidden keys
Agree on a key beforehand instead of including it in the cipher. This makes a puzzle harder, not secure.

## RFC-006: Larger keys
Try multiple-digit keys with a delimiter, for example `12:PAYLOAD:CHECKSUM`. This is a different format from v1.2.

## RFC-007: Spaces and punctuation
Spaces are supported in v1.2: encode each word separately and join with underscores. Numerical zeros stay 0. Punctuation is still open.

## RFC-008: Alternative number systems
Experiment with binary, ternary, octal, base 12 or hex. Changing a number's representation does not make the cipher secure.
