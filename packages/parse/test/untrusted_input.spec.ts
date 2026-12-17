import { describe, expect, test } from 'vitest';

import { PFMParser, parse_markdown_svelte } from '../src/main';
import type { ParserSyntaxOptions } from '../src/main';
import { TreeBuilder } from '../src/tree_builder';
import type { NodeBuffer } from '../src/utils';

/** the kinds of a document's nodes, depth first */
function kinds(nodes: NodeBuffer, index = 0): string[] {
	const node = nodes.get_node(index);
	const out = [node.kind];
	for (const child of node.children || []) out.push(...kinds(nodes, child));
	return out;
}

function shape(nodes: NodeBuffer): string {
	return JSON.stringify(nodes.get_node(), (key, value) =>
		key === 'parent' ? undefined : value
	);
}

function fed(source: string, size: number, options: ParserSyntaxOptions) {
	const tree = new TreeBuilder(source.length);
	const parser = new PFMParser(tree, 2, options);
	parser.init();
	for (let i = 0; i < source.length; i += size)
		parser.feed(source.slice(i, i + size));
	parser.finish();
	return tree.get_buffer();
}

describe('options for a source that is not trusted', () => {
	test('raw_html off reads a tag as text and keeps an autolink, fed or whole', () => {
		const source =
			'a <b>x</b> <https://x.y> c < d\n\n<div>\nq\n</div>\n\n<!-- n -->\n';
		const options = { raw_html: false };
		const { nodes } = parse_markdown_svelte(source, options);
		const found = kinds(nodes);
		expect(found.filter((kind) => kind.includes('html'))).toEqual([]);
		expect(found).toContain('link');
		expect(kinds(parse_markdown_svelte(source).nodes)).toContain('html');
		for (const size of [1, 2, 3, 5])
			expect(shape(fed(source, size, options)), `chunks of ${size}`).toBe(
				shape(nodes)
			);
	});

	test('math_syntax off reads a dollar as text', () => {
		const source = 'a $`x`$ b\n';
		const math = (options?: ParserSyntaxOptions) => {
			const { nodes } = parse_markdown_svelte(source, options);
			return nodes.extra_at(kinds(nodes).indexOf('code_span')) === 1;
		};
		expect(math()).toBe(true);
		expect(math({ math_syntax: false })).toBe(false);
	});
});
