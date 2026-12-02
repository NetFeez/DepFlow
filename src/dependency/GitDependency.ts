/**
 * @author NetFeez <netfeez.dev@gmail.com>.
 * @description Dependency utility.
 * @license Apache-2.0
 */
import { File } from '@netfeez/common-node';
import Logger from "@netfeez/vterm";

import DepUtils from "./DepUtils.js";
import Git from "./Git.js";
import Group from "../task/Group.js";
import Dependency from './Dependency.js';
import Builder from '../builder/Builder.js';
import type OutputPolicy from '../task/OutputPolicy.js';
import schema from '../schema/schema.js';

export class GitDependency extends Dependency implements GitDependency.Data {
    public readonly repo: GitDependency.repo;
    public readonly tag: string;

    public constructor(
        flowFolder: string,
        projectRoot: string,
        dependency: GitDependency.Data,
        logger: Logger | null = null,
        policy: OutputPolicy | null = null
    ) {
        super(flowFolder, projectRoot, {
            name: dependency.name,
            builder: dependency.builder,
            tsconfig: dependency.tsconfig,
            importmap: dependency.importmap,
            resolver: dependency.resolver || {}
        }, logger, policy);
        this.repo = DepUtils.normalize(dependency.repo);
        this.tag = dependency.tag;
    }
    /** The folder of the checkout, the identity of the dependency inside the flow folder. **/
    public get folder(): string { return this.resolve(this.name); }
    /** Whether the checkout of the dependency is in place. **/
    public async isInstalled(): Promise<boolean> { return File.exists(this.folder); }
    /**
     * Installs the dependency, bringing the repository in and building it.
     *
     * @remarks The group of the acquisition is opened only when the run decorates its output, and it is
     * closed in a `finally` so an acquisition that throws leaves the output as closed as one that
     * succeeded: a box left open is a box every line after it is drawn inside.
     */
    public async install(): Promise<void> {
        const boxed = this.policy === null || this.policy.decoration === 'on';
        if (boxed) this.logger?.group(Group.create('#00B4FF'));
        try {
            if (await this.isInstalled()) {
                this.logger?.log(`&C3Repository already exists, pulling latest changes...`);
                await Git.pull(this.folder, { tag: this.tag, logger: this.logger ?? undefined, policy: this.policy });
                this.logger?.log(`&C2Pull completed successfully.`);
            } else {
                this.logger?.log(`&C5Cloning repository from &C6${this.repo}&C5...`);
                await Git.clone(this.repo, this.folder, { tag: this.tag, logger: this.logger ?? undefined, policy: this.policy, cwd: this.projectRoot });
                this.logger?.log(`&C2Clone completed successfully.`);
            }
            await this.build();
        } finally {
            if (boxed) this.logger?.end();
        }
    }
    /** Removes the local clone from the flow folder, if present. **/
    public async uninstall(): Promise<void> {
        if (!await this.isInstalled()) return void this.logger?.log(`&C4No installation found for &C6${this.name}&C4, skipping.`);
        this.logger?.log(`&C1Removing &C6${this.name}&C1 from &C4${this.folder}&C1...`);
        await File.remove(this.folder);
    }
    public async build(): Promise<void> {
        if (this.builder.length === 0) return;
        const builder = new Builder({
            pipeline: this.builder,
            cwd: this.folder,
            projectRoot: this.projectRoot,
            source: { resolver: this.resolver },
            logger: this.logger,
            policy: this.policy
        });
        await builder.run();
    }
}

export namespace GitDependency {
    export type repo = DepUtils.Repo;
    export type Data = schema.Dependency.GitDependency;
}

export default GitDependency;
