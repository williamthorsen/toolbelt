import { describe, expect, it } from 'vitest';

import { createFakeRequest } from '../../test-utils/createFakeRequest.ts';
import { JiraResponseError } from '../JiraResponseError.ts';
import { listIssueSummaries } from '../listIssueSummaries.ts';

const SEARCH_PATH = 'POST /rest/api/3/search/jql';
const JQL = 'project = "PROJ" ORDER BY created DESC';
const UPDATED = '2026-12-01T10:00:00.000+0000';
const BLOCKS = { id: '10000', inward: 'is blocked by', name: 'Blocks', outward: 'blocks' };

describe(listIssueSummaries, () => {
  it('returns the key, status name, summary, and update time of each work item in order', async () => {
    const { request } = createFakeRequest({
      [SEARCH_PATH]: { json: { issues: [buildIssue(2, { status: 'In Progress' }), buildIssue(1)] } },
    });

    await expect(listIssueSummaries(request, { jql: JQL, limit: 20 })).resolves.toStrictEqual([
      { blockers: [], key: 'PROJ-2', status: 'In Progress', summary: 'Work item 2', updated: UPDATED },
      { blockers: [], key: 'PROJ-1', status: 'To Do', summary: 'Work item 1', updated: UPDATED },
    ]);
  });

  it('requests the relationship, status, summary, and update fields, and no more items than the limit', async () => {
    const { calls, request } = createFakeRequest({ [SEARCH_PATH]: { json: { issues: [] } } });

    await listIssueSummaries(request, { jql: JQL, limit: 20 });

    expect(calls[0]?.body).toStrictEqual({
      fields: ['issuelinks', 'parent', 'status', 'summary', 'updated'],
      jql: JQL,
      maxResults: 20,
    });
  });

  it('reads an empty summary or status name as it is', async () => {
    const issue = { fields: { status: { name: '' }, summary: '', updated: UPDATED }, key: 'PROJ-1' };
    const { request } = createFakeRequest({ [SEARCH_PATH]: { json: { issues: [issue] } } });

    await expect(listIssueSummaries(request, { jql: JQL, limit: 1 })).resolves.toStrictEqual([
      { blockers: [], key: 'PROJ-1', status: '', summary: '', updated: UPDATED },
    ]);
  });

  it('returns the parent key when the work item has one', async () => {
    const { request } = createFakeRequest({
      [SEARCH_PATH]: { json: { issues: [buildIssue(1, { parent: { key: 'PROJ-9' } })] } },
    });

    const [summary] = await listIssueSummaries(request, { jql: JQL, limit: 20 });

    expect(summary?.parent).toBe('PROJ-9');
  });

  it('omits the parent key when the work item has none', async () => {
    const { request } = createFakeRequest({ [SEARCH_PATH]: { json: { issues: [buildIssue(1)] } } });

    const [summary] = await listIssueSummaries(request, { jql: JQL, limit: 20 });

    expect(summary).not.toHaveProperty('parent');
  });

  it('returns the open blockers named by inward links of the built-in blocking type, each once', async () => {
    const issuelinks = [
      buildInwardLink('PROJ-7', 'indeterminate'),
      buildInwardLink('PROJ-8', 'new'),
      buildInwardLink('PROJ-7', 'indeterminate'),
    ];
    const { request } = createFakeRequest({ [SEARCH_PATH]: { json: { issues: [buildIssue(1, { issuelinks })] } } });

    const [summary] = await listIssueSummaries(request, { jql: JQL, limit: 20 });

    expect(summary?.blockers).toStrictEqual(['PROJ-7', 'PROJ-8']);
  });

  it('leaves out a blocker in the Done status category', async () => {
    const issuelinks = [buildInwardLink('PROJ-7', 'done'), buildInwardLink('PROJ-8', 'new')];
    const { request } = createFakeRequest({ [SEARCH_PATH]: { json: { issues: [buildIssue(1, { issuelinks })] } } });

    const [summary] = await listIssueSummaries(request, { jql: JQL, limit: 20 });

    expect(summary?.blockers).toStrictEqual(['PROJ-8']);
  });

  it('matches the blocking type by id, so that a renamed type still yields blockers', async () => {
    const issuelinks = [buildInwardLink('PROJ-7', 'new', { id: '10000', name: 'Depends on' })];
    const { request } = createFakeRequest({ [SEARCH_PATH]: { json: { issues: [buildIssue(1, { issuelinks })] } } });

    const [summary] = await listIssueSummaries(request, { jql: JQL, limit: 20 });

    expect(summary?.blockers).toStrictEqual(['PROJ-7']);
  });

  it('ignores an outward link and a link of another type', async () => {
    const issuelinks = [
      { outwardIssue: buildLinkedIssue('PROJ-7', 'new'), type: BLOCKS },
      buildInwardLink('PROJ-8', 'new', { id: '10003', name: 'Blocks' }),
    ];
    const { request } = createFakeRequest({ [SEARCH_PATH]: { json: { issues: [buildIssue(1, { issuelinks })] } } });

    const [summary] = await listIssueSummaries(request, { jql: JQL, limit: 20 });

    expect(summary?.blockers).toStrictEqual([]);
  });

  it('reads blockers under the link type that the caller names', async () => {
    const issuelinks = [buildInwardLink('PROJ-7', 'new'), buildInwardLink('PROJ-8', 'new', { id: '10400' })];
    const { request } = createFakeRequest({ [SEARCH_PATH]: { json: { issues: [buildIssue(1, { issuelinks })] } } });

    const [summary] = await listIssueSummaries(request, { blockingLinkTypeId: '10400', jql: JQL, limit: 20 });

    expect(summary?.blockers).toStrictEqual(['PROJ-8']);
  });

  it.each([
    ['a missing key', { fields: { status: { name: 'To Do' }, summary: 'S' } }],
    ['an empty key', { fields: { status: { name: 'To Do' }, summary: 'S' }, key: '' }],
    ['a missing status', { fields: { summary: 'S' }, key: 'PROJ-1' }],
    ['a missing summary', { fields: { status: { name: 'To Do' } }, key: 'PROJ-1' }],
    ['a missing update time', { fields: { status: { name: 'To Do' }, summary: 'S' }, key: 'PROJ-1' }],
    ['a parent without a key', buildIssue(1, { parent: {} })],
    ['a link list that is not an array', buildIssue(1, { issuelinks: {} })],
    ['a link without a type', buildIssue(1, { issuelinks: [{ inwardIssue: buildLinkedIssue('PROJ-7', 'new') }] })],
    [
      'a blocker without a status category',
      buildIssue(1, { issuelinks: [{ inwardIssue: { fields: { status: {} }, key: 'PROJ-7' }, type: BLOCKS }] }),
    ],
  ])('refuses a work item with %s rather than dropping it', async (_case, issue) => {
    const { request } = createFakeRequest({ [SEARCH_PATH]: { json: { issues: [issue] } } });

    const reading = listIssueSummaries(request, { jql: JQL, limit: 20 });

    await expect(reading).rejects.toThrow('returned work items that this cannot read');
    await expect(reading).rejects.toBeInstanceOf(JiraResponseError);
  });

  it.each([0, -1, 1.5])('refuses a limit of %d before issuing any request', async (limit) => {
    const { calls, request } = createFakeRequest({});

    await expect(listIssueSummaries(request, { jql: JQL, limit })).rejects.toThrow('A limit is a positive integer');
    expect(calls).toHaveLength(0);
  });

  it('throws naming the query when the search is rejected', async () => {
    const { request } = createFakeRequest({ [SEARCH_PATH]: { json: { errorMessages: [] }, status: 400 } });

    await expect(listIssueSummaries(request, { jql: JQL, limit: 20 })).rejects.toMatchObject({
      label: `search '${JQL}'`,
      status: 400,
    });
  });
});

// region | Helpers

/** Builds one search result in the shape that the search returns, with `fields` overriding the defaults. */
function buildIssue(id: number, fields: { readonly status?: string; readonly [field: string]: unknown } = {}): unknown {
  const { status = 'To Do', ...rest } = fields;
  return {
    fields: { status: { name: status }, summary: `Work item ${id}`, updated: UPDATED, ...rest },
    key: `PROJ-${id}`,
  };
}

/** Builds an inward link, naming a blocker under the built-in blocking type unless `type` overrides it. */
function buildInwardLink(key: string, category: string, type: Record<string, string> = {}): unknown {
  return { inwardIssue: buildLinkedIssue(key, category), type: { ...BLOCKS, ...type } };
}

/** Builds the linked work item of a link, in the shape in which `issuelinks` nests it. */
function buildLinkedIssue(key: string, category: string): unknown {
  return { fields: { status: { name: 'Any', statusCategory: { key: category } }, summary: 'Linked' }, key };
}

// endregion | Helpers
