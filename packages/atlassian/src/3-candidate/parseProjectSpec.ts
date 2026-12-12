import { describeError } from '@williamthorsen/toolbelt.errors';
import { isRecord } from '@williamthorsen/toolbelt.objects';

import { isCustomFieldId } from '../internal/isCustomFieldId.ts';
import { normalizeStatusName } from '../internal/normalizeStatusName.ts';
import type { BoardFeatureRequest, ProjectSpec, SpecStatus, StatusCategory } from './ProjectSpec.ts';
import { ProjectSpecError } from './ProjectSpecError.ts';

const BOARD_FEATURE_REQUESTS: readonly string[] = ['DISABLED', 'ENABLED'];
const STATUS_CATEGORIES: readonly string[] = ['DONE', 'IN_PROGRESS', 'TODO'];

/**
 * Validates a project spec written as JSON, throwing `ProjectSpecError` on the first fault that it finds. It takes
 * text rather than a parsed value, so that one function handles both a malformed file and a malformed schema and the
 * file read stays with the caller. Faults name what is wrong and not where it was read from, which the caller knows
 * and this does not.
 *
 * @category Jira
 * @experimental
 * @stage candidate
 */
export function parseProjectSpec(text: string): ProjectSpec {
  const document = parseJson(text);
  if (!isRecord(document)) throw new ProjectSpecError('A spec is a JSON object.');

  return {
    boardFeatures: readBoardFeatures(document['boardFeatures']),
    email: readOptionalString(document['email'], 'email'),
    projectKey: readOptionalString(document['projectKey'], 'projectKey'),
    repoFieldId: readRepoFieldId(document['repoFieldId']),
    site: readOptionalString(document['site'], 'site'),
    statuses: readStatuses(document['statuses']),
  };
}

// region | Helpers

/** Reports whether a value is a state that a spec may request, which the two also reported by Jira are not. */
function isBoardFeatureRequest(value: unknown): value is BoardFeatureRequest {
  return typeof value === 'string' && BOARD_FEATURE_REQUESTS.includes(value);
}

/** Reports whether a value is one of the three categories into which Jira sorts a status. */
function isStatusCategory(value: unknown): value is StatusCategory {
  return typeof value === 'string' && STATUS_CATEGORIES.includes(value);
}

/** Parses the spec text, reporting the position at which the parser stopped. */
function parseJson(text: string): unknown {
  try {
    const document: unknown = JSON.parse(text);
    return document;
  } catch (error) {
    throw new ProjectSpecError(`A spec is JSON: ${describeError(error)}`, { cause: error });
  }
}

/** Reads the live names also claimed by an entry, which are optional and each a non-empty name. */
function readAliases(value: unknown, name: string): readonly string[] | undefined {
  if (value === undefined) return undefined;
  if (!Array.isArray(value)) throw new ProjectSpecError(`The aliases of status '${name}' are a list of names.`);

  const aliases: string[] = [];
  for (const alias of value) {
    if (typeof alias !== 'string' || alias.trim() === '') {
      throw new ProjectSpecError(`The aliases of status '${name}' are a list of names.`);
    }
    aliases.push(alias);
  }

  return aliases;
}

/** Reads the requested board-feature states, refusing one that a spec may not request. */
function readBoardFeatures(value: unknown): Readonly<Record<string, BoardFeatureRequest>> | undefined {
  if (value === undefined) return undefined;
  if (!isRecord(value))
    throw new ProjectSpecError('`boardFeatures` maps a feature key to the state in which it is requested.');

  const features: Record<string, BoardFeatureRequest> = {};
  for (const [feature, state] of Object.entries(value)) {
    if (!isBoardFeatureRequest(state)) {
      throw new ProjectSpecError(`Board feature '${feature}' is requested as ${BOARD_FEATURE_REQUESTS.join(' or ')}.`);
    }
    features[feature] = state;
  }

  return features;
}

/** Reads an optional top-level string, refusing one present but empty. */
function readOptionalString(value: unknown, key: string): string | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== 'string' || value.trim() === '') throw new ProjectSpecError(`\`${key}\` is a non-empty string.`);

  return value;
}

/** Reads the optional id of the custom field that names a work item's repos, refusing one of another form. */
function readRepoFieldId(value: unknown): string | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== 'string' || !isCustomFieldId(value)) {
    throw new ProjectSpecError('`repoFieldId` is a custom field id of the form `customfield_{digits}`.');
  }

  return value;
}

/**
 * Reads the status list, refusing a name or alias that two entries claim. Both would resolve to the one live
 * status, and the write would set the first and drop the second silently.
 */
function readStatuses(value: unknown): readonly SpecStatus[] {
  if (!Array.isArray(value) || value.length === 0)
    throw new ProjectSpecError('A spec needs a non-empty `statuses` array.');

  const claimants = new Map<string, string>();
  const statuses: SpecStatus[] = [];

  for (const entry of value) {
    if (!isRecord(entry)) throw new ProjectSpecError('Each status is an object with a name and a category.');

    const name = entry['name'];
    if (typeof name !== 'string' || name.trim() === '') throw new ProjectSpecError('Each status needs a name.');

    const category = entry['category'];
    if (!isStatusCategory(category)) {
      throw new ProjectSpecError(`Status '${name}' needs a category of ${STATUS_CATEGORIES.join(', ')}.`);
    }

    const aliases = readAliases(entry['aliases'], name);
    for (const claimed of [name, ...(aliases ?? [])]) {
      const claimant = claimants.get(normalizeStatusName(claimed));
      if (claimant !== undefined) {
        throw new ProjectSpecError(`'${claimed}' is claimed by both '${claimant}' and '${name}'.`);
      }
      claimants.set(normalizeStatusName(claimed), name);
    }

    statuses.push({ aliases, category, name });
  }

  return statuses;
}

// endregion | Helpers
