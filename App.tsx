
import React, { useState, useEffect, useCallback, useRef } from 'react';
import * as Tone from 'tone';
import { Settings } from './components/Settings';
import { StaffDisplay } from './components/StaffDisplay';
import { useMidi } from './services/midiService';
import { generateExercise, generateMusicXML } from './services/musicLogic';
import { GameSettings, NoteDefinition } from './types';

const INITIAL_SETTINGS: GameSettings = {
  keySignature: "C",
  bars: 4,
  minMidi: 48, // C3
  maxMidi: 72, // C5
  tempo: 90
};

export default function App() {
  const [settings, setSettings] = useState<GameSettings>(INITIAL_SETTINGS);
  const [active, setActive] = useState(false);
  const [notes, setNotes] = useState<NoteDefinition[]>([]);
  const [musicXml, setMusicXml] = useState<string>('');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [score, setScore] = useState({ correct: 0, mistakes: 0 });
  const [feedback, setFeedback] = useState<string>("Ready");
  const [timer, setTimer] = useState(0);
  
  // Metronome State
  const [isMetronomeOn, setIsMetronomeOn] = useState(false);
  const [metronomeVolume, setMetronomeVolume] = useState(-10); // dB

  // Audio Refs
  const synth = useRef<Tone.PolySynth | null>(null);
  const metroSynth = useRef<Tone.MembraneSynth | null>(null);
  const metroLoop = useRef<Tone.Sequence | null>(null);
  const metroVol = useRef<Tone.Volume | null>(null);

  // MIDI Hook
  const { inputs, selectedInputId, setSelectedInputId, lastNote } = useMidi();

  // Initialize Audio
  useEffect(() => {
    try {
        // Main Synth
        synth.current = new Tone.PolySynth(Tone.Synth).toDestination();
        
        // Metronome Setup
        metroVol.current = new Tone.Volume(metronomeVolume).toDestination();
        metroSynth.current = new Tone.MembraneSynth({
            pitchDecay: 0.008,
            octaves: 2,
            envelope: {
                attack: 0.0006,
                decay: 0.1,
                sustain: 0
            }
        }).connect(metroVol.current);

        // Metronome Sequence (4/4 Beat: Strong, Weak, Weak, Weak)
        // Using "C2" for strong beat, "G1" for weak beats
        metroLoop.current = new Tone.Sequence((time, note) => {
             metroSynth.current?.triggerAttackRelease(note, "32n", time);
        }, ["C2", "G1", "G1", "G1"], "4n");

        metroLoop.current.start(0);

    } catch (e) {
        console.error("Failed to initialize audio", e);
    }
    return () => {
        synth.current?.dispose();
        metroLoop.current?.dispose();
        metroSynth.current?.dispose();
        metroVol.current?.dispose();
    };
  }, []);

  // Update Metronome Settings
  useEffect(() => {
    Tone.Transport.bpm.value = settings.tempo;
  }, [settings.tempo]);

  useEffect(() => {
     if (metroVol.current) {
         metroVol.current.volume.value = metronomeVolume;
     }
  }, [metronomeVolume]);

  useEffect(() => {
    if (active && isMetronomeOn) {
        if (Tone.Transport.state !== 'started') Tone.Transport.start();
        // Muting handled by Volume node usually, but stopping Transport is safer for silence
    } else {
        Tone.Transport.stop();
    }
  }, [active, isMetronomeOn]);

  // Timer Logic
  useEffect(() => {
      let interval: any;
      if (active) {
          interval = setInterval(() => {
              setTimer(t => t + 1);
          }, 1000);
      }
      return () => clearInterval(interval);
  }, [active]);

  const formatTime = (seconds: number) => {
      const mins = Math.floor(seconds / 60);
      const secs = seconds % 60;
      return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // Generate Exercise
  const startExercise = useCallback(() => {
    const newNotes = generateExercise(settings.keySignature, settings.bars, settings.minMidi, settings.maxMidi);
    const xml = generateMusicXML(newNotes, settings.keySignature);
    
    setNotes(newNotes);
    setMusicXml(xml);
    setCurrentIndex(0);
    setScore({ correct: 0, mistakes: 0 });
    setFeedback("Start playing!");
    setTimer(0);
    setActive(true);

    if (Tone.context.state !== 'running') {
        Tone.start().catch(e => console.warn("Tone start failed", e));
    }
  }, [settings]);

  const stopExercise = () => {
    setActive(false);
    setFeedback("Stopped");
    setCurrentIndex(0);
  };

  // Handle MIDI Input Logic
  useEffect(() => {
    if (!active || !lastNote || currentIndex >= notes.length) return;

    // Safety check for lastNote data
    if (typeof lastNote.note !== 'number' || isNaN(lastNote.note)) return;

    const targetNote = notes[currentIndex];
    
    // Play user input sound
    try {
        const noteName = Tone.Frequency(lastNote.note, "midi").toNote();
        synth.current?.triggerAttackRelease(noteName, "8n");
    } catch (e) {
        console.warn("Audio feedback failed", e);
    }

    const isCorrect = lastNote.note === targetNote.midi;

    // Update Score
    setScore(prev => ({
        correct: prev.correct + (isCorrect ? 1 : 0),
        mistakes: prev.mistakes + (isCorrect ? 0 : 1)
    }));

    // Feedback Text
    setFeedback(isCorrect ? "Correct!" : "Missed!");

    // Advance to next note regardless of correctness
    if (currentIndex + 1 >= notes.length) {
        setFeedback("Exercise Complete!");
        setActive(false);
        setCurrentIndex(notes.length); // End
    } else {
        setCurrentIndex(prev => prev + 1);
    }
    
  }, [lastNote]); 

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center py-8 px-4">
      <header className="mb-8 text-center">
        <h1 className="text-4xl font-extrabold text-indigo-900 tracking-tight">Virtuoso</h1>
        <p className="text-slate-500 mt-2">Grand Staff Sight-Reading Trainer</p>
      </header>

      <div className="w-full max-w-5xl space-y-6">
        
        {/* Connection Status */}
        <div className="flex justify-between items-center bg-white p-3 rounded-lg shadow-sm border border-slate-200">
           <div className="flex items-center space-x-2">
                <div className={`w-3 h-3 rounded-full ${inputs.length > 0 ? 'bg-green-500' : 'bg-red-400'}`} />
                <span className="text-sm font-medium text-slate-700">
                    {inputs.length > 0 ? `${inputs.length} MIDI Device(s) Found` : "No MIDI Devices"}
                </span>
           </div>
           {inputs.length > 0 && (
               <select 
                value={selectedInputId} 
                onChange={(e) => setSelectedInputId(e.target.value)}
                className="text-sm border-slate-300 border rounded px-2 py-1"
               >
                   {inputs.map(input => (
                       <option key={input.id} value={input.id}>{input.name}</option>
                   ))}
               </select>
           )}
        </div>

        {/* Settings */}
        <Settings 
            settings={settings} 
            onChange={setSettings} 
            disabled={active}
        />

        {/* Metronome & Timer Controls */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Metronome */}
            <div className="bg-white p-3 rounded-lg shadow-sm border border-slate-200 flex items-center justify-between">
                <div className="flex items-center space-x-3">
                    <span className="text-xs font-bold text-slate-400 uppercase">Metronome</span>
                    <button 
                        onClick={() => setIsMetronomeOn(!isMetronomeOn)}
                        className={`px-3 py-1 rounded text-xs font-bold uppercase transition-colors ${isMetronomeOn ? 'bg-indigo-600 text-white' : 'bg-slate-200 text-slate-600'}`}
                    >
                        {isMetronomeOn ? 'ON' : 'OFF'}
                    </button>
                </div>
                <div className="flex items-center space-x-2 w-1/2">
                    <span className="text-xs text-slate-400">Vol</span>
                    <input 
                        type="range"
                        min="-40" max="0" step="1"
                        value={metronomeVolume}
                        onChange={(e) => setMetronomeVolume(Number(e.target.value))}
                        className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer"
                    />
                </div>
            </div>

            {/* Timer Display */}
            <div className="bg-white p-3 rounded-lg shadow-sm border border-slate-200 flex items-center justify-center space-x-2">
                <span className="text-xs font-bold text-slate-400 uppercase">Time</span>
                <span className="text-xl font-mono font-semibold text-slate-700">{formatTime(timer)}</span>
            </div>
        </div>

        {/* Main Display */}
        <div className="relative">
            {musicXml && (
                <StaffDisplay 
                    musicXml={musicXml} 
                    cursorIndex={currentIndex} 
                />
            )}
            
            {!musicXml && (
                <div className="bg-white rounded-xl shadow-md h-[350px] flex items-center justify-center text-slate-300 font-bold text-2xl border-2 border-dashed border-slate-200">
                    Press Start to Generate Sheet Music
                </div>
            )}
        </div>

        {/* Controls & Feedback */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
            
            {/* Score */}
            <div className="bg-white p-4 rounded-lg shadow-sm border border-slate-200 flex flex-col items-center">
                <span className="text-xs font-bold text-slate-400 uppercase">Score</span>
                <div className="flex items-end space-x-2 mt-1">
                    <span className="text-2xl font-bold text-green-600">{score.correct}</span>
                    <span className="text-sm text-slate-400">/</span>
                    <span className="text-lg font-medium text-slate-600">{notes.length > 0 ? notes.length : 0}</span>
                </div>
            </div>

            {/* Action Button */}
            <div className="flex justify-center">
                {!active ? (
                    <button 
                        onClick={startExercise}
                        className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 px-8 rounded-full shadow-lg transform transition hover:-translate-y-1 active:translate-y-0"
                    >
                        {musicXml ? "Restart" : "Start"}
                    </button>
                ) : (
                    <button 
                        onClick={stopExercise}
                        className="bg-rose-500 hover:bg-rose-600 text-white font-bold py-3 px-8 rounded-full shadow-lg"
                    >
                        Stop
                    </button>
                )}
            </div>

            {/* Feedback Text */}
            <div className={`p-4 rounded-lg shadow-sm flex items-center justify-center min-h-[80px] text-center transition-colors duration-300 ${
                feedback === 'Correct!' ? 'bg-green-600 text-white' : 
                feedback === 'Missed!' ? 'bg-rose-500 text-white' : 
                'bg-slate-800 text-white'
            }`}>
                <p className="text-lg font-medium">{feedback}</p>
            </div>

        </div>

      </div>
    </div>
  );
}
