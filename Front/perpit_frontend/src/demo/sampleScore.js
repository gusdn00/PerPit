/* A short, valid MusicXML score so the viewer renders something real in
 * demo mode. Built programmatically to keep the file readable. */

const DURATIONS = { whole: 4, half: 2, quarter: 1 };

function noteXml({ step, octave, alter, type = 'quarter', rest = false }) {
  const duration = DURATIONS[type];
  if (rest) {
    return `<note><rest/><duration>${duration}</duration><type>${type}</type></note>`;
  }
  const alterXml = alter ? `<alter>${alter}</alter>` : '';
  return (
    '<note>'
    + `<pitch><step>${step}</step>${alterXml}<octave>${octave}</octave></pitch>`
    + `<duration>${duration}</duration><type>${type}</type>`
    + '</note>'
  );
}

function measureXml(number, notes, withAttributes = false) {
  const attributes = withAttributes
    ? '<attributes>'
      + '<divisions>1</divisions>'
      + '<key><fifths>0</fifths><mode>major</mode></key>'
      + '<time><beats>4</beats><beat-type>4</beat-type></time>'
      + '<clef><sign>G</sign><line>2</line></clef>'
      + '</attributes>'
      + '<direction placement="above"><direction-type><metronome>'
      + '<beat-unit>quarter</beat-unit><per-minute>96</per-minute>'
      + '</metronome></direction-type><sound tempo="96"/></direction>'
    : '';
  return `<measure number="${number}">${attributes}${notes.map(noteXml).join('')}</measure>`;
}

const MEASURES = [
  [{ step: 'C', octave: 4 }, { step: 'D', octave: 4 }, { step: 'E', octave: 4 }, { step: 'F', octave: 4 }],
  [{ step: 'G', octave: 4 }, { step: 'A', octave: 4 }, { step: 'B', octave: 4 }, { step: 'C', octave: 5 }],
  [{ step: 'B', octave: 4 }, { step: 'G', octave: 4 }, { step: 'E', octave: 4, type: 'half' }],
  [{ step: 'F', octave: 4 }, { step: 'E', octave: 4 }, { step: 'D', octave: 4 }, { step: 'C', octave: 4 }],
  [{ step: 'E', octave: 4 }, { step: 'F', octave: 4, alter: 1 }, { step: 'G', octave: 4, type: 'half' }],
  [{ step: 'A', octave: 4 }, { step: 'G', octave: 4 }, { step: 'F', octave: 4 }, { step: 'E', octave: 4 }],
  [{ step: 'D', octave: 4, type: 'half' }, { step: 'G', octave: 4, type: 'half' }],
  [{ step: 'C', octave: 4, type: 'whole' }],
];

export default function sampleScore(title = '샘플 악보') {
  const body = MEASURES
    .map((notes, i) => measureXml(i + 1, notes, i === 0))
    .join('');

  return `<?xml version="1.0" encoding="UTF-8"?>
<score-partwise version="3.1">
  <work><work-title>${title}</work-title></work>
  <part-list>
    <score-part id="P1">
      <part-name>Piano</part-name>
      <score-instrument id="P1-I1"><instrument-name>Piano</instrument-name></score-instrument>
      <midi-instrument id="P1-I1"><midi-channel>1</midi-channel><midi-program>1</midi-program></midi-instrument>
    </score-part>
  </part-list>
  <part id="P1">${body}</part>
</score-partwise>`;
}
