import { describe, expect, test } from 'vitest';

import { PFMParser, parse_markdown_svelte } from '../src/main';
import { TreeBuilder } from '../src/tree_builder';
import type { NodeBuffer } from '../src/utils';

/** a node on one line, text as a quoted string, code and math as their value, a fence with its info in brackets */
function shape(nodes: NodeBuffer, source: string, index: number): string {
	const node = nodes.get_node(index);
	const value = () =>
		JSON.stringify(source.slice(node.value[0], node.value[1]));
	if (node.kind === 'text') return value();
	if (node.kind === 'code_span') {
		return `${nodes.extra_at(index) === 1 ? 'math' : 'code_span'}(${value()})`;
	}
	if (node.kind === 'code_fence') {
		const meta = node.metadata ?? {};
		const info =
			meta.info ??
			source.slice(meta.info_start as number, meta.info_end as number);
		return `code_fence[${info}](${value()})`;
	}
	const children = (node.children || []).map((child) =>
		shape(nodes, source, child)
	);
	return `${node.kind}(${children.join(' ')})`;
}

/** the blocks of a document on one line, text as quoted strings */
function blocks(nodes: NodeBuffer, source: string): string {
	return nodes
		.get_node()
		.children.map((child) => shape(nodes, source, child))
		.filter((block) => block !== 'line_break()')
		.join(' ');
}

function gfm(input: string): string {
	const source = input + '\n';
	return blocks(parse_markdown_svelte(source, { flavor: 'gfm' }).nodes, source);
}

function pfm(input: string): string {
	const source = input + '\n';
	return blocks(parse_markdown_svelte(source).nodes, source);
}

function fed(input: string, size: number): string {
	const source = input + '\n';
	const tree = new TreeBuilder(source.length);
	const parser = new PFMParser(tree, 2, { flavor: 'gfm' });
	parser.init();
	for (let i = 0; i < source.length; i += size) {
		parser.feed(source.slice(i, i + size));
	}
	parser.finish();
	return blocks(tree.get_buffer(), source);
}

