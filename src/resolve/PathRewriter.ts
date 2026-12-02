/**
 * @author NetFeez <netfeez.dev@gmail.com>.
 * @description Rewrites import statements in file content using compiled aliases.
 * @license Apache-2.0
 */
import PATH from "node:path";

import AliasCompiler from "./AliasCompiler.js";

export class PathRewriter {
    /**
     * Matches the specifier of a static `from '...'`, a side-effect `import '...'` or a dynamic
     * `import('...')`. The prefix keeps the keyword and the opening quote, so the replacement only
     * touches the module path.
     */
    public static readonly IMPORT_REGEX = /((?:\bfrom\b|\bimport\b)\s*\(?\s*['"])([^'"]+)(['"])/g;

    constructor(
        private readonly aliases: AliasCompiler.CompiledAlias[],
        private readonly projectRoot: string = process.cwd()
    ) {}
    /**
     * Rewrites import paths in the given content based on the configured aliases.
     * It detects import statements and replaces alias paths with their resolved targets.
     * @param content - The file content to rewrite.
     * @param filePath - The path of the file being processed (used for relative path calculations).
     * @param mode - The resolution mode ('local', 'cdn' or 'absolute') to determine which target to use.
     * @returns The rewritten content with resolved import paths.
     * @throws { Error } When an alias resolves outside of the project root in absolute mode.
     */
    public rewrite(content: string, filePath: string, mode: PathRewriter.Mode): string {
        return content.replace(PathRewriter.IMPORT_REGEX, (match, prefix, modulePath, suffix) => {
            const aliasCfg = this.aliases.find(c => c.isWildcard ? modulePath.startsWith(`${c.alias}/`) : modulePath === c.alias);

            if (!aliasCfg) return match;

            const isCDN = mode === 'cdn' && aliasCfg.targets.cdn;
            const baseTarget = isCDN ? aliasCfg.targets.cdn! : aliasCfg.targets.local;
            const subPath = aliasCfg.isWildcard ? modulePath.substring(aliasCfg.alias.length + 1) : '';

            let resolvedPath: string;
            if (aliasCfg.isWildcard) {
                resolvedPath = isCDN 
                    ? `${baseTarget.replace(/\/$/, '')}/${subPath}`
                    : PATH.join(baseTarget, subPath);
            } else {
                resolvedPath = baseTarget;
            }

            if (isCDN) return `${prefix}${resolvedPath}${suffix}`;
            if (mode === 'absolute') {
                const url = aliasCfg.targets.url;
                if (url) return `${prefix}${PathRewriter.served(url, subPath)}${suffix}`;
                return `${prefix}${PathRewriter.absolute(resolvedPath, this.projectRoot, aliasCfg.alias)}${suffix}`;
            }

            const currentFileDir = PATH.dirname(filePath);
            const relative = PATH.relative(currentFileDir, resolvedPath);
            const relativeTarget = relative.startsWith('.') ? relative : `./${relative}`;

            return `${prefix}${PathRewriter.posix(relativeTarget)}${suffix}`;
        });
    }
    /**
     * The specifier of an import, which is never a file system path: the separator it is written with
     * is the one of the module system, not the one of the machine that wrote it.
     * @param target - The target of the import, as the file system spells it.
     * @returns The target written with the separator an import is written with.
     **/
    protected static posix(target: string): string {
        return target.split(PATH.sep).join('/');
    }
    /**
     * The URL path a target is served at, built from the one the alias declares and the subpath of a
     * wildcard import.
     * @param base - The URL path the alias is served at, such as `/deps`.
     * @param subPath - The part of a wildcard import after the alias, empty for a plain alias.
     * @returns The URL path of the imported module.
     *
     * @remarks The declared URL is the one the server mounts, which is not necessarily the tree the
     * file lives in: a folder can be built at `client/lib` and served at `/deps`.
     */
    protected static served(base: string, subPath: string): string {
        const root = base.length > 1 ? base.replace(/\/+$/, '') : base;
        if (subPath.length === 0) return root;
        return root === '/' ? `/${subPath}` : `${root}/${subPath}`;
    }
    /**
     * The target of an alias written as an absolute URL path, from the root of the project.
     * @param target - The absolute target of the alias.
     * @param projectRoot - The root that is served as the root of the module system.
     * @param alias - The alias being rewritten, used to explain a target outside of the root.
     * @returns The target written as an absolute URL path.
     * @throws { Error } When the target resolves outside of the project root.
     *
     * @remarks An absolute mode is what a file served from the root needs, such as a service worker:
     * a path relative to the file is resolved against the URL of the file, not against the tree the
     * file was built in, so a relative specifier would point at the wrong place.
     */
    protected static absolute(target: string, projectRoot: string, alias: string): string {
        const relative = PATH.relative(projectRoot, target);
        if (relative.startsWith('..') || PATH.isAbsolute(relative)) {
            throw new Error(`Alias "${alias}" resolves outside of the project root in absolute mode: ${target}`);
        }

        const path = PathRewriter.posix(relative);
        return path.length === 0 ? '/' : `/${path}`;
    }
}
export namespace PathRewriter {
    /** The modes an import specifier can be rewritten in. */
    export type Mode = 'local' | 'cdn' | 'absolute';
}
export default PathRewriter;
