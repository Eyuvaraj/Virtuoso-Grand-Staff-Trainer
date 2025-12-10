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
  const prevCursorIndex = useRef(0);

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
        });

        osmdRef.current = osmd;

        const loadScore = async () => {
            try {
                await osmd.load(musicXml);
                osmd.render();
                osmd.cursor.show();
                setIsReady(true);
                prevCursorIndex.current = 0;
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

  // Sync Cursor and Color Notes
  useEffect(() => {
    if (!osmdRef.current || !isReady) return;
    
    const cursor = osmdRef.current.cursor;
    if (!cursor) return;

    try {
        // Reset condition
        if (cursorIndex === 0 && prevCursorIndex.current !== 0) {
            cursor.reset();
            cursor.show();
            prevCursorIndex.current = 0;
            return;
        }

        // Incremental Update
        // If we moved forward by 1, color the PREVIOUS note (the one we just played)
        if (cursorIndex === prevCursorIndex.current + 1) {
            // We are currently at prevCursorIndex (visually), about to move to cursorIndex.
            // So we color the notes under the CURRENT cursor before moving.
            
            const status = noteColors[prevCursorIndex.current];
            if (status) {
                try {
                    // Use GNotesUnderCursor to get the GraphicalNotes which have access to SVG elements
                    const gNotes = cursor.GNotesUnderCursor();
                    if (gNotes && Array.isArray(gNotes)) {
                        const color = status === 'correct' ? '#4ade80' : '#f43f5e'; // Tailwind green-400 : rose-500
                        
                        gNotes.forEach(n => {
                            // Safety check for SVG element access
                            try {
                                // Fix: OSMD method for getting SVG element is getSVGGElement (double G)
                                const svgElement = n.getSVGGElement();
                                if (svgElement) {
                                    svgElement.setAttribute('fill', color);
                                    // Also set stroke to ensure visibility for hollow notes or stems if needed
                                    svgElement.setAttribute('stroke', color);
                                }
                            } catch (elemErr) {
                                console.warn("Could not color individual note element", elemErr);
                            }
                        });
                    }
                } catch (gNoteErr) {
                    console.warn("Error accessing GNotesUnderCursor", gNoteErr);
                }
            }

            cursor.next();
            prevCursorIndex.current = cursorIndex;
        } 
        // Fallback for non-incremental jumps
        else if (cursorIndex !== prevCursorIndex.current) {
            cursor.reset();
            for(let i=0; i<cursorIndex; i++) {
                 cursor.next();
            }
            prevCursorIndex.current = cursorIndex;
        }
    } catch (err) {
        console.error("Error updating cursor/coloring notes", err);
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