---
'@mdsvex/parse': minor
'mdsvex': minor
---

A `flavor` option, `'pfm'` by default, takes `'gfm'` for text that was written as GitHub Flavored Markdown, such as what a language model streams. With it `*a*` and `_a_` are emphasis, `**a**` and `__a__` are strong, an asterisk may open and close inside a word (`5**x**y`), `$x$` and a block between two lines of `$$` are math, three tildes open a code fence, a reference with no definition yet is an `<a>` with no `href` that holds what was written in `data-reference`, and a stream draws its block again when the definition comes, and `^`, a single `~`, braces, a `|` beside a mark and `:name[text]` are text. The parser takes it as a syntax option, and `render_html`, `HtmlStream`, `MarkdownStream` and `<Markdown>` take it with their other options. `compile` does not take it, and the other blocks are those of PFM. Two more options of the parser and the runtime: `raw_html: false` reads an HTML tag as text, and `math_syntax: false` reads a dollar as text.
