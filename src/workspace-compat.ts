import { isAbsolute } from 'node:path'

/** 0.2/0.3 stores a path; 0.4 stores an environment reference instead. */
export type WorkspaceRecord = ({ path: string } | { defaultEnvironmentId: string }) & {
  title?: string
  name?: string
}

export interface WorkspaceCatalog {
  list(): readonly WorkspaceRecord[]
  readonly environments?: { mainDirectory(id: string): string }
}

export function mainDirectory(registry: WorkspaceCatalog, workspace: WorkspaceRecord): string {
  // Never substitute an additional directory, an old path, or the host cwd
  // when the selected environment cannot be resolved.
  const path = 'defaultEnvironmentId' in workspace
    ? registry.environments?.mainDirectory(workspace.defaultEnvironmentId)
    : workspace.path
  if (typeof path !== 'string' || !isAbsolute(path)) throw new Error('Workspace main directory unavailable')
  return path
}

export interface SessionWorkspaceRegistry<W extends WorkspaceRecord> extends WorkspaceCatalog {
  list(): readonly W[]
  resolveByPath(path: string): Promise<W | undefined>
  findByMainDirectory?(path: string): Promise<readonly W[]>
}

export async function sessionWorkspace<W extends WorkspaceRecord>(registry: SessionWorkspaceRegistry<W>, path?: string) {
  if (path !== undefined && !isAbsolute(path)) throw new Error('Workspace path must be absolute')
  // RC2 resolveByPath silently takes the first canonical match. Use the
  // complete lookup for path selections, including symlink aliases.
  const matches = path === undefined ? undefined : await registry.findByMainDirectory?.(path)
  if (matches && matches.length > 1) throw new Error('Ambiguous workspace main directory')
  const workspace = path === undefined ? registry.list()[0]
    : matches ? matches[0] : await registry.resolveByPath(path)
  const cwd = workspace === undefined ? path : mainDirectory(registry, workspace)
  if (!cwd) throw new Error('Workspace main directory unavailable')
  if (matches === undefined && workspace && 'defaultEnvironmentId' in workspace) {
    const duplicates = await registry.findByMainDirectory?.(cwd)
      ?? registry.list().filter(item => mainDirectory(registry, item) === cwd)
    if (duplicates.length > 1) throw new Error('Ambiguous workspace main directory')
  }
  return { workspace, cwd }
}

export function workspaceChoices(registry: WorkspaceCatalog) {
  return registry.list().map(workspace => ({
    path: mainDirectory(registry, workspace),
    name: workspace.title || workspace.name,
  }))
}
