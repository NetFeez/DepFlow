/**
 * @author NetFeez <netfeez.dev@gmail.com>.
 * @description Structural tests for the import path rewriting against compiled aliases.
 * @license Apache-2.0
 */
import TestSuite from '@TestSuite/TestSuite.js';
import { Path } from '@netfeez/common-node';

import PathRewriter from '../src/resolve/PathRewriter.js';
import AliasCompiler from '../src/resolve/AliasCompiler.js';
import schema from '../src/schema/schema.js';

const suite = new TestSuite('path rewriter');
const projectRoot = Path.resolve('test-project');

/**
 * Rewrites a source snippet using the test project aliases.
 * @param content - The file content to rewrite.
 * @param filePath - The path of the file being processed.
 * @param mode - The target resolution mode.
 * @param resolver - The resolver mapping to compile into aliases.
 * @param root - The project root the aliases are resolved against.
 * @returns The rewritten content.
 **/
function rewrite(
    content: string,
    filePath: string,
    mode: 'local' | 'cdn' | 'absolute' = 'local',
    resolver: schema.Resolver = {
        '@utils': 'src/utils',
        'components/*': 'packages/components',
        '@cdn': { local: 'src/cdn', type: 'src/cdn.d.ts', cdn: 'https://cdn.example/lib' }
    },
    root: string = projectRoot
): string {
    const config = schema.Config.process({ resolver });
    const aliases = new AliasCompiler(root).compile(config);
    return new PathRewriter(aliases, root).rewrite(content, filePath, mode);
}

/**
 * Normalizes path separators for portable comparisons.
 * @param value - The path to normalize.
 * @returns The path written with forward slashes.
 **/
function normalized(value: string): string { return value.replace(/\\/g, '/'); }

suite.add('leaves non-alias imports untouched', (context) => {
    const content = "import x from 'plain/pkg';";
    context.expect(rewrite(content, Path.join(projectRoot, 'src', 'main.ts'))).equals(content);
    context.done();
});

suite.add('rewrites an exact alias to a relative local path', (context) => {
    const out = rewrite("import x from '@utils';", Path.join(projectRoot, 'src', 'main.ts'));
    context.expect(normalized(out)).equals("import x from './utils';");
    context.done();
});

suite.add('computes parent-relative paths across directories', (context) => {
    const out = rewrite("import x from '@utils';", Path.join(projectRoot, 'lib', 'main.ts'));
    context.expect(normalized(out)).equals("import x from '../src/utils';");
    context.done();
});

suite.add('uses the cdn target in cdn mode', (context) => {
    const out = rewrite("import x from '@cdn';", Path.join(projectRoot, 'src', 'main.ts'), 'cdn');
    context.expect(normalized(out)).equals("import x from 'https://cdn.example/lib';");
    context.done();
});

suite.add('appends the wildcard subpath in local mode', (context) => {
    const out = rewrite("import x from 'components/Button';", Path.join(projectRoot, 'src', 'main.ts'));
    context.expect(normalized(out)).equals("import x from '../packages/components/Button';");
    context.done();
});

suite.add('appends the wildcard subpath in cdn mode', (context) => {
    const out = rewrite(
        "import x from 'cdn/Button';",
        Path.join(projectRoot, 'src', 'main.ts'),
        'cdn',
        { 'cdn/*': { local: 'src/cdn', cdn: 'https://cdn.example/cdn' } }
    );
    context.expect(normalized(out)).equals("import x from 'https://cdn.example/cdn/Button';");
    context.done();
});

suite.add('does not match a wildcard alias without its prefix', (context) => {
    const out = rewrite("import x from 'components';", Path.join(projectRoot, 'src', 'main.ts'));
    context.expect(normalized(out)).equals("import x from 'components';");
    context.done();
});

suite.add('rewrites a side-effect import', (context) => {
    const out = rewrite("import '@utils';", Path.join(projectRoot, 'src', 'main.ts'));
    context.expect(normalized(out)).equals("import './utils';");
    context.done();
});

suite.add('rewrites a dynamic import', (context) => {
    const out = rewrite("const mod = await import('@utils');", Path.join(projectRoot, 'src', 'main.ts'));
    context.expect(normalized(out)).equals("const mod = await import('./utils');");
    context.done();
});

suite.add('does not rewrite an identifier that ends with a keyword', (context) => {
    const content = "const a = wherefrom('@utils');\nconst b = reimport('@utils');";
    const out = rewrite(content, Path.join(projectRoot, 'src', 'main.ts'));
    context.expect(normalized(out)).equals(content);
    context.done();
});

suite.add('writes absolute paths from the project root in absolute mode', (context) => {
    const out = rewrite("import x from '@utils';", Path.join(projectRoot, 'public', 'service-worker', 'sw.js'), 'absolute');
    context.expect(normalized(out)).equals("import x from '/src/utils';");
    context.done();
});

suite.add('appends the wildcard subpath in absolute mode', (context) => {
    const out = rewrite("import x from 'components/Button';", Path.join(projectRoot, 'public', 'service-worker', 'sw.js'), 'absolute');
    context.expect(normalized(out)).equals("import x from '/packages/components/Button';");
    context.done();
});

suite.add('uses the local target in absolute mode even when a cdn one is declared', (context) => {
    const out = rewrite("import x from '@cdn';", Path.join(projectRoot, 'public', 'service-worker', 'sw.js'), 'absolute');
    context.expect(normalized(out)).equals("import x from '/src/cdn';");
    context.done();
});

suite.add('writes the declared public URL in absolute mode', (context) => {
    const out = rewrite("import x from '@deps';", Path.join(projectRoot, 'public', 'service-worker', 'sw.js'), 'absolute', {
        '@deps': { local: 'client/lib', url: '/deps' }
    });
    context.expect(normalized(out)).equals("import x from '/deps';");
    context.done();
});

suite.add('appends the wildcard subpath to the declared public URL', (context) => {
    const out = rewrite("import x from '@deps/Button';", Path.join(projectRoot, 'public', 'service-worker', 'sw.js'), 'absolute', {
        '@deps/*': { local: 'client/lib/*', url: '/deps' }
    });
    context.expect(normalized(out)).equals("import x from '/deps/Button';");
    context.done();
});

suite.add('ignores the declared public URL outside of absolute mode', (context) => {
    const out = rewrite("import x from '@deps';", Path.join(projectRoot, 'src', 'main.ts'), 'local', {
        '@deps': { local: 'client/lib', url: '/deps' }
    });
    context.expect(normalized(out)).equals("import x from '../client/lib';");
    context.done();
});

suite.add('refuses a public URL that is not rooted', (context) => {
    try {
        rewrite("import x from '@deps';", Path.join(projectRoot, 'public', 'sw.js'), 'absolute', {
            '@deps': { local: 'client/lib', url: 'deps' }
        });
        context.fail('expected a public URL without a leading slash to be refused');
    } catch (error) {
        context.expect((error as Error).message).includes('url');
    }
    context.done();
});

suite.add('refuses a target outside of the project root in absolute mode', (context) => {
    try {
        rewrite("import x from '@outside';", Path.join(projectRoot, 'public', 'sw.js'), 'absolute', { '@outside': '../outside' });
        context.fail('expected an alias outside of the project root to be refused');
    } catch (error) {
        context.expect((error as Error).message).includes('outside of the project root');
    }
    context.done();
});

export default suite;