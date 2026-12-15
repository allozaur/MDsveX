import type { NodeBuffer, ErrorCollector } from './utils.js';
import type { DirectiveTable, ParsePlugin } from './plugin_types.js';

/** syntax choices the parser reads, every one off by default */
export interface SyntaxOptions {
	/**
	 * a paragraph of only images and whitespace gets no paragraph node, the
	 * images are children of what held it, an image counts as a tag does in a
	 * paragraph of tags and may sit in a link that holds nothing else
	 *
	 * @example
	 * ![a chart](/chart.png)
	 */
	unwrap_images?: boolean;
}

/** the markdown a document is written in */
export type MarkdownFlavor = 'pfm' | 'gfm';

/** the options of the parser itself, a compiled file reads SyntaxOptions only */
export interface ParserSyntaxOptions extends SyntaxOptions {
	/**
	 * `'pfm'`, the default, reads Penguin-Flavoured Markdown
	 *
	 * `'gfm'` reads text that was written as GitHub Flavored Markdown, such as
	 * what a language model writes: `*a*` and `_a_` are emphasis, `**a**` and
	 * `__a__` are strong, an asterisk may open and close inside a word, `$x$`
	 * and a block between two lines of `$$` are math, three tildes open a
	 * fence, a reference is a link only after its definition, and `^`, a
	 * single `~`, braces, a `|` beside a mark and `:name[text]` are text
	 *
	 * @example
	 * **Note:** $2^{10}$ is ~1000, see {docs}
	 */
	flavor?: MarkdownFlavor;
	/** `false` reads an HTML tag or comment as text, for a source that is not trusted, an autolink in angle brackets stays a link */
	raw_html?: boolean;
	/** `false` reads a dollar as text, so no math is made */
	math_syntax?: boolean;
}

/** options for controlling the markdown parser. */
export interface ParseOptions extends ParserSyntaxOptions {
	token_capacity?: number;
	error_capacity?: number;

	/** column width of a tab character (default: 2). */
	tab_size?: number;

	/** parse plugins that hook into tree construction. */
	plugins?: ParsePlugin[];

	/**
	 * handlers bound to directive names, a later table replaces the entry an
	 * earlier one has for a name, read once per array, a table can come with
	 * the name of its plugin, as { name, directives }
	 */
	directive_handlers?: DirectiveTable[];

	/** the path of the document, plugin handlers read it as ctx.filename */
	filename?: string;

	/**
	 * parses the frontmatter for plugin handlers, called once with the text
	 * between the fences and the filename when a handler first reads
	 * ctx.frontmatter
	 */
	frontmatter?: (
		text: string,
		file: { filename: string | undefined }
	) => Record<string, unknown> | undefined;
}

/** structured output produced by the markdown parser. */
export interface ParseResult {
	root: number;
	tokens: NodeBuffer;
	errors: ErrorCollector;
}

/** aggregate state that flows through the tokenizer. */
export interface ParseContext {
	source: string;
	length: number;
	tokens: NodeBuffer;
	errors: ErrorCollector;
	root: number;
}
