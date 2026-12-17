export interface RollbackVersion {
  id: string;
  isKnownGood: boolean;
  createdAt: string;
}

export function selectRollbackTarget(versions: RollbackVersion[], currentVersionId: string): RollbackVersion | null {
  return versions
    .filter((version) => version.id !== currentVersionId && version.isKnownGood)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0] ?? null;
}