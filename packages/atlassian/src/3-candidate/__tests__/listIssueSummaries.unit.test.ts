import { describe, expect, expectTypeOf, it } from 'vitest';

import {
  createFakeRequest,
  type FakeResponse,
  type FakeRoute,
  type FakeRouteSequence,
} from '../../test-utils/createFakeRequest.ts';
import { JiraResponseError } from '../JiraResponseError.ts';
import { listIssueSummaries } from '../listIssueSummaries.ts';

const SEARCH_PATH = 'POST /rest/api/3/search/jql';
const JQL = 'project = "PROJ" ORDER BY created DESC';
const UPDATED = '2026-12-01T10:00:00.000+0000';
const NO_CHILDREN: FakeResponse = { json: { issues: [] } };
const BLOCKS = { id: '10000', inward: 'is blocked by', name: 'Blocks', outward: 'blocks' };

describe(listIssueSummaries, () => {
  it('returns the key, status name, summary, and update time of each work item in order', async () => {
    const { request } = createFakeRequest({
      [SEARCH_PATH]: routeSearch({ json: { issues: [buildIssue(2, { status: 'In Progress' }), buildIssue(1)] } }),
    });

    await expect(listIssueSummaries(request, { jql: JQL, limit: 20 })).resolves.toStrictEqual([
      {
        blockers: [],
        customFields: {},
        hasChildren: false,
        key: 'PROJ-2',
        status: 'In Progress',
        summary: 'Work item 2',
        updated: UPDATED,
      },
      {
        blockers: [],
        customFields: {},
        hasChildren: false,
        key: 'PROJ-1',
        status: 'To Do',
        summary: 'Work item 1',
        updated: UPDATED,
      },
    ]);
  });

  it('requests the relationship, status, summary, and update fields, and no more items than the limit', async () => {
    const { calls, request } = createFakeRequest({ [SEARCH_PATH]: routeSearch({ json: { issues: [] } }) });

    await listIssueSummaries(request, { jql: JQL, limit: 20 });

    expect(calls[0]?.body).toStrictEqual({
      fields: ['issuelinks', 'parent', 'status', 'subtasks', 'summary', 'updated'],
      jql: JQL,
      maxResults: 20,
    });
  });

  it('reads an empty summary or status name as it is', async () => {
    const issue = { fields: { status: { name: '' }, summary: '', updated: UPDATED }, key: 'PROJ-1' };
    const { request } = createFakeRequest({ [SEARCH_PATH]: routeSearch({ json: { issues: [issue] } }) });

    await expect(listIssueSummaries(request, { jql: JQL, limit: 1 })).resolves.toStrictEqual([
      { blockers: [], customFields: {}, hasChildren: false, key: 'PROJ-1', status: '', summary: '', updated: UPDATED },
    ]);
  });

  it('returns the parent key when the work item has one', async () => {
    const { request } = createFakeRequest({
      [SEARCH_PATH]: routeSearch({ json: { issues: [buildIssue(1, { parent: { key: 'PROJ-9' } })] } }),
    });

    const [summary] = await listIssueSummaries(request, { jql: JQL, limit: 20 });

    expect(summary?.parent).toBe('PROJ-9');
  });

  it('omits the parent key when the work item has none', async () => {
    const { request } = createFakeRequest({ [SEARCH_PATH]: routeSearch({ json: { issues: [buildIssue(1)] } }) });

    const [summary] = await listIssueSummaries(request, { jql: JQL, limit: 20 });

    expect(summary).not.toHaveProperty('parent');
  });

  it('returns the open blockers named by inward links of the built-in blocking type, each once', async () => {
    const issuelinks = [
      buildInwardLink('PROJ-7', 'indeterminate'),
      buildInwardLink('PROJ-8', 'new'),
      buildInwardLink('PROJ-7', 'indeterminate'),
    ];
    const { request } = createFakeRequest({
      [SEARCH_PATH]: routeSearch({ json: { issues: [buildIssue(1, { issuelinks })] } }),
    });

    const [summary] = await listIssueSummaries(request, { jql: JQL, limit: 20 });

    expect(summary?.blockers).toStrictEqual(['PROJ-7', 'PROJ-8']);
  });

  it('leaves out a blocker in the Done status category', async () => {
    const issuelinks = [buildInwardLink('PROJ-7', 'done'), buildInwardLink('PROJ-8', 'new')];
    const { request } = createFakeRequest({
      [SEARCH_PATH]: routeSearch({ json: { issues: [buildIssue(1, { issuelinks })] } }),
    });

    const [summary] = await listIssueSummaries(request, { jql: JQL, limit: 20 });

    expect(summary?.blockers).toStrictEqual(['PROJ-8']);
  });

  it('matches the blocking type by id, so that a renamed type still yields blockers', async () => {
    const issuelinks = [buildInwardLink('PROJ-7', 'new', { id: '10000', name: 'Depends on' })];
    const { request } = createFakeRequest({
      [SEARCH_PATH]: routeSearch({ json: { issues: [buildIssue(1, { issuelinks })] } }),
    });

    const [summary] = await listIssueSummaries(request, { jql: JQL, limit: 20 });

    expect(summary?.blockers).toStrictEqual(['PROJ-7']);
  });

  it('ignores an outward link and a link of another type', async () => {
    const issuelinks = [
      { outwardIssue: buildLinkedIssue('PROJ-7', 'new'), type: BLOCKS },
      buildInwardLink('PROJ-8', 'new', { id: '10003', name: 'Blocks' }),
    ];
    const { request } = createFakeRequest({
      [SEARCH_PATH]: routeSearch({ json: { issues: [buildIssue(1, { issuelinks })] } }),
    });

    const [summary] = await listIssueSummaries(request, { jql: JQL, limit: 20 });

    expect(summary?.blockers).toStrictEqual([]);
  });

  it('reads blockers under the link type that the caller names', async () => {
    const issuelinks = [buildInwardLink('PROJ-7', 'new'), buildInwardLink('PROJ-8', 'new', { id: '10400' })];
    const { request } = createFakeRequest({
      [SEARCH_PATH]: routeSearch({ json: { issues: [buildIssue(1, { issuelinks })] } }),
    });

    const [summary] = await listIssueSummaries(request, { blockingLinkTypeId: '10400', jql: JQL, limit: 20 });

    expect(summary?.blockers).toStrictEqual(['PROJ-8']);
  });

  it('returns the value of each named custom field as Jira returns it, keyed by field id', async () => {
    const option = { id: '10100', value: 'toolbelt' };
    const { request } = createFakeRequest({
      [SEARCH_PATH]: routeSearch({
        json: { issues: [buildIssue(1, { customfield_10042: option, customfield_10043: 3 })] },
      }),
    });

    const [summary] = await listIssueSummaries(request, {
      customFields: ['customfield_10042', 'customfield_10043'],
      jql: JQL,
      limit: 20,
    });

    expect(summary?.customFields).toStrictEqual({ customfield_10042: option, customfield_10043: 3 });
  });

  it('leaves out a named custom field that the work item lacks or holds as null', async () => {
    const { request } = createFakeRequest({
      [SEARCH_PATH]: routeSearch({ json: { issues: [buildIssue(1, { customfield_10043: null })] } }),
    });

    const [summary] = await listIssueSummaries(request, {
      customFields: ['customfield_10042', 'customfield_10043'],
      jql: JQL,
      limit: 20,
    });

    expect(summary?.customFields).toStrictEqual({});
  });

  it('requests each named custom field once, after the summary fields', async () => {
    const { calls, request } = createFakeRequest({ [SEARCH_PATH]: routeSearch({ json: { issues: [] } }) });

    await listIssueSummaries(request, {
      customFields: ['customfield_10042', 'customfield_10042'],
      jql: JQL,
      limit: 20,
    });

    expect(calls[0]?.body).toMatchObject({
      fields: ['issuelinks', 'parent', 'status', 'subtasks', 'summary', 'updated', 'customfield_10042'],
    });
  });

  it('keys the custom-field record by the named ids', () => {
    expectTypeOf(listIssueSummaries<'customfield_10042'>)
      .returns.resolves.items.toHaveProperty('customFields')
      .toEqualTypeOf<Readonly<Partial<Record<'customfield_10042', unknown>>>>();
  });

  it('marks a work item with sub-tasks as having children without searching for them', async () => {
    const { calls, request } = createFakeRequest({
      [SEARCH_PATH]: routeSearch({ json: { issues: [buildIssue(1, { subtasks: [{ key: 'PROJ-2' }] })] } }),
    });

    const [summary] = await listIssueSummaries(request, { jql: JQL, limit: 20 });

    expect(summary?.hasChildren).toBe(true);
    expect(calls).toHaveLength(1);
  });

  it('marks a work item named as parent by any work item that the children search returns', async () => {
    const { calls, request } = createFakeRequest({
      [SEARCH_PATH]: routeSearch(
        { json: { issues: [buildIssue(1), buildIssue(2)] } },
        { json: { issues: [buildChild(40, 'PROJ-2'), buildChild(41, 'PROJ-2')] } },
      ),
    });

    const summaries = await listIssueSummaries(request, { jql: JQL, limit: 20 });

    expect(summaries.map(({ hasChildren, key }) => ({ hasChildren, key }))).toStrictEqual([
      { hasChildren: false, key: 'PROJ-1' },
      { hasChildren: true, key: 'PROJ-2' },
    ]);
    expect(calls[1]?.body).toStrictEqual({
      fields: ['parent'],
      jql: 'parent in ("PROJ-1", "PROJ-2")',
      maxResults: 100,
    });
  });

  it('issues one children search per page of matches, however many items the page holds', async () => {
    const pages = [
      { json: { issues: listRange(1, 100).map((id) => buildIssue(id)), nextPageToken: 'next' } },
      { json: { issues: listRange(101, 150).map((id) => buildIssue(id)) } },
    ];
    const { calls, request } = createFakeRequest({ [SEARCH_PATH]: routeSearch({ sequence: pages }) });

    await listIssueSummaries(request, { jql: JQL, limit: 500 });

    expect(calls.map((call) => readJql(call.body).startsWith('parent in'))).toStrictEqual([false, false, true, true]);
  });

  it('follows the pages of the children search', async () => {
    const children = [
      { json: { issues: [buildChild(40, 'PROJ-1')], nextPageToken: 'next' } },
      { json: { issues: [buildChild(41, 'PROJ-2')] } },
    ];
    const { request } = createFakeRequest({
      [SEARCH_PATH]: routeSearch({ json: { issues: [buildIssue(1), buildIssue(2)] } }, { sequence: children }),
    });

    const summaries = await listIssueSummaries(request, { jql: JQL, limit: 20 });

    expect(summaries.map((summary) => summary.hasChildren)).toStrictEqual([true, true]);
  });

  it('refuses a child without a readable parent key rather than dropping it', async () => {
    const { request } = createFakeRequest({
      [SEARCH_PATH]: routeSearch(
        { json: { issues: [buildIssue(1)] } },
        { json: { issues: [{ fields: {}, key: 'PROJ-9' }] } },
      ),
    });

    await expect(listIssueSummaries(request, { jql: JQL, limit: 20 })).rejects.toBeInstanceOf(JiraResponseError);
  });

  it.each([
    ['a missing key', { fields: { status: { name: 'To Do' }, summary: 'S' } }],
    ['an empty key', { fields: { status: { name: 'To Do' }, summary: 'S' }, key: '' }],
    ['a missing status', { fields: { summary: 'S' }, key: 'PROJ-1' }],
    ['a missing summary', { fields: { status: { name: 'To Do' } }, key: 'PROJ-1' }],
    ['a missing update time', { fields: { status: { name: 'To Do' }, summary: 'S' }, key: 'PROJ-1' }],
    ['a parent without a key', buildIssue(1, { parent: {} })],
    ['a sub-task list that is not an array', buildIssue(1, { subtasks: {} })],
    ['a link list that is not an array', buildIssue(1, { issuelinks: {} })],
    ['a link without a type', buildIssue(1, { issuelinks: [{ inwardIssue: buildLinkedIssue('PROJ-7', 'new') }] })],
    [
      'a blocker without a status category',
      buildIssue(1, { issuelinks: [{ inwardIssue: { fields: { status: {} }, key: 'PROJ-7' }, type: BLOCKS }] }),
    ],
  ])('refuses a work item with %s rather than dropping it', async (_case, issue) => {
    const { request } = createFakeRequest({ [SEARCH_PATH]: routeSearch({ json: { issues: [issue] } }) });

    const reading = listIssueSummaries(request, { jql: JQL, limit: 20 });

    await expect(reading).rejects.toThrow('returned work items that this cannot read');
    await expect(reading).rejects.toBeInstanceOf(JiraResponseError);
  });

  it.each(['summary', 'customfield_', 'customfield_10042x', 'Customfield_10042'])(
    "refuses the custom field id '%s' before issuing any request",
    async (id) => {
      const { calls, request } = createFakeRequest({});

      await expect(listIssueSummaries(request, { customFields: [id], jql: JQL, limit: 20 })).rejects.toThrow(
        `Received '${id}'`,
      );
      expect(calls).toHaveLength(0);
    },
  );

  it.each([0, -1, 1.5])('refuses a limit of %d before issuing any request', async (limit) => {
    const { calls, request } = createFakeRequest({});

    await expect(listIssueSummaries(request, { jql: JQL, limit })).rejects.toThrow('A limit is a positive integer');
    expect(calls).toHaveLength(0);
  });

  it('throws naming the query when the search is rejected', async () => {
    const { request } = createFakeRequest({ [SEARCH_PATH]: routeSearch({ json: { errorMessages: [] }, status: 400 }) });

    await expect(listIssueSummaries(request, { jql: JQL, limit: 20 })).rejects.toMatchObject({
      label: `search '${JQL}'`,
      status: 400,
    });
  });
});

