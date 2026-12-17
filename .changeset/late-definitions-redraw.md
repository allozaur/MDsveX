---
'@mdsvex/parse': patch
'mdsvex': patch
---

A stream draws a block again when the definition of a reference in it comes after the block was drawn. Before, `HtmlStream` and `<Markdown>` kept such a link with no `href`. The parser gives the filled references with `take_filled_references()`.
