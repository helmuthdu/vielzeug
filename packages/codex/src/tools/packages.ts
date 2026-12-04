import type { SearchHit } from '../catalog.js';
import { CatalogError } from '../catalog.js';
import type { PackageEntry } from '../types.js';
import { EMPTY_SCHEMA, SLUG_PROPERTY, type ToolSchema } from './schema.js';
import { defineTool, type ToolDefinition } from './shared.js';

const slug = {
  additionalProperties: false,
  properties: { slug: SLUG_PROPERTY },
  required: ['slug'],
  type: 'object',
} satisfies ToolSchema;
const docs = {
  additionalProperties: false,
  properties: {
    page: {
      description: 'Documentation page, e.g. "index", "api", "components/button"',
      maxLength: 200,
      minLength: 1,
      type: 'string',
    },
    section: {
      description: 'Optional heading (or its slug) to return one section instead of the whole page',
      maxLength: 200,
      type: 'string',
    },
    slug: SLUG_PROPERTY,
  },
  required: ['slug', 'page'],
  type: 'object',
} satisfies ToolSchema;
const example = {
  additionalProperties: false,
  properties: {
    exampleId: { description: 'Example identifier', maxLength: 100, minLength: 1, type: 'string' },
    slug: SLUG_PROPERTY,
  },
  required: ['slug', 'exampleId'],
  type: 'object',
} satisfies ToolSchema;
const query = {
  additionalProperties: false,
  properties: {
    query: { description: 'Non-empty search query', maxLength: 500, minLength: 1, type: 'string' },
    slug: {
      ...SLUG_PROPERTY,
      description: 'Optional package folder name to limit results, e.g. "ripple"',
    },
  },
  required: ['query'],
  type: 'object',
} satisfies ToolSchema;
const signature = {
  additionalProperties: false,
  properties: {
    slug: {
      ...SLUG_PROPERTY,
      description:
        'Optional package folder name, e.g. "ripple". Omit to resolve the symbol across all packages (ambiguous names return the candidate slugs).',
    },
    symbol: { description: 'Exported symbol name', maxLength: 200, minLength: 1, type: 'string' },
  },
  required: ['symbol'],
  type: 'object',
} satisfies ToolSchema;

/** `get-package` output: everything discoverable about one package, without page bodies. */
function packageSummary(pkg: PackageEntry) {
  return {
    examples: pkg.examples.map(({ id, name }) => ({ id, name })),
    exports: pkg.exports.map((entry) => ({
      ...(entry.doc ? { doc: entry.doc } : {}),
      kind: entry.kind,
      name: entry.name,
    })),
    meta: pkg.meta,
    pages: Object.keys(pkg.pages)
      .sort()
      .map((page) => ({ page, title: pkg.titles[page] ?? page })),
  };
}

export const packageTools = [
  defineTool({
    description: 'List every Vielzeug package. Start here for package discovery.',
    execute: (_input, catalog) =>
      catalog.packages.map(({ meta }) => ({ description: meta.description, name: meta.name, slug: meta.slug })),
    inputSchema: EMPTY_SCHEMA,
    name: 'list-packages',
    title: 'List packages',
  }),
  defineTool({
    description: 'Read metadata for one package: docs pages, example ids, and export names.',
    execute: (input, catalog) => packageSummary(catalog.requirePackage(input.slug)),
    inputSchema: slug,
    name: 'get-package',
    title: 'Get package',
  }),
  defineTool({
    description: 'Read one documentation page as Markdown, optionally just one section of it.',
    execute: (input, catalog) => catalog.getDocs(input.slug, input.page, input.section).markdown,
    inputSchema: docs,
    name: 'get-docs',
    title: 'Get docs',
  }),
  defineTool({
    description: 'Read one runnable REPL example.',
    execute: (input, catalog) => catalog.getExample(input.slug, input.exampleId).code,
    inputSchema: example,
    name: 'get-example',
    title: 'Get example',
  }),
  defineTool({
    description:
      'Read one exported TypeScript declaration with its JSDoc. Omit slug to look the symbol up across all packages.',
    execute: (input, catalog) => {
      if (input.slug) return catalog.getExport(input.slug, input.symbol).signature;

      const matches = catalog.findExports(input.symbol);

      if (matches.length === 0)
        throw new CatalogError('NOT_FOUND', `No exported symbol "${input.symbol}" in any package. Try search.`);

      if (matches.length > 1) {
        const slugs = matches.map((match) => match.slug).join(', ');

        throw new CatalogError(
          'INVALID_ARG',
          `Symbol "${input.symbol}" exists in multiple packages (${slugs}). Pass slug to choose one.`,
        );
      }

      return matches[0].entry.signature;
    },
    inputSchema: signature,
    name: 'get-type-signature',
    title: 'Get type signature',
  }),
  defineTool({
    description:
      'Search all docs by section. Every term must match inside one section; results are ranked and located, so follow up with get-docs and the section.',
    execute: (input, catalog): readonly Omit<SearchHit, 'score'>[] => {
      const hits = catalog.search(input.query, input.slug);

      return hits.map(({ heading, page, section, slug: hitSlug, snippet }) => ({
        heading,
        page,
        section,
        slug: hitSlug,
        snippet,
      }));
    },
    inputSchema: query,
    name: 'search',
    title: 'Search docs',
  }),
] satisfies readonly ToolDefinition[];
