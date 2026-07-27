/* MusicXML transforms lifted out of SheetViewerPage.
 * Pure functions — no React, no DOM beyond DOMParser, so they can be unit
 * tested and reused by the PDF export path. */

const STEP_TO_SOLFEGE = { C: '도', D: '레', E: '미', F: '파', G: '솔', A: '라', B: '시' };
const STEP_SEMITONES = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

const CHROMATIC_SHARP = [
  { step: 'C', alter: 0 }, { step: 'C', alter: 1 }, { step: 'D', alter: 0 },
  { step: 'D', alter: 1 }, { step: 'E', alter: 0 }, { step: 'F', alter: 0 },
  { step: 'F', alter: 1 }, { step: 'G', alter: 0 }, { step: 'G', alter: 1 },
  { step: 'A', alter: 0 }, { step: 'A', alter: 1 }, { step: 'B', alter: 0 },
];
const CHROMATIC_FLAT = [
  { step: 'C', alter: 0 }, { step: 'D', alter: -1 }, { step: 'D', alter: 0 },
  { step: 'E', alter: -1 }, { step: 'E', alter: 0 }, { step: 'F', alter: 0 },
  { step: 'G', alter: -1 }, { step: 'G', alter: 0 }, { step: 'A', alter: -1 },
  { step: 'A', alter: 0 }, { step: 'B', alter: -1 }, { step: 'B', alter: 0 },
];

export const KEY_NAMES = {
  '-7': 'C♭', '-6': 'G♭', '-5': 'D♭', '-4': 'A♭', '-3': 'E♭',
  '-2': 'B♭', '-1': 'F', 0: 'C', 1: 'G', 2: 'D',
  3: 'A', 4: 'E', 5: 'B', 6: 'F♯', 7: 'C♯',
};

const fifthsToTonic = (f) => (((f * 7) % 12) + 12) % 12;
const tonicToFifths = (t) => { let f = (t * 7) % 12; if (f > 6) f -= 12; return f; };

export function transposeKey(fifths, semitones) {
  return tonicToFifths((fifthsToTonic(fifths) + semitones + 120) % 12);
}

export function keyNameFor(originalFifths, semitones) {
  return KEY_NAMES[String(transposeKey(originalFifths, semitones))] ?? 'C';
}

export function sanitizeMusicXML(xml) {
  if (!xml) return '';
  return xml
    .replace(/<!DOCTYPE[^>]*>/gi, '')
    .trim()
    .replace(/<part-name\s*\/>/gi, '<part-name>Music</part-name>');
}

export function detectFifths(xmlText) {
  try {
    const el = new DOMParser()
      .parseFromString(xmlText, 'application/xml')
      .querySelector('key fifths');
    return el ? parseInt(el.textContent, 10) : 0;
  } catch { return 0; }
}

export function detectTab(xmlText) {
  return /<sign>\s*TAB\s*<\/sign>/i.test(xmlText);
}

export function transposeXML(xmlText, semitones) {
  if (semitones === 0) return xmlText;
  try {
    const doc = new DOMParser().parseFromString(xmlText, 'application/xml');

    const origFifths = parseInt(doc.querySelector('key fifths')?.textContent ?? '0', 10);
    const newFifths = transposeKey(origFifths, semitones);
    doc.querySelectorAll('key fifths').forEach((el) => { el.textContent = newFifths; });

    const CHROMATIC = newFifths < 0 ? CHROMATIC_FLAT : CHROMATIC_SHARP;

    doc.querySelectorAll('note').forEach((note) => {
      if (note.querySelector('rest')) return;
      const pitch = note.querySelector('pitch');
      if (!pitch) return;
      const stepEl = pitch.querySelector('step');
      const alterEl = pitch.querySelector('alter');
      const octaveEl = pitch.querySelector('octave');
      if (!stepEl || !octaveEl) return;

      const alter = alterEl ? parseFloat(alterEl.textContent) : 0;
      const octave = parseInt(octaveEl.textContent, 10);
      const midi = (octave + 1) * 12 + STEP_SEMITONES[stepEl.textContent] + alter;
      const newMidi = midi + semitones;
      const newNote = CHROMATIC[((newMidi % 12) + 12) % 12];

      stepEl.textContent = newNote.step;
      octaveEl.textContent = Math.floor(newMidi / 12) - 1;

      if (newNote.alter !== 0) {
        if (alterEl) {
          alterEl.textContent = newNote.alter;
        } else {
          const el = doc.createElement('alter');
          el.textContent = newNote.alter;
          stepEl.after(el);
        }
      } else if (alterEl) {
        alterEl.remove();
      }
    });

    return new XMLSerializer().serializeToString(doc);
  } catch {
    return xmlText;
  }
}

export function injectSolfege(xmlText) {
  try {
    const doc = new DOMParser().parseFromString(xmlText, 'application/xml');
    doc.querySelectorAll('note').forEach((note) => {
      if (note.querySelector('rest') || note.querySelector('lyric')) return;
      const pitch = note.querySelector('pitch');
      if (!pitch) return;
      const step = pitch.querySelector('step')?.textContent;
      if (!step || !STEP_TO_SOLFEGE[step]) return;

      let syllable = STEP_TO_SOLFEGE[step];
      const alter = parseFloat(pitch.querySelector('alter')?.textContent ?? '0');
      if (alter > 0) syllable += '♯';
      else if (alter < 0) syllable += '♭';

      const lyric = doc.createElement('lyric');
      lyric.setAttribute('number', '1');
      const syllabic = doc.createElement('syllabic');
      syllabic.textContent = 'single';
      const text = doc.createElement('text');
      text.textContent = syllable;
      lyric.appendChild(syllabic);
      lyric.appendChild(text);
      note.appendChild(lyric);
    });
    return new XMLSerializer().serializeToString(doc);
  } catch { return xmlText; }
}

/* osmd-audio-player fails to match instrument names containing brackets
 * ("Acoustic Guitar (nylon)") and silently falls back to piano. Declaring an
 * explicit midi-instrument on the score-part avoids that path. */
export function injectGuitarMidi(xmlText) {
  try {
    const doc = new DOMParser().parseFromString(xmlText, 'application/xml');
    doc.querySelectorAll('score-part').forEach((part) => {
      if (part.querySelector('midi-instrument')) return;
      const partId = part.getAttribute('id') ?? 'P1';
      const midi = doc.createElement('midi-instrument');
      midi.setAttribute('id', `${partId}-I1`);
      const ch = doc.createElement('midi-channel'); ch.textContent = '1';
      const prog = doc.createElement('midi-program'); prog.textContent = '26';
      midi.appendChild(ch);
      midi.appendChild(prog);
      part.appendChild(midi);
    });
    return new XMLSerializer().serializeToString(doc);
  } catch { return xmlText; }
}

/** Order matters: guitar MIDI → transpose → solfège. */
export function buildXml(originalXml, semitones, solfege, isTab = false) {
  let xml = originalXml;
  if (isTab) xml = injectGuitarMidi(xml);
  if (semitones !== 0) xml = transposeXML(xml, semitones);
  if (solfege && !isTab) xml = injectSolfege(xml);
  return xml;
}
