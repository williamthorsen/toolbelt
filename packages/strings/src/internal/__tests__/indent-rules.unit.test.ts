import { describe, expect, it } from 'vitest';

import { findCommonIndent, findLineIndent, isBlankText } from '../indent-rules.ts';

const BYTE_ORDER_MARK = '\u{FEFF}';
const IDEOGRAPHIC_SPACE = '\u{3000}';
const NO_BREAK_SPACE = '\u{A0}';

describe(findCommonIndent, () => {
  it('returns the shared indent when every line agrees', () => {
    expect(findCommonIndent(['  alpha', '  beta'])).toBe('  ');
  });

  it('returns the shallowest indent when lines differ in depth', () => {
    expect(findCommonIndent(['  alpha', '    beta'])).toBe('  ');
  });

  it('returns no indent when a line starts at column zero', () => {
    expect(findCommonIndent(['  alpha', 'beta'])).toBe('');
  });

  it('compares characters rather than widths, so a tab never matches spaces', () => {
    expect(findCommonIndent(['\talpha', '        beta'])).toBe('');
  });

  it('matches a shared prefix of mixed tabs and spaces', () => {
    expect(findCommonIndent(['\t  alpha', '\t    beta'])).toBe('\t  ');
  });

  it('returns no indent for no lines', () => {
    expect(findCommonIndent([])).toBe('');
  });
});

describe(findLineIndent, () => {
  it('returns the leading run of tabs and spaces', () => {
    expect(findLineIndent(' \t alpha')).toBe(' \t ');
  });

  it.each([BYTE_ORDER_MARK, NO_BREAK_SPACE, IDEOGRAPHIC_SPACE])('does not treat %j as indentation', (character) => {
    expect(findLineIndent(`${character}alpha`)).toBe('');
  });

  it('stops at the first character that is neither tab nor space', () => {
    expect(findLineIndent(`  ${NO_BREAK_SPACE}  alpha`)).toBe('  ');
  });
});

describe(isBlankText, () => {
  it.each(['', ' ', '\t', ' \t '])('reports %j as blank', (text) => {
    expect(isBlankText(text)).toBe(true);
  });

  it.each(['alpha', '  alpha', NO_BREAK_SPACE, BYTE_ORDER_MARK, IDEOGRAPHIC_SPACE])('reports %j as content', (text) => {
    expect(isBlankText(text)).toBe(false);
  });
});
