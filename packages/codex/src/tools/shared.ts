import type { Catalog } from '../catalog.js';
import type { InferArgs, ToolSchema } from './schema.js';

export interface ToolDefinition {
  description: string;
  execute: (args: Record<string, string>, catalog: Catalog) => unknown;
  inputSchema: ToolSchema;
  name: string;
  title: string;
}

/** Registers one MCP tool with a typed execute handler; {@link registerTools} runs {@link parseArgs} first. */
export function defineTool<S extends ToolSchema>(def: {
  description: string;
  execute: (input: InferArgs<S>, catalog: Catalog) => unknown;
  inputSchema: S;
  name: string;
  title: string;
}): ToolDefinition {
  return {
    description: def.description,
    execute: (args, catalog) => def.execute(args as InferArgs<S>, catalog),
    inputSchema: def.inputSchema,
    name: def.name,
    title: def.title,
  };
}