const CASES: [string, string][] = [
	// emphasis and strong
	['*a*', 'paragraph(emphasis("a"))'],
	['_a_', 'paragraph(emphasis("a"))'],
	['**a**', 'paragraph(strong_emphasis("a"))'],
	['__a__', 'paragraph(strong_emphasis("a"))'],
	['***a***', 'paragraph(strong_emphasis(emphasis("a")))'],
	['****a****', 'paragraph(strong_emphasis(strong_emphasis("a")))'],
	['**a *b* c**', 'paragraph(strong_emphasis("a " emphasis("b") " c"))'],
	['*a **b** c*', 'paragraph(emphasis("a " strong_emphasis("b") " c"))'],
	[
		'**a __b__ c**',
		'paragraph(strong_emphasis("a " strong_emphasis("b") " c"))',
	],
	['**Note:** text', 'paragraph(strong_emphasis("Note:") " text")'],
	['**Note:**text', 'paragraph(strong_emphasis("Note:") "text")'],
	['**重要：**文字', 'paragraph(strong_emphasis("重要：") "文字")'],
	['a ** b ** c', 'paragraph("a " "** b " "** c")'],
	[
		'**[a](b)** *[c](d)*',
		'paragraph(strong_emphasis(link("a")) " " emphasis(link("c")))',
	],
	[
		'x **a\nb** y',
		'paragraph("x " strong_emphasis("a" soft_break() "b") " y")',
	],
	// an asterisk inside a word
	['5**x**y', 'paragraph("5" strong_emphasis("x") "y")'],
	['a*b*c', 'paragraph("a" emphasis("b") "c")'],
	['**a**b **c**', 'paragraph(strong_emphasis("a") "b " strong_emphasis("c"))'],
	// an underscore is not a mark inside a word
	[
		'snake_case_name __init__',
		'paragraph("snake" "_case" "_name " strong_emphasis("init"))',
	],
	['a__b__c', 'paragraph("a" "__b" "__c")'],
	// marks that open nothing stay text
	['2*3', 'paragraph("2" "*3")'],
	['a * b', 'paragraph("a " "* b")'],
	['** a **', 'paragraph("** a " "**")'],
	['**a', 'paragraph("**a")'],
	['*a', 'paragraph("*a")'],
	['**a\n\nb**', 'paragraph("**a") paragraph("b" "**")'],
	// strikethrough is as in pfm, one tilde is text
	['~~gone~~', 'paragraph(strikethrough("gone"))'],
	['**a ~~b~~ c**', 'paragraph(strong_emphasis("a " strikethrough("b") " c"))'],
	['**a~~ b**', 'paragraph(strong_emphasis("a" "~" "~ b"))'],
	['~5 and ~10', 'paragraph("~5 and " "~10")'],
	['H~2~O', 'paragraph("H" "~2" "~O")'],
	// no superscript, expression, directive or intraword marker
	['2^n and O(n^2)', 'paragraph("2" "^n and O(n" "^2)")'],
	['a {b} c', 'paragraph("a " "{b} c")'],
	[
		'{#if x}\ny\n{/if}',
		'paragraph("{#if x}" soft_break() "y" soft_break() "{/if}")',
	],
	['Foo::bar and :name[x]', 'paragraph("Foo:" ":bar and " ":name" "[x" "]")'],
	['::note[x]', 'paragraph(":" ":note" "[x" "]")'],
	[
		':::tip\nx\n:::',
		'paragraph("::" ":tip" soft_break() "x" soft_break() ":::")',
	],
	['fan|_tas_|tic', 'paragraph("fan" "|" emphasis("tas") "|tic")'],
	// code and escapes are as in pfm
	['`*a*` \\*b\\*', 'paragraph(code_span("*a*") " " "*b" "*")'],
	// inline math between dollars, a price is text
	['a $x^2$ b', 'paragraph("a " math("x^2") " b")'],
	['$a$ and $b$', 'paragraph(math("a") " and " math("b"))'],
	['$$ x_1 + y $$ inline', 'paragraph(math("x_1 + y") " inline")'],
	[
		'**$x$** and # $y$',
		'paragraph(strong_emphasis(math("x")) " and # " math("y"))',
	],
	['costs $5 and $10 today', 'paragraph("costs $5 and $10 today")'],
	['a $ x $ b', 'paragraph("a $ x $ b")'],
	['\\$5 and $y$', 'paragraph("$5 and " math("y"))'],
	['a $x\ny$ b', 'paragraph("a $x" soft_break() "y$ b")'],
	['`$x$`', 'paragraph(code_span("$x$"))'],
	// a block of math between two lines of dollars
	['$$\n\\int_0^1 x\n$$', 'code_fence[math]("\\\\int_0^1 x")'],
	[
		'text\n$$\na = b\n$$\nmore',
		'paragraph("text") code_fence[math]("a = b") paragraph("more")',
	],
	['$$x$$\n$$\ny\n$$', 'paragraph(math("x")) code_fence[math]("y")'],
	['$$\nopen', 'code_fence[math]("open\\n")'],
	// the formula may start or end on the line of its dollars
	[
		'a\n\n$$ x = y\n+ z\n$$\n\nb',
		'paragraph("a") code_fence[math]("x = y\\n+ z") paragraph("b")',
	],
	['$$\nx = y\n+ z $$\n\nb', 'code_fence[math]("x = y\\n+ z") paragraph("b")'],
	['$$ x = y\n+ z $$', 'code_fence[math]("x = y\\n+ z")'],
	['$$\n\\text{cost \\$5}\n$$', 'code_fence[math]("\\\\text{cost \\\\$5}")'],
	['$$\n$$\nafter', 'code_fence[math]("") paragraph("after")'],
	// a fence of tildes
	['~~~js\nlet x = 1;\n~~~', 'code_fence[js]("let x = 1;")'],
	['~~~\n```\ncode\n```\n~~~', 'code_fence[]("```\\ncode\\n```")'],
	['~~~~\na\n~~~\nb\n~~~~', 'code_fence[]("a\\n~~~\\nb")'],
	['p\n~~~\nx\n~~~', 'paragraph("p") code_fence[]("x")'],
	['```js\na ~~~ $$\n```', 'code_fence[js]("a ~~~ $$")'],
	['~~strike~~ and ~~~', 'paragraph(strikethrough("strike") " and " "~~~")'],
	// a reference waits for its definition, which may come after it
	['m[0][1] and [1][2]', 'paragraph("m" link("0") " and " link("1"))'],
	[
		'[b]: /u\n\n[a][b] [b][]',
		'definition() paragraph(link("a") " " link("b"))',
	],
	[
		'[a][b] ![i][b]\n\n[b]: /u',
		'paragraph(link("a") " " "![i" "]" "[b" "]") definition()',
	],
	// an amount of money ends the wait for a closing dollar
	[
		'costs $5 and then $x$ more',
		'paragraph("costs $5 and then " math("x") " more")',
	],
	[
		'$2 + 2 = 4$ and $1,000.50 each',
		'paragraph(math("2 + 2 = 4") " and $1,000.50 each")',
	],
	// in other blocks
	['# **h** *i*', 'heading(strong_emphasis("h") " " emphasis("i"))'],
	[
		'> **q** *r*',
		'block_quote(paragraph(strong_emphasis("q") " " emphasis("r")))',
	],
	[
		'- **a** b\n- *c*',
		'list(list_item(strong_emphasis("a") " b") list_item(emphasis("c")))',
	],
	[
		'* **a** b\n* *c*',
		'list(list_item(strong_emphasis("a") " b") list_item(emphasis("c")))',
	],
	[
		'| **a** | *b* |\n|---|---|\n| __c__ | _d_ |',
		'table(table_header(table_cell(strong_emphasis("a")) table_cell(emphasis("b"))) table_row(table_cell(strong_emphasis("c")) table_cell(emphasis("d"))))',
	],
	['<b>**a**</b>', 'html(strong_emphasis("a"))'],
];

