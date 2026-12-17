---
'@mdsvex/parse': minor
'mdsvex': minor
---

Two options of the parser and the runtime for a source that is not trusted, such as what a language model streams: `raw_html: false` reads an HTML tag or comment as text, and an autolink in angle brackets stays a link, and `math_syntax: false` reads a dollar as text. `render_html`, `HtmlStream`, `MarkdownStream` and `<Markdown>` take them with their other options. `compile` does not take them.
