const CUSTOM_FIELD_ID = /^customfield_\d+$/;

/**
 * Reports whether a string is a custom field id of the form `customfield_{digits}`, such as `customfield_10042`.
 *
 * @internal
 */
export function isCustomFieldId(value: string): boolean {
  return CUSTOM_FIELD_ID.test(value);
}