// region | Helpers

/** Builds one result of the children search, naming its parent. */
function buildChild(id: number, parent: string): unknown {
  return { fields: { parent: { key: parent } }, key: `PROJ-${id}` };
}

/** Builds one search result in the shape that the search returns, with `fields` overriding the defaults. */
function buildIssue(id: number, fields: { readonly [field: string]: unknown; readonly status?: string } = {}): unknown {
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

/** Lists the integers from `first` to `last` inclusive. */
function listRange(first: number, last: number): number[] {
  return Array.from({ length: last - first + 1 }, (_, index) => first + index);
}

/** Reads the JQL of a search request body. */
function readJql(body: unknown): string {
  return typeof body === 'object' && body !== null && 'jql' in body && typeof body.jql === 'string' ? body.jql : '';
}

/**
 * Routes the children search, recognized by its `parent in` JQL, to `children`, and every other search to
 * `matches`. Each answers one response, or one per call in order.
 */
function routeSearch(
  matches: FakeResponse | FakeRouteSequence,
  children: FakeResponse | FakeRouteSequence = NO_CHILDREN,
): FakeRoute {
  const counts = { children: 0, matches: 0 };
  return (body) => {
    const isChildSearch = readJql(body).startsWith('parent in');
    const route = isChildSearch ? children : matches;
    const index = isChildSearch ? counts.children++ : counts.matches++;
    const response = 'sequence' in route ? route.sequence[index] : route;
    if (response === undefined) throw new Error(`The search was called more often than its sequence answers.`);
    return response;
  };
}

// endregion | Helpers
