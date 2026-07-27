/* Single source of truth for the generation options.
 * The numeric values are the enum the backend expects — they used to be
 * duplicated across FileUpload and the remix modal. */

export const INSTRUMENT = [
  { value: 1, label: '피아노' },
  { value: 2, label: '기타' },
];

export const PURPOSE = [
  { value: 1, label: '반주용' },
  { value: 2, label: '연주용' },
];

/* Listed most-used first. The numbers are the backend enum and must not
 * change with the display order. */
export const STYLE = [
  { value: 3, label: '원곡' },
  { value: 2, label: '발라드' },
  { value: 1, label: '락' },
];

export const DIFFICULTY = [
  { value: 1, label: '쉬움' },
  { value: 2, label: '보통' },
];

export const DEFAULT_OPTIONS = {
  instrument: 1,
  purpose: 1,
  style: 3,
  difficulty: 1,
};

export const SHEET_COST = 3;

export function labelOf(list, value) {
  return list.find((o) => o.value === value)?.label ?? '';
}

export function summarize(options) {
  return [
    labelOf(INSTRUMENT, options.instrument),
    labelOf(PURPOSE, options.purpose),
    labelOf(STYLE, options.style),
    labelOf(DIFFICULTY, options.difficulty),
  ].filter(Boolean).join(' · ');
}
