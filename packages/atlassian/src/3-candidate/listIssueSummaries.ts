import { isRecord } from '@williamthorsen/toolbelt.objects';

import { listSearchMatches } from '../internal/listSearchMatches.ts';
import { readEvery } from '../internal/readEvery.ts';
import { readFilledStringField } from '../internal/readFilledStringField.ts';
import type { JiraRequest } from './createTokenTransport.ts';

/** The id that Jira Cloud gives its built-in "Blocks" link type, which a rename of the type leaves unchanged. */
const BUILT_IN_BLOCKS_LINK_TYPE_ID = '10000';

const SEARCH_FIELDS = ['issuelinks', 'parent', 'status', 'summary', 'updated'];

/**
 * Collects up to `limit` work items matched by a JQL query, in the query's order, following the search's page
 * token until the limit is reached or the pages run out. `limit` is a positive integer. The caller composes the
 * query: Nothing here quotes a value into it.
 *
 * @category Jira
 * @experimental
 * @stage candidate
 */
export async function listIssueSummaries(request: JiraRequest, options: IssueSummaryQuery): Promise<IssueSummary[]> {
  const { blockingLinkTypeId = BUILT_IN_BLOCKS_LINK_TYPE_ID, jql, limit } = options;
  if (!Number.isSafeInteger(limit) || limit < 1)
    throw new RangeError(`A limit is a positive integer. Received ${limit}.`);

  return listSearchMatches(request, {
    fields: SEARCH_FIELDS,
    jql,
    limit,
    readIssue: (issue) => readIssueSummary(issue, blockingLinkTypeId),
  });
}

/** One work item as a listing shows it. */
export interface IssueSummary {
  /** The keys of the work items that block this one and are outside the Done status category, each once. */
  readonly blockers: readonly string[];
  readonly key: string;
  /** The key of the work item's parent, absent when it has none. */
  readonly parent?: string;
  /** The name of the work item's current status. */
  readonly status: string;
  readonly summary: string;
  /** When the work item last changed, as Jira writes it, such as `2026-12-01T10:00:00.000+0000`. */
  readonly updated: string;
}

export interface IssueSummaryQuery {
  /**
   * The id of the link type whose inward links name a work item's blockers. It defaults to the id of Jira Cloud's
   * built-in "Blocks" type, so that a renamed type still yields blockers.
   */
  readonly blockingLinkTypeId?: string;
  readonly jql: string;
  readonly limit: number;
}

// region | Helpers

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

/**
 * Narrows one search result to its summary, returning `undefined` when any field is unreadable. An absent link
 * list reads as empty and an absent parent as none.
 */
function readIssueSummary(issue: unknown, blockingLinkTypeId: string): IssueSummary | undefined {
  if (!isRecord(issue)) return undefined;

  const { fields, key } = issue;
  if (typeof key !== 'string' || key === '' || !isRecord(fields)) return undefined;

  const { issuelinks, parent, status, summary } = fields;
  if (typeof summary !== 'string' || !isRecord(status) || typeof status['name'] !== 'string') return undefined;

  const updated = readFilledStringField(fields, 'updated');
  const blockers = readBlockers(issuelinks, blockingLinkTypeId);
  const parentKey = parent === undefined || parent === null ? null : readFilledStringField(parent, 'key');
  if (updated === undefined || blockers === undefined || parentKey === undefined) return undefined;

  return {
    blockers,
    key,
    ...(parentKey !== null && { parent: parentKey }),
    status: status['name'],
    summary,
    updated,
  };
}

// endregion | Helpers
