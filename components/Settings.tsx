import React, { useMemo } from 'react';
import { GameSettings, KEYS, NOTE_OPTIONS } from '../types';

interface SettingsProps {
  settings: GameSettings;
  onChange: (s: GameSettings) => void;
  disabled: boolean;
}

export const Settings: React.FC<SettingsProps> = ({ settings, onChange, disabled }) => {
  const handleChange = (field: keyof GameSettings, value: any) => {
    onChange({ ...settings, [field]: value });
  };

  // Helpers to parse MIDI to Name/Octave
  const parseMidi = (midi: number) => {
    const octave = Math.floor(midi / 12) - 1;
    const pitch = midi % 12;
    // Basic mapping, treating flats/sharps generically for selection
    const name = ["C", "C#", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"][pitch] || "C";
    return { name, octave };
  };

  // Convert selection back to MIDI
  const toMidi = (name: string, octave: number) => {
    const pitchMap: Record<string, number> = {
        "C": 0, "C#": 1, "D": 2, "Eb": 3, "E": 4, "F": 5, "F#": 6, "G": 7, "Ab": 8, "A": 9, "Bb": 10, "B": 11
    };
    return (octave + 1) * 12 + (pitchMap[name] || 0);
  };

  const startNote = useMemo(() => parseMidi(settings.minMidi), [settings.minMidi]);
  const endNote = useMemo(() => parseMidi(settings.maxMidi), [settings.maxMidi]);

  const handleStartChange = (type: 'name' | 'octave', val: string | number) => {
      const newName = type === 'name' ? val as string : startNote.name;
      const newOct = type === 'octave' ? Number(val) : startNote.octave;
      const midi = toMidi(newName, newOct);
      if (midi < settings.maxMidi) {
          handleChange('minMidi', midi);
      }
  };

  const handleEndChange = (type: 'name' | 'octave', val: string | number) => {
      const newName = type === 'name' ? val as string : endNote.name;
      const newOct = type === 'octave' ? Number(val) : endNote.octave;
      const midi = toMidi(newName, newOct);
      if (midi > settings.minMidi) {
          handleChange('maxMidi', midi);
      }
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-4 bg-white p-4 rounded-lg shadow-sm border border-slate-200">
      
      {/* Key Signature */}
      <div className="flex flex-col">
        <label className="text-xs font-semibold text-slate-500 uppercase mb-1">Key Signature</label>
        <select 
          disabled={disabled}
          value={settings.keySignature}
          onChange={(e) => handleChange('keySignature', e.target.value)}
          className="border border-slate-300 rounded p-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none disabled:opacity-50"
        >
          {KEYS.map(k => (
            <option key={k.value} value={k.value}>{k.label}</option>
          ))}
        </select>
      </div>

      {/* Bars */}
      <div className="flex flex-col">
        <label className="text-xs font-semibold text-slate-500 uppercase mb-1">Length (Bars)</label>
        <select 
          disabled={disabled}
          value={settings.bars}
          onChange={(e) => handleChange('bars', parseInt(e.target.value))}
          className="border border-slate-300 rounded p-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none disabled:opacity-50"
        >
          {[4, 8, 12, 16, 24, 32].map(n => (
            <option key={n} value={n}>{n} Bars</option>
          ))}
        </select>
      </div>

      {/* Tempo */}
      <div className="flex flex-col">
        <label className="text-xs font-semibold text-slate-500 uppercase mb-1">Tempo ({settings.tempo} BPM)</label>
        <input 
            type="range"
            min="40"
            max="200"
            step="5"
            disabled={disabled}
            value={settings.tempo}
            onChange={(e) => handleChange('tempo', parseInt(e.target.value))}
            className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer disabled:opacity-50"
        />
      </div>

      {/* Range Controls */}
      <div className="flex flex-col md:col-span-1">
          {/* Just spacing/layout wrapper if needed, or combine logic */}
         <div className="grid grid-cols-2 gap-2">
            {/* Start Range */}
            <div className="flex flex-col">
                <label className="text-xs font-semibold text-slate-500 uppercase mb-1">Lowest</label>
                <div className="flex space-x-1">
                    <select 
                        disabled={disabled}
                        value={startNote.name}
                        onChange={(e) => handleStartChange('name', e.target.value)}
                        className="w-1/2 border border-slate-300 rounded p-1 text-xs focus:ring-2 focus:ring-indigo-500 outline-none disabled:opacity-50"
                    >
                        {NOTE_OPTIONS.map(n => <option key={n} value={n}>{n}</option>)}
                    </select>
                    <select 
                        disabled={disabled}
                        value={startNote.octave}
                        onChange={(e) => handleStartChange('octave', e.target.value)}
                        className="w-1/2 border border-slate-300 rounded p-1 text-xs focus:ring-2 focus:ring-indigo-500 outline-none disabled:opacity-50"
                    >
                        {[1, 2, 3, 4, 5, 6].map(n => <option key={n} value={n}>{n}</option>)}
                    </select>
                </div>
            </div>

            {/* End Range */}
            <div className="flex flex-col">
                <label className="text-xs font-semibold text-slate-500 uppercase mb-1">Highest</label>
                <div className="flex space-x-1">
                    <select 
                        disabled={disabled}
                        value={endNote.name}
                        onChange={(e) => handleEndChange('name', e.target.value)}
                        className="w-1/2 border border-slate-300 rounded p-1 text-xs focus:ring-2 focus:ring-indigo-500 outline-none disabled:opacity-50"
                    >
                        {NOTE_OPTIONS.map(n => <option key={n} value={n}>{n}</option>)}
                    </select>
                    <select 
                        disabled={disabled}
                        value={endNote.octave}
                        onChange={(e) => handleEndChange('octave', e.target.value)}
                        className="w-1/2 border border-slate-300 rounded p-1 text-xs focus:ring-2 focus:ring-indigo-500 outline-none disabled:opacity-50"
                    >
                        {[2, 3, 4, 5, 6, 7].map(n => <option key={n} value={n}>{n}</option>)}
                    </select>
                </div>
            </div>
         </div>
      </div>

    </div>
  );
};