import { isRecord } from '@williamthorsen/toolbelt.objects';

import { isCustomFieldId } from '../internal/isCustomFieldId.ts';
import { readArrayField } from '../internal/readArrayField.ts';
import { readEvery } from '../internal/readEvery.ts';
import type { JiraRequest } from './createTokenTransport.ts';
import { JiraResponseError } from './JiraResponseError.ts';
import { requestOk } from './requestOk.ts';

/**
 * Returns the JQL operators that Jira reports for a custom field, given its id of the form `customfield_{digits}`,
 * or `undefined` when the site's JQL reference data does not list the field. That data lists only the fields
 * visible to the caller, so a field hidden from the caller is reported as `undefined` too.
 *
 * @category Jira
 * @experimental
 * @stage candidate
 */
export async function findCustomFieldOperators(
  request: JiraRequest,
  fieldId: string,
): Promise<readonly string[] | undefined> {
  if (!isCustomFieldId(fieldId))
    throw new RangeError(`A custom field id is 'customfield_' followed by digits. Received '${fieldId}'.`);

  const { json, url } = await requestOk(request, {
    label: 'read JQL reference data',
    method: 'GET',
    path: '/rest/api/3/jql/autocompletedata',
  });

  const fields = readArrayField(json, 'visibleFieldNames');
  if (fields === undefined) {
    throw new JiraResponseError({ message: "JQL reference data returned no 'visibleFieldNames' array.", url });
  }

  // Jira writes a custom field's JQL reference as `cf[{digits}]`.
  const reference = `cf[${fieldId.slice('customfield_'.length)}]`;
  const field = fields.find(
    (entry) => isRecord(entry) && (entry['cfid'] === reference || entry['value'] === reference),
  );
  if (field === undefined) return undefined;

  const operators = readOperators(field);
  if (operators === undefined) {
    throw new JiraResponseError({ message: `JQL reference data lists ${fieldId} with unreadable operators.`, url });
  }

  return operators;
}

// region | Helpers

/** Narrows a field's operators to strings, returning `undefined` when the list or any entry is unreadable. */
function readOperators(field: unknown): string[] | undefined {
  const operators = readArrayField(field, 'operators');

  return operators === undefined ? undefined : readEvery(operators, readString);
}

/** Narrows a value to a string. */
function readString(value: unknown): string | undefined {
  return typeof value === 'string' ? value : undefined;
}

// endregion | Helpers
