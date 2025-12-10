import { NoteDefinition, KEYS } from '../types';

// Scale intervals (Major)
const MAJOR_SCALE_INTERVALS = [0, 2, 4, 5, 7, 9, 11];

// Helper to determine MIDI number from Key starting point
const getBaseNoteFromKey = (key: string): number => {
    // Arbitrary anchor for pitch class calculation (using C=0)
    const map: Record<string, number> = {
        "C": 0, "G": 7, "D": 2, "A": 9, "E": 4, "B": 11, "F#": 6,
        "F": 5, "Bb": 10, "Eb": 3, "Ab": 8, "Db": 1, "Gb": 6
    };
    return map[key] || 0;
};

// Helpers for Note Name conversion
const MIDI_NOTES_SHARP = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
const MIDI_NOTES_FLAT = ["C", "Db", "D", "Eb", "E", "F", "Gb", "G", "Ab", "A", "Bb", "B"];

export const getNoteName = (midi: number, useFlats: boolean = false): string => {
    const pitch = midi % 12;
    const names = useFlats ? MIDI_NOTES_FLAT : MIDI_NOTES_SHARP;
    return names[pitch];
};

export const getOctave = (midi: number): number => Math.floor(midi / 12) - 1; // MIDI 60 is C4

export const generateExercise = (
    keySignature: string,
    bars: number,
    minMidi: number,
    maxMidi: number
): NoteDefinition[] => {
    const notes: NoteDefinition[] = [];
    const notesPerBar = 4;
    const totalNotes = bars * notesPerBar;
    
    // Scale Logic
    const rootPitchClass = getBaseNoteFromKey(keySignature);
    const keyData = KEYS.find(k => k.value === keySignature);
    const isFlatKey = (keyData?.flats || 0) > 0;
    
    // Generate valid MIDI notes for this scale within range
    const validMidiNotes: number[] = [];
    
    // Iterate through every possible note in range and check if it belongs to scale
    for (let m = minMidi; m <= maxMidi; m++) {
        const pitchClass = m % 12;
        // Check if this pitch class exists in the Major scale relative to root
        // (pitchClass - root + 12) % 12 should be in [0, 2, 4, 5, 7, 9, 11]
        const interval = (pitchClass - rootPitchClass + 12) % 12;
        if (MAJOR_SCALE_INTERVALS.includes(interval)) {
            validMidiNotes.push(m);
        }
    }

    if (validMidiNotes.length === 0) {
        // Fallback if range is too small/invalid
        validMidiNotes.push(60); 
    }

    // Pick random notes
    for (let i = 0; i < totalNotes; i++) {
        const midi = validMidiNotes[Math.floor(Math.random() * validMidiNotes.length)];
        const pitchClass = midi % 12;
        
        // MusicXML Octave (C4 = 4)
        // MIDI 60 = C4. 60 / 12 = 5. So midi/12 - 1.
        const xmlOctave = Math.floor(midi / 12) - 1;
        
        // Strict Grand Staff Split
        // Middle C (60) and above -> Treble (Staff 1)
        // Below Middle C (59) -> Bass (Staff 2)
        const staff = midi < 60 ? 2 : 1;

        notes.push({
            midi,
            name: isFlatKey ? MIDI_NOTES_FLAT[pitchClass] : MIDI_NOTES_SHARP[pitchClass],
            octave: xmlOctave,
            duration: "quarter",
            staff
        });
    }

    return notes;
};

export const generateMusicXML = (notes: NoteDefinition[], key: string): string => {
    const keyData = KEYS.find(k => k.value === key);
    const fifths = (keyData?.sharps || 0) - (keyData?.flats || 0);
    
    const notesPerMeasure = 4;
    const measuresCount = Math.ceil(notes.length / notesPerMeasure);

    let xml = `<?xml version="1.0" encoding="UTF-8" standalone="no"?>
<!DOCTYPE score-partwise PUBLIC
    "-//Recordare//DTD MusicXML 3.1 Partwise//EN"
    "http://www.musicxml.org/dtds/partwise.dtd">
<score-partwise version="3.1">
  <part-list>
    <score-part id="P1">
      <part-name>Piano</part-name>
    </score-part>
  </part-list>
  <part id="P1">
`;

    for (let m = 0; m < measuresCount; m++) {
        xml += `    <measure number="${m + 1}">\n`;
        
        if (m === 0) {
            xml += `      <attributes>
        <divisions>1</divisions>
        <key>
          <fifths>${fifths}</fifths>
        </key>
        <time>
          <beats>4</beats>
          <beat-type>4</beat-type>
        </time>
        <staves>2</staves>
        <clef number="1">
          <sign>G</sign>
          <line>2</line>
        </clef>
        <clef number="2">
          <sign>F</sign>
          <line>4</line>
        </clef>
      </attributes>\n`;
        }

        for (let n = 0; n < notesPerMeasure; n++) {
            const index = m * notesPerMeasure + n;
            if (index >= notes.length) break; 
            
            const note = notes[index];
            const step = note.name.replace(/[#b]/, '');
            const alter = note.name.includes('#') ? 1 : note.name.includes('b') ? -1 : 0;
            
            // Note: For proper grand staff in OSMD without voices explicitly defined per staff,
            // relying on <staff> usually works but sometimes requires explicit voice.
            // We assign voice 1 to staff 1 and voice 5 to staff 2 (arbitrary separation standard in some exports)
            // or just Keep voice 1 and rely on staff.
            
            xml += `      <note>
        <pitch>
          <step>${step}</step>
          <alter>${alter}</alter>
          <octave>${note.octave}</octave>
        </pitch>
        <duration>1</duration>
        <type>quarter</type>
        <staff>${note.staff}</staff>
      </note>\n`;
        }
        
        xml += `    </measure>\n`;
    }

    xml += `  </part>
</score-partwise>`;

    return xml;
};
