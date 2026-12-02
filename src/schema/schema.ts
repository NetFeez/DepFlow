/**
 * @author NetFeez <netfeez.dev@gmail.com>.
 * @description Aggregates every schema definition under the shared schema namespace.
 * @license Apache-2.0
 */
import _TSConfig from './TSConfig.js';
import _ImportMap from './ImportMap.js';
import _Config from './Config/Config.js';
import _PathSelection from './Config/PathSelection.js';
import _Resolver, { Target as _Target } from './Config/Resolver.js';
import _Transform, { GlobalTransform as _GlobalTransform } from './Config/Transform.js';
import _ResolveOptions from './Config/Resolve.js';
import _Extractor from './Config/Extractor.js';
import _Builder, {
    BuilderEntry as _BuilderEntry,
    RunEntry as _RunEntry,
    ExtractEntry as _ExtractEntry,
    TransformEntry as _TransformEntry,
    ResolveEntry as _ResolveEntry
} from './Config/Builder.js';
import _Dependency from './Config/Dependency.js';

export { TSConfig } from './TSConfig.js';
export { ImportMap } from './ImportMap.js';
export { Config } from './Config/Config.js';
export { PathSelection } from './Config/PathSelection.js';
export { Resolver, Target } from './Config/Resolver.js';
export { Transform, GlobalTransform } from './Config/Transform.js';
export { ResolveOptions } from './Config/Resolve.js';
export { Extractor } from './Config/Extractor.js';
export { Builder, BuilderEntry, RunEntry, ExtractEntry, TransformEntry, ResolveEntry } from './Config/Builder.js';
export { Dependency } from './Config/Dependency.js';

export namespace schema {
    export import TSConfig = _TSConfig;
    export import ImportMap = _ImportMap;
    export import Config = _Config;
    export import PathSelection = _PathSelection;
    export import Resolver = _Resolver;
    export import Target = _Target;
    export import Transform = _Transform;
    export import GlobalTransform = _GlobalTransform;
    export import ResolveOptions = _ResolveOptions;
    export import Extractor = _Extractor;
    export import Builder = _Builder;
    export import BuilderEntry = _BuilderEntry;
    export import RunEntry = _RunEntry;
    export import ExtractEntry = _ExtractEntry;
    export import TransformEntry = _TransformEntry;
    export import ResolveEntry = _ResolveEntry;
    export import Dependency = _Dependency;
}

export default schema;