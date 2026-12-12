import { isRecord } from '@williamthorsen/toolbelt.objects';

import { isCustomFieldId } from '../internal/isCustomFieldId.ts';
import { listSearchMatches, SEARCH_PAGE_SIZE } from '../internal/listSearchMatches.ts';
import { readEvery } from '../internal/readEvery.ts';
import { readFilledStringField } from '../internal/readFilledStringField.ts';
import type { JiraRequest } from './createTokenTransport.ts';

/** The id that Jira Cloud gives its built-in "Blocks" link type, which a rename of the type leaves unchanged. */
const BUILT_IN_BLOCKS_LINK_TYPE_ID = '10000';

const SEARCH_FIELDS = ['issuelinks', 'parent', 'status', 'subtasks', 'summary', 'updated'];

/**
 * Collects up to `limit` work items matched by a JQL query, in the query's order, following the search's page
 * token until the limit is reached or the pages run out, then settles `hasChildren` through one `parent in (...)`
 * search per page of matches. `limit` is a positive integer, and each of `customFields` is a custom field id of
 * the form `customfield_{digits}`. The caller composes the query: Nothing here quotes a value into it.
 *
 * @category Jira
 * @experimental
 * @stage candidate
 */
export async function listIssueSummaries<const F extends string = never>(
  request: JiraRequest,
  options: IssueSummaryQuery<F>,
): Promise<Array<IssueSummary<F>>> {
  const { blockingLinkTypeId = BUILT_IN_BLOCKS_LINK_TYPE_ID, customFields = [], jql, limit } = options;
  if (!Number.isSafeInteger(limit) || limit < 1)
    throw new RangeError(`A limit is a positive integer. Received ${limit}.`);
  const invalidId = customFields.find((id) => !isCustomFieldId(id));
  if (invalidId !== undefined)
    throw new RangeError(`A custom field id is 'customfield_' followed by digits. Received '${invalidId}'.`);

  const customFieldIds = [...new Set(customFields)];
  const matches = await listSearchMatches(request, {
    fields: [...SEARCH_FIELDS, ...customFieldIds],
    jql,
    limit,
    readIssue: (issue) => readSearchedSummary(issue, blockingLinkTypeId, customFieldIds),
  });
  const parents = await listParentKeys(request, matches);

  return matches.map(({ hasSubtasks, ...summary }) => ({
    ...summary,
    hasChildren: hasSubtasks || parents.has(summary.key),
  }));
}

/** One work item as a listing shows it, with the values of the custom fields `F` that the query names. */
export interface IssueSummary<F extends string = never> {
  /** The keys of the work items that block this one and are outside the Done status category, each once. */
  readonly blockers: readonly string[];
  /**
   * The value of each named custom field that the work item has, as Jira returns it. A field that Jira omits or
   * returns as `null` is absent, and so is an id that the site does not define.
   */
  readonly customFields: Readonly<Partial<Record<F, unknown>>>;
  /** Whether the work item has a sub-task or is the parent of any other work item. */
  readonly hasChildren: boolean;
  readonly key: string;
  /** The key of the work item's parent, absent when it has none. */
  readonly parent?: string;
  /** The name of the work item's current status. */
  readonly status: string;
  readonly summary: string;
  /** When the work item last changed, as Jira writes it, such as `2026-12-01T10:00:00.000+0000`. */
  readonly updated: string;
}

export interface IssueSummaryQuery<F extends string = never> {
  /**
   * The id of the link type whose inward links name a work item's blockers. It defaults to the id of Jira Cloud's
   * built-in "Blocks" type, so that a renamed type still yields blockers.
   */
  readonly blockingLinkTypeId?: string;
  /** The ids of the custom fields whose values each summary contains, such as `customfield_10042`. */
  readonly customFields?: readonly F[];
  readonly jql: string;
  readonly limit: number;
}

/** A summary as one search result yields it, before the children search settles `hasChildren`. */
interface SearchedSummary<F extends string> extends Omit<IssueSummary<F>, 'hasChildren'> {
  readonly hasSubtasks: boolean;
}

// region | Helpers

/**
 * Lists which of the matched work items without sub-tasks are the parent of another work item, through one
 * `parent in (...)` search per page of matches. Each search follows its own pages, since a cap on it would count
 * the children of every parent in the chunk together.
 */
