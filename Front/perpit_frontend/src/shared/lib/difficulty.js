/* Backend difficulty enum is exactly two values: 1 = easy, 2 = normal.
 * (Back/perpit_backend/api/sheets.py — `difficulty: int = Form(..., ge=1, le=2)`) */

export const DIFFICULTY_LABEL = {
  easy: 'Easy',
  normal: 'Normal',
};

export const DIFFICULTY_KO = {
  easy: '쉬움',
  normal: '보통',
};

export function difficultyKey(value) {
  if (value === 1 || value === '1' || value === 'easy') return 'easy';
  if (value === 2 || value === '2' || value === 'normal') return 'normal';
  return null;
}
