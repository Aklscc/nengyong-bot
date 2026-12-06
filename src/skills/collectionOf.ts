import type { SkillSource } from '../../shared/skill'

/**
 * A skill collection: the skills installed from one GitHub repository, or from one folder or archive on this computer.
 * The id tells two folders of one name apart; the name is what the panel shows.
 */
export function collectionOf(source: SkillSource) {
  if (source.kind === 'github') return { id: source.repo, name: source.repo }
  return { id: source.root, name: source.root.split(/[\\/]/).filter(Boolean).at(-1) ?? source.root }
}