async function listParentKeys(
  request: JiraRequest,
  matches: ReadonlyArray<SearchedSummary<string>>,
): Promise<Set<string>> {
  const candidates = matches.filter((match) => !match.hasSubtasks).map((match) => match.key);
  const parents = new Set<string>();

  for (let start = 0; start < candidates.length; start += SEARCH_PAGE_SIZE) {
    const chunk = candidates.slice(start, start + SEARCH_PAGE_SIZE);
    const jql = `parent in (${chunk.map((key) => `"${key}"`).join(', ')})`;
    const parentKeys = await listSearchMatches(request, { fields: ['parent'], jql, readIssue: readParentKey });
    for (const key of parentKeys) parents.add(key);
  }

  return parents;
}

/**
 * Narrows one link to the key of the work item that blocks this one, `null` when the link does not name an open
 * blocker, since `undefined` marks an unreadable link.
 */
function readBlockerKey(link: unknown, blockingLinkTypeId: string): string | null | undefined {
  if (!isRecord(link) || !isRecord(link['type'])) return undefined;
  if (link['type']['id'] !== blockingLinkTypeId || !('inwardIssue' in link)) return null;

  const { inwardIssue } = link;
  const key = readFilledStringField(inwardIssue, 'key');
  if (key === undefined || !isRecord(inwardIssue) || !isRecord(inwardIssue['fields'])) return undefined;

  const { status } = inwardIssue['fields'];
  const category = isRecord(status) ? readFilledStringField(status['statusCategory'], 'key') : undefined;
  if (category === undefined) return undefined;

  return category === 'done' ? null : key;
}

/** Narrows an item's links to its open blockers' keys, each once, returning `undefined` when any is unreadable. */
function readBlockers(issuelinks: unknown, blockingLinkTypeId: string): string[] | undefined {
  if (issuelinks === undefined) return [];
  if (!Array.isArray(issuelinks)) return undefined;

  const keys = readEvery(issuelinks, (link) => readBlockerKey(link, blockingLinkTypeId));
  if (keys === undefined) return undefined;

  return [...new Set(keys.filter((key) => key !== null))];
}

/** Reads the named custom fields that the work item has, leaving out a field that is missing or `null`. */
function readCustomFields<F extends string>(
  fields: Readonly<Record<string, unknown>>,
  ids: readonly F[],
): Partial<Record<F, unknown>> {
  const values: Partial<Record<F, unknown>> = {};
  for (const id of ids) {
    const value = fields[id];
    if (value !== undefined && value !== null) values[id] = value;
  }
  return values;
}

/** Narrows one result of the children search to its parent's key. */
function readParentKey(issue: unknown): string | undefined {
  const fields = isRecord(issue) ? issue['fields'] : undefined;
  return isRecord(fields) ? readFilledStringField(fields['parent'], 'key') : undefined;
}

/**
 * Narrows one search result to its summary, returning `undefined` when any field is unreadable. An absent link or
 * sub-task list reads as empty and an absent parent as none.
 */
function readSearchedSummary<F extends string>(
  issue: unknown,
  blockingLinkTypeId: string,
  customFieldIds: readonly F[],
): SearchedSummary<F> | undefined {
  if (!isRecord(issue)) return undefined;

  const { fields, key } = issue;
  if (typeof key !== 'string' || key === '' || !isRecord(fields)) return undefined;

  const { issuelinks, parent, status, subtasks, summary } = fields;
  if (typeof summary !== 'string' || !isRecord(status) || typeof status['name'] !== 'string') return undefined;

  const updated = readFilledStringField(fields, 'updated');
  const blockers = readBlockers(issuelinks, blockingLinkTypeId);
  const parentKey = parent === undefined || parent === null ? null : readFilledStringField(parent, 'key');
  if (updated === undefined || blockers === undefined || parentKey === undefined) return undefined;
  if (subtasks !== undefined && !Array.isArray(subtasks)) return undefined;

  return {
    blockers,
    customFields: readCustomFields(fields, customFieldIds),
    hasSubtasks: subtasks !== undefined && subtasks.length > 0,
    key,
    ...(parentKey !== null && { parent: parentKey }),
    status: status['name'],
    summary,
    updated,
  };
}

// endregion | Helpers
