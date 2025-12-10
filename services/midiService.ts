import { useEffect, useState } from 'react';

export const useMidi = () => {
  const [midiAccess, setMidiAccess] = useState<MIDIAccess | null>(null);
  const [inputs, setInputs] = useState<MIDIInput[]>([]);
  const [selectedInputId, setSelectedInputId] = useState<string>('');
  const [lastNote, setLastNote] = useState<{ note: number, velocity: number } | null>(null);

  useEffect(() => {
    if (navigator.requestMIDIAccess) {
      navigator.requestMIDIAccess()
        .then(onMIDISuccess, onMIDIFailure);
    } else {
      console.warn("WebMIDI is not supported in this browser.");
    }
  }, []);

  function onMIDISuccess(access: MIDIAccess) {
    setMidiAccess(access);
    updateInputs(access);
    
    access.onstatechange = (e) => {
       updateInputs(access);
    };
  }

  function onMIDIFailure() {
    console.error("Could not access your MIDI devices.");
  }

  function updateInputs(access: MIDIAccess) {
    const inputsArr = Array.from(access.inputs.values()) as MIDIInput[];
    setInputs(inputsArr);
    if (inputsArr.length > 0 && !selectedInputId) {
        setSelectedInputId(inputsArr[0].id);
    }
  }

  useEffect(() => {
    if (!midiAccess || !selectedInputId) return;

    const input = midiAccess.inputs.get(selectedInputId);
    if (!input) return;

    const handleMidiMessage = (event: MIDIMessageEvent) => {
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