describe('the gfm flavor', () => {
	describe('reads the marks as gfm does', () => {
		for (const [input, expected] of CASES) {
			test(JSON.stringify(input), () => {
				expect(gfm(input)).toBe(expected);
			});
		}
	});

	describe('feed matches batch', () => {
		for (const [input] of CASES) {
			for (const size of [1, 2, 3, 5]) {
				test(`${JSON.stringify(input)} in chunks of ${size}`, () => {
					expect(fed(input, size)).toBe(gfm(input));
				});
			}
		}
	});

	test('a document of every case, fed in every chunk size up to 16', () => {
		const input = CASES.map(([source]) => source).join('\n\n');
		const expected = gfm(input);
		for (let size = 1; size <= 16; size++) {
			expect(fed(input, size)).toBe(expected);
		}
	});

	test('raw_html off reads a tag as text and keeps an autolink, fed or whole', () => {
		const source =
			'a <b>x</b> <https://x.y> c < d\n\n<div>\nq\n</div>\n\n<!-- n -->\n';
		const options = { flavor: 'gfm', raw_html: false } as const;
		const { nodes } = parse_markdown_svelte(source, options);
		const whole = blocks(nodes, source);
		expect(whole).not.toContain('html');
		expect(whole).toContain('link("https://x.y")');
		for (const size of [1, 2, 3, 5]) {
			const tree = new TreeBuilder(source.length);
			const parser = new PFMParser(tree, 2, options);
			parser.init();
			for (let i = 0; i < source.length; i += size)
				parser.feed(source.slice(i, i + size));
			parser.finish();
			expect(blocks(tree.get_buffer(), source), `chunks of ${size}`).toBe(
				whole
			);
		}
	});

	test('math_syntax off reads a dollar as text', () => {
		const source = 'a $x$ b\n\n$$\ny\n$$\n';
		const { nodes } = parse_markdown_svelte(source, {
			flavor: 'gfm',
			math_syntax: false,
		});
		const whole = blocks(nodes, source);
		expect(whole).not.toContain('math');
		expect(whole).not.toContain('code_fence');
	});

	test('pfm by default, and again for the next document', () => {
		expect(pfm('*a* **b** x^2^ {c}')).toBe(
			'paragraph(strong_emphasis("a") " " strong_emphasis(strong_emphasis("b")) " x" superscript("2") " " mustache())'
		);
		const tree = new TreeBuilder(32);
		const parser = new PFMParser(tree, 2, { flavor: 'gfm' });
		parser.set_options();
		parser.init();
		parser.feed('*a*\n');
		parser.finish();
		expect(blocks(tree.get_buffer(), '*a*\n')).toBe(
			'paragraph(strong_emphasis("a"))'
		);
	});
});
