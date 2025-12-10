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
  const lastRenderedPage = useRef<number>(-1);

  // Constants for Pagination
  const NOTES_PER_BAR = 4;
  const BARS_PER_PAGE = 8; // 2 systems of 4 bars usually
  const NOTES_PER_PAGE = NOTES_PER_BAR * BARS_PER_PAGE;

  // Initialize OSMD when XML changes
  useEffect(() => {
    if (!containerRef.current || !musicXml) return;

    // Reset page tracking
    lastRenderedPage.current = -1;
    setIsReady(false);

    // Cleanup previous instance
    if (osmdRef.current) {
      try {
        containerRef.current.innerHTML = '';
      } catch (e) {
        console.warn("Cleanup error", e);
      }
      osmdRef.current = null;
    }

    if (!OpenSheetMusicDisplay) return;

    try {
        const osmd = new OpenSheetMusicDisplay(containerRef.current, {
          autoResize: true,
          backend: "svg",
          drawingParameters: "compacttight",
          drawTitle: false,
          drawPartNames: false,
          followCursor: false, // We handle cursor manually via coloring
        });

        osmdRef.current = osmd;

        const loadScore = async () => {
            try {
                await osmd.load(musicXml);
                // Initial render will be handled by the pagination effect
                setIsReady(true);
            } catch (e) {
                console.error("OSMD Load Error", e);
            }
        };

        loadScore();
    } catch (e) {
        console.error("OSMD Initialization Error", e);
    }
  }, [musicXml]);

  // Handle Pagination & Coloring
  useEffect(() => {
    if (!osmdRef.current || !isReady) return;

    const osmd = osmdRef.current;
    
    // Calculate which page we should be on
    // If cursorIndex is at the end (finished), keep showing the last page
    const effectiveIndex = Math.min(cursorIndex, noteColors.length - 1);
    const targetPage = Math.max(0, Math.floor(effectiveIndex / NOTES_PER_PAGE));

    // 1. Handle Rendering (Pagination)
    if (lastRenderedPage.current !== targetPage) {
        try {
            const startMeasure = (targetPage * BARS_PER_PAGE) + 1; // 1-based
            const endMeasure = startMeasure + BARS_PER_PAGE - 1;

            osmd.setOptions({
                drawFromMeasureNumber: startMeasure,
                drawUpToMeasureNumber: endMeasure
            });
            osmd.render();
            lastRenderedPage.current = targetPage;
        } catch (e) {
            console.error("OSMD Render Error", e);
        }
    }

    // 2. Handle Coloring
    // We must iterate through the entire score model to keep our 'noteIdx' in sync with 'cursorIndex'
    // even if some measures are not currently drawn.
    const cursor = osmd.cursor;
    if (!cursor) return;

    try {
        cursor.reset();
        
        let noteIdx = 0;
        
        // Iterate while there are notes in the music XML model
        while (!cursor.Iterator.EndReached) {
             // Stop if we exceeded our data (sanity check)
             if (noteIdx >= noteColors.length) break;

             // Only attempt to color if the notes are visually rendered (on current page)
             // GNotesUnderCursor() returns the graphical elements. If the measure isn't drawn, this should be empty/null.
             let gNotes: any[] = [];
             try {
                // Ensure function exists
                if (typeof cursor.GNotesUnderCursor === 'function') {
                    gNotes = cursor.GNotesUnderCursor();
                }
             } catch (err) {
                 // Ignore errors if cursor is in weird state
             }

             if (gNotes && gNotes.length > 0) {
                 // Determine Color
                 let color = '#000000'; // Default Black (Future)
                 
                 if (noteIdx < cursorIndex) {
                     // Past Notes
                     color = noteColors[noteIdx] === 'correct' ? '#4ade80' : '#fb7185'; // Green-400 : Rose-400
                 } else if (noteIdx === cursorIndex) {
                     // Current Target
                     color = '#3b82f6'; // Blue-500
                 }

                 // Apply Color
                 gNotes.forEach(n => {
                     try {
                         const svgEl = (n as any).getSVGGElement();
                         if (svgEl) {
                             svgEl.setAttribute('fill', color);
                             svgEl.setAttribute('stroke', color);
                         }
                     } catch (e) { /* Ignore SVG access errors */ }
                 });
             }

             cursor.next();
             noteIdx++;
        }

    } catch (err) {
        console.error("Coloring Error", err);
    }

  }, [cursorIndex, noteColors, isReady, isReady]); 
  // Added isReady twice just to force update if needed, but dependency logic is sound.

  return (
    <div className="w-full bg-white rounded-xl shadow-md p-4 overflow-hidden relative min-h-[350px]">
        {!isReady && (
            <div className="absolute inset-0 flex items-center justify-center text-slate-400 animate-pulse">
                Loading Score...
            </div>
        )}
      <div ref={containerRef} className="w-full h-full" />
    </div>
  );
};