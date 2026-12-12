import { describe, expect, it } from 'vitest';

import { createFakeRequest } from '../../test-utils/createFakeRequest.ts';
import { findCustomFieldOperators } from '../findCustomFieldOperators.ts';
import { JiraRequestError } from '../JiraRequestError.ts';
import { JiraResponseError } from '../JiraResponseError.ts';

const REFERENCE_DATA_PATH = 'GET /rest/api/3/jql/autocompletedata';

const SUMMARY_FIELD = { displayName: 'summary', operators: ['~', '!~', 'is', 'is not'], value: 'summary' };

describe(findCustomFieldOperators, () => {
  it('returns the operators of the field whose cfid matches the id', async () => {
    const { request } = createFakeRequest(
      buildRoutes([
        SUMMARY_FIELD,
        { cfid: 'cf[10042]', operators: ['~', '!~', 'is', 'is not'], value: 'Notes' },
        { cfid: 'cf[10880]', operators: ['=', '!=', 'in', 'not in', 'is', 'is not'], value: 'Sprint' },
      ]),
    );

    await expect(findCustomFieldOperators(request, 'customfield_10880')).resolves.toStrictEqual([
      '=',
      '!=',
      'in',
      'not in',
      'is',
      'is not',
    ]);
  });

  it('matches the field through its value when it does not have a cfid', async () => {
    const { request } = createFakeRequest(buildRoutes([{ operators: ['=', 'in'], value: 'cf[10042]' }]));

    await expect(findCustomFieldOperators(request, 'customfield_10042')).resolves.toStrictEqual(['=', 'in']);
  });

  it('returns undefined for an id that the reference data does not list', async () => {
    const { request } = createFakeRequest(buildRoutes([SUMMARY_FIELD, { cfid: 'cf[10042]', operators: ['~'] }]));

    await expect(findCustomFieldOperators(request, 'customfield_1004')).resolves.toBeUndefined();
  });

  it('returns an empty list for a listed field without operators', async () => {
    const { request } = createFakeRequest(buildRoutes([{ cfid: 'cf[10042]', operators: [], value: 'Notes' }]));

    await expect(findCustomFieldOperators(request, 'customfield_10042')).resolves.toStrictEqual([]);
  });

  it('ignores an unreadable entry that does not match the id', async () => {
    const { request } = createFakeRequest(buildRoutes(['garbage', { cfid: 'cf[10042]', operators: ['~'] }]));

    await expect(findCustomFieldOperators(request, 'customfield_10042')).resolves.toStrictEqual(['~']);
  });

  it.each(['10042', 'customfield_', 'customfield_10042x', 'Customfield_10042', 'cf[10042]'])(
    'refuses %j before issuing a request',
    async (fieldId) => {
      const { calls, request } = createFakeRequest({});

      await expect(findCustomFieldOperators(request, fieldId)).rejects.toThrow(RangeError);
      expect(calls).toStrictEqual([]);
    },
  );

  it('refuses reference data without a visibleFieldNames array', async () => {
    const { request } = createFakeRequest({ [REFERENCE_DATA_PATH]: { json: { jqlReservedWords: [] } } });

    await expect(findCustomFieldOperators(request, 'customfield_10042')).rejects.toThrow(JiraResponseError);
  });

  it('refuses a matched field whose operators it cannot read rather than reporting none', async () => {
    const { request } = createFakeRequest(buildRoutes([{ cfid: 'cf[10042]', operators: ['~', 7] }]));

    await expect(findCustomFieldOperators(request, 'customfield_10042')).rejects.toThrow(JiraResponseError);
  });

  it('refuses a matched field that does not have an operators list', async () => {
    const { request } = createFakeRequest(buildRoutes([{ cfid: 'cf[10042]', value: 'Notes' }]));

    await expect(findCustomFieldOperators(request, 'customfield_10042')).rejects.toThrow(JiraResponseError);
  });

  it('throws JiraRequestError for a response outside 2xx', async () => {
    const { request } = createFakeRequest({ [REFERENCE_DATA_PATH]: { json: {}, status: 401 } });

    await expect(findCustomFieldOperators(request, 'customfield_10042')).rejects.toThrow(JiraRequestError);
  });
});

// region | Helpers

/** Builds the route that serves the given field entries as JQL reference data. */
function buildRoutes(visibleFieldNames: readonly unknown[]): Record<string, { json: unknown }> {
  return { [REFERENCE_DATA_PATH]: { json: { jqlReservedWords: [], visibleFieldNames, visibleFunctionNames: [] } } };
}

// endregion | Helpers
