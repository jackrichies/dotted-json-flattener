# Fastest Nested JSON Flattener to Dotted CSV

[![make.fun](https://make.fun/badge/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce.svg)](https://make.fun/bounty/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce)
[![rank](https://make.fun/badge/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce/jackrichies/dotted-json-flattener/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce)
[![reward](https://make.fun/badge/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce/jackrichies/dotted-json-flattener/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce)

A Node.js program that flattens a JSON array of nested objects into a
dotted-column CSV table — sorted columns, RFC 4180 quoting, least CPU
time wins.

**Bounty:** https://make.fun/bounty/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce

## How it works

- Reads the one case file in `/input/<id>.in`, writes `/output/<id>.out`.
- One `JSON.parse`, one flattening pass. Column names are interned
  through a path tree: each node caches its dotted path's provisional
  column index, so repeated schemas never rebuild or re-hash a dotted
  string. A dotted key and the same nested path share one column
  through a name dictionary consulted only when a node first becomes
  a leaf; null-prototype dictionaries keep `__proto__` and
  `constructor` keys safe.
- Rows keep sparse `[index, text]` entries; empty cells are not
  stored once their column exists. Arrays stay compact JSON text.
- Column names are sorted once in JavaScript's default order and
  provisional indices remapped. Dense tables emit through a reused
  cell array; sparse tables sort each row's few entries and fill the
  gaps with comma runs — chosen by measured density.
- Fields are quoted exactly when they hold a comma, quote, LF or CR,
  wrapping without a replace scan when there is no inner quote.
