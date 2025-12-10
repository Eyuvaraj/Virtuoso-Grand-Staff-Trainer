import React, { useEffect, useRef, useState } from 'react';
import { OpenSheetMusicDisplay } from 'opensheetmusicdisplay';
import { NoteStatus } from '../types';

interface StaffDisplayProps {
  musicXml: string;
  cursorIndex: number; 
  noteColors: NoteStatus[];
}

export const StaffDisplay: React.FC<StaffDisplayProps> = ({ musicXml, cursorIndex, noteColors }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const osmdRef = useRef<OpenSheetMusicDisplay | null>(null);
  const [isReady, setIsReady] = useState(false);

  // Initialize OSMD
  useEffect(() => {
    if (!containerRef.current) return;

    // Cleanup previous instance
    if (osmdRef.current) {
      try {
        containerRef.current.innerHTML = '';
      } catch (e) {
        console.warn("Cleanup error", e);
      }
      osmdRef.current = null;
    }

    // Safety: ensure OpenSheetMusicDisplay is loaded
    if (!OpenSheetMusicDisplay) {
        console.error("OpenSheetMusicDisplay library not loaded");
        return;
    }

    try {
        const osmd = new OpenSheetMusicDisplay(containerRef.current, {
          autoResize: true,
          backend: "svg",
          drawingParameters: "compacttight",
          drawTitle: false,
          drawPartNames: false,
          // We handle cursor manually via coloring, so we don't need the line
          followCursor: false, 
        });

        osmdRef.current = osmd;

        const loadScore = async () => {
            try {
                await osmd.load(musicXml);
                osmd.render();
                // Do NOT call cursor.show() to hide the vertical bar
                setIsReady(true);
            } catch (e) {
                console.error("OSMD Load Error", e);
                setIsReady(false);
            }
        };

        if (musicXml) {
            loadScore();
        }
    } catch (e) {
        console.error("OSMD Initialization Error", e);
    }
  }, [musicXml]);

  // Sync Colors (Current Note = Blue, Past = Green/Red)
  useEffect(() => {
    if (!osmdRef.current || !isReady) return;
    
    const cursor = osmdRef.current.cursor;
    if (!cursor) return;

    try {
        // Reset cursor to beginning to traverse the whole score
        cursor.reset();
        
        // Iterate through all notes in our state
        for (let i = 0; i < noteColors.length; i++) {
             // Safety: stop if OSMD has fewer notes than our state
             if (cursor.Iterator.EndReached) break;

             // Access Graphical Notes (SVG elements)
             // Check if function exists to avoid crash
             if (typeof cursor.GNotesUnderCursor === 'function') {
                const gNotes = cursor.GNotesUnderCursor();
                
                if (gNotes && Array.isArray(gNotes)) {
                    const status = noteColors[i];
                    let color = '#000000'; // Default Black

                    // Logic:
                    // Index < cursorIndex : Processed (Green/Red)
                    // Index === cursorIndex : Current Target (Blue)
                    // Index > cursorIndex : Future (Black)

                    if (i < cursorIndex) {
                         if (status === 'correct') color = '#4ade80'; // Tailwind green-400
                         else if (status === 'wrong') color = '#fb7185'; // Tailwind rose-400
                    } else if (i === cursorIndex) {
                         color = '#60a5fa'; // Tailwind blue-400 (Active Target)
                    }

                    gNotes.forEach(n => {
                        try {
                            // getSVGGElement returns the group <g> or element
                            const svgEl = (n as any).getSVGGElement();
                            if (svgEl) {
                                svgEl.setAttribute('fill', color);
                                // Setting stroke ensures stems/hollow notes are also colored
                                svgEl.setAttribute('stroke', color);
                            }
                        } catch (elemErr) {
                            console.warn("Could not access note SVG element", elemErr);
                        }
                    });
                }
             }

             // Move to next note
             cursor.next();
        }

    } catch (err) {
        console.error("Error updating note colors", err);
    }

  }, [cursorIndex, isReady, noteColors]);

  return (
    <div className="w-full bg-white rounded-xl shadow-md p-4 overflow-hidden relative min-h-[300px]">
        {!isReady && (
            <div className="absolute inset-0 flex items-center justify-center text-slate-400">
                Generating Score...
            </div>
        )}
      <div ref={containerRef} className="w-full h-full" />
    </div>
  );
};