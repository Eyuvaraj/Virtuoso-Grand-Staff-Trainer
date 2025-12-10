import { useEffect, useState } from 'react';

export const useMidi = () => {
  const [midiAccess, setMidiAccess] = useState<any>(null);
  const [inputs, setInputs] = useState<any[]>([]);
  const [selectedInputId, setSelectedInputId] = useState<string>('');
  const [lastNote, setLastNote] = useState<{ note: number, velocity: number } | null>(null);

  useEffect(() => {
    // Check for support safely
    if (navigator && 'requestMIDIAccess' in navigator) {
      (navigator as any).requestMIDIAccess()
        .then(onMIDISuccess, onMIDIFailure);
    } else {
      console.warn("WebMIDI is not supported in this browser.");
    }
  }, []);

  function onMIDISuccess(access: any) {
    setMidiAccess(access);
    updateInputs(access);
    
    access.onstatechange = (e: any) => {
       updateInputs(access);
    };
  }

  function onMIDIFailure() {
    console.error("Could not access your MIDI devices.");
  }

  function updateInputs(access: any) {
    const inputsArr = Array.from(access.inputs.values());
    setInputs(inputsArr);
    if (inputsArr.length > 0 && !selectedInputId) {
        setSelectedInputId((inputsArr[0] as any).id);
    }
  }

  useEffect(() => {
    if (!midiAccess || !selectedInputId) return;

    const input = midiAccess.inputs.get(selectedInputId);
    if (!input) return;

    const handleMidiMessage = (event: any) => {
        const [command, note, velocity] = event.data;
        
        // Note On (usually 144-159) with velocity > 0
        if ((command & 0xf0) === 0x90 && velocity > 0) {
            setLastNote({ note, velocity });
        }
    };

    input.onmidimessage = handleMidiMessage;

    return () => {
        input.onmidimessage = null;
    };
  }, [selectedInputId, midiAccess]);

  return {
    inputs,
    selectedInputId,
    setSelectedInputId,
    lastNote, // Exposes the most recent note event
    isConnected: !!midiAccess
  };
};