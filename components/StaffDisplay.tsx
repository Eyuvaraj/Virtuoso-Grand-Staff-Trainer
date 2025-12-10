import React, { useEffect, useRef, useState } from 'react';
import { OpenSheetMusicDisplay } from 'opensheetmusicdisplay';

interface StaffDisplayProps {
  musicXml: string;
  cursorIndex: number; 
}

export const StaffDisplay: React.FC<StaffDisplayProps> = ({ musicXml, cursorIndex }) => {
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
      containerRef.current.innerHTML = '';
      osmdRef.current = null;
    }

    if (!OpenSheetMusicDisplay) return;

    try {
        const osmd = new OpenSheetMusicDisplay(containerRef.current, {
          autoResize: true,
          backend: "svg",
          drawTitle: false,
          drawPartNames: false,
          followCursor: false, // Strictly disable cursor
        });

        osmdRef.current = osmd;

        const loadScore = async () => {
            try {
                await osmd.load(musicXml);
                osmd.render(); // Initial render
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

  // Handle Pagination
  useEffect(() => {
    if (!osmdRef.current || !isReady) return;

    const osmd = osmdRef.current;
    
    // Calculate which page we should be on
    const targetPage = Math.max(0, Math.floor(cursorIndex / NOTES_PER_PAGE));

    // Handle Rendering (Pagination)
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
  }, [cursorIndex, isReady]);

  return (
    <div className="w-full bg-white rounded-xl shadow-md p-4 overflow-hidden relative min-h-[350px]">
        {!isReady && (
            <div className="absolute inset-0 flex items-center justify-center text-slate-400 animate-pulse bg-white z-10">
                Loading Score...
            </div>
        )}
      <div ref={containerRef} className="w-full h-full" />
    </div>
  );
};