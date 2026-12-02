/**
 * @author NetFeez <netfeez.dev@gmail.com>.
 * @description Schema definitions for resolver steps: glob, resolution mode and optional aliases.
 * @license Apache-2.0
 */
import Schema from '@netfeez/schema';
import { Target } from './Resolver.js';

export const ResolveOptions = new Schema({
    type: 'object',
    required: true,
    keys: {
        glob: {
            type: 'string',
            required: true,
            description: 'Glob pattern matching the files whose import specifiers are rewritten.'
        },
        mode: {
            type: 'string',
            enum: ['local', 'cdn', 'absolute'],
            default: 'local',
            description: 'Resolution mode of the rewritten specifiers: local paths relative to the file, CDN targets, or absolute paths from the project root. Defaults to "local".'
        },
        resolver: {
            type: 'object',
            additional: Target.definition,
            description: 'Aliases used by this step instead of the ones the pipeline inherits. Omitted or empty, the inherited resolver is used.'
        }
    },
    description: 'Rewrites the import specifiers of the files matched by a glob according to the resolver.'
});
export type ResolveOptions = typeof ResolveOptions.infer;
export namespace ResolveOptions {}
export default ResolveOptions;
