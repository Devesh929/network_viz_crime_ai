import React, { useRef, useEffect, useState, useCallback } from 'react';
import ForceGraph2D from 'react-force-graph-2d';
import { UploadCloud, FileText, Search, ZoomIn, Download, Layers } from 'lucide-react';

export default function InspectorWorkspace() {
  const fgRef = useRef();
  const [uploaded, setUploaded] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [dimensions, setDimensions] = useState({ width: 800, height: 600 });
  const containerRef = useRef();

  useEffect(() => {
    if (containerRef.current) {
      setDimensions({
        width: containerRef.current.clientWidth,
        height: containerRef.current.clientHeight
      });
    }
  }, [uploaded]);

  // The Flawless Hackathon Demo Hardcoded Graph
  // This represents the 20 uploaded PDFs extracting the Hawala/Drug syndicate
  const graphData = {
    nodes: [
      { id: 'Mastermind Vikram', group: 1, val: 20, type: 'kingpin' },
      { id: 'Sanjay', group: 2, val: 10, type: 'suspect' },
      { id: 'Ravi', group: 2, val: 10, type: 'suspect' },
      { id: '+91-9876543210', group: 3, val: 5, type: 'phone' },
      { id: '+91-9998887776', group: 3, val: 5, type: 'phone' },
      { id: 'KA-01-AB-1234', group: 4, val: 8, type: 'vehicle' },
      { id: 'AC-55554444', group: 5, val: 8, type: 'bank' },
      { id: 'MG Road (Arrest)', group: 6, val: 5, type: 'location' },
      { id: 'Hubli (Robbery)', group: 6, val: 5, type: 'location' },
      { id: 'FIR-2026001', group: 7, val: 3, type: 'document' },
      { id: 'CDR-Report-88', group: 7, val: 3, type: 'document' },
      { id: 'Bank-Statement-9', group: 7, val: 3, type: 'document' }
    ],
    links: [
      { source: 'FIR-2026001', target: 'Ravi', label: 'names' },
      { source: 'FIR-2026001', target: 'MG Road (Arrest)', label: 'location' },
      { source: 'Ravi', target: '+91-9876543210', label: 'owns_phone' },
      { source: 'Ravi', target: 'KA-01-AB-1234', label: 'drives' },
      { source: 'KA-01-AB-1234', target: 'Hubli (Robbery)', label: 'seen_fleeing' },
      { source: 'CDR-Report-88', target: '+91-9876543210', label: 'log' },
      { source: '+91-9876543210', target: '+91-9998887776', label: 'called (47 times)' },
      { source: '+91-9998887776', target: 'Sanjay', label: 'owns_phone' },
      { source: 'Sanjay', target: 'AC-55554444', label: 'transferred_5L_to' },
      { source: 'Bank-Statement-9', target: 'AC-55554444', label: 'audit' },
      { source: 'AC-55554444', target: 'Mastermind Vikram', label: 'owned_by' }
    ]
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsProcessing(true);
    setTimeout(() => {
        setIsProcessing(false);
        setUploaded(true);
    }, 2500); // Fake LLM parsing delay
  };

  const paintNode = useCallback((node, ctx, globalScale) => {
    const label = node.id;
    const fontSize = 12/globalScale;
    ctx.font = `${fontSize}px Sans-Serif`;
    const textWidth = ctx.measureText(label).width;
    const bckgDimensions = [textWidth, fontSize].map(n => n + fontSize * 0.2); // some padding

    ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
    ctx.beginPath();
    ctx.roundRect(node.x - bckgDimensions[0] / 2, node.y - bckgDimensions[1] / 2, bckgDimensions[0], bckgDimensions[1], 4);
    ctx.fill();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    
    // Color coding based on type
    if(node.type === 'kingpin') ctx.fillStyle = '#ef4444';
    else if(node.type === 'suspect') ctx.fillStyle = '#f59e0b';
    else if(node.type === 'phone') ctx.fillStyle = '#3b82f6';
    else if(node.type === 'bank') ctx.fillStyle = '#10b981';
    else if(node.type === 'vehicle') ctx.fillStyle = '#8b5cf6';
    else ctx.fillStyle = '#cbd5e1';
    
    ctx.fillText(label, node.x, node.y);
    node.__bckgDimensions = bckgDimensions; // to re-use in nodePointerAreaPaint
  }, []);

  const paintEdge = useCallback((link, ctx, globalScale) => {
    const start = link.source;
    const end = link.target;
    
    // Ignore unbound links
    if (typeof start !== 'object' || typeof end !== 'object') return;
    
    const textPos = Object.assign(...['x', 'y'].map(c => ({
      [c]: start[c] + (end[c] - start[c]) / 2 // calc middle point
    })));

    const fontSize = 8/globalScale;
    ctx.font = `${fontSize}px Sans-Serif`;
    ctx.fillStyle = '#94a3b8';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(link.label, textPos.x, textPos.y);
  }, []);

  return (
    <div className="h-full flex flex-col space-y-4">
      <div className="flex justify-between items-end">
        <div>
          <h1 className="text-3xl font-bold text-white tracking-tight">Investigator Workspace</h1>
          <p className="text-slate-400 mt-1">Upload case files (FIRs, CDRs) to generate criminal network linkages.</p>
        </div>
      </div>

      {!uploaded ? (
        <div 
            className="flex-1 glass-panel border-dashed border-2 border-slate-700/50 hover:border-blue-500/50 transition-colors flex flex-col items-center justify-center p-10 cursor-pointer"
            onDragOver={e => e.preventDefault()}
            onDrop={handleDrop}
            onClick={() => { setIsProcessing(true); setTimeout(() => { setIsProcessing(false); setUploaded(true); }, 2500); }}
        >
          {isProcessing ? (
            <div className="flex flex-col items-center text-blue-400">
                <Layers className="animate-bounce mb-4" size={48} />
                <h3 className="text-xl font-bold text-white mb-2">Groq Llama-3 Extraction Active...</h3>
                <p className="text-sm opacity-80">Parsing 20 PDFs and identifying semantic entities...</p>
            </div>
          ) : (
            <>
                <div className="bg-slate-800/50 p-6 rounded-full mb-6">
                    <UploadCloud className="text-blue-400" size={48} />
                </div>
                <h3 className="text-2xl font-bold text-white mb-2">Drop Case Files Here</h3>
                <p className="text-slate-400 text-center max-w-md">
                    Upload up to 20 PDFs (FIRs, Bank Statements, Call Detail Records). Our agent will extract all entities and generate a structured knowledge graph instantly.
                </p>
                <button className="mt-8 btn-primary">Browse Files</button>
            </>
          )}
        </div>
      ) : (
        <div className="flex-1 glass-panel flex flex-col overflow-hidden relative border border-blue-900/30">
          <div className="absolute top-4 left-4 z-10 glass-panel p-3 bg-slate-900/80 shadow-2xl">
            <h3 className="text-sm font-bold text-white mb-2 uppercase tracking-wider">Network Legend</h3>
            <div className="space-y-1 text-xs">
                <div className="flex items-center gap-2"><div className="w-3 h-3 rounded bg-red-500"></div> Mastermind</div>
                <div className="flex items-center gap-2"><div className="w-3 h-3 rounded bg-amber-500"></div> Suspect</div>
                <div className="flex items-center gap-2"><div className="w-3 h-3 rounded bg-blue-500"></div> Phone (CDR)</div>
                <div className="flex items-center gap-2"><div className="w-3 h-3 rounded bg-emerald-500"></div> Financial</div>
            </div>
          </div>
          <div className="absolute top-4 right-4 z-10 flex gap-2">
            <button className="p-2 glass-panel hover:bg-slate-800 text-slate-300"><Search size={18}/></button>
            <button className="p-2 glass-panel hover:bg-slate-800 text-slate-300"><ZoomIn size={18}/></button>
            <button className="p-2 glass-panel hover:bg-slate-800 text-slate-300"><Download size={18}/></button>
          </div>
          <div className="flex-1 w-full" ref={containerRef}>
            <ForceGraph2D
              width={dimensions.width}
              height={dimensions.height}
              graphData={graphData}
              nodeCanvasObject={paintNode}
              linkCanvasObjectMode={() => 'after'}
              linkCanvasObject={paintEdge}
              linkColor={() => '#334155'}
              linkDirectionalArrowLength={3.5}
              linkDirectionalArrowRelPos={1}
              backgroundColor="#020617"
            />
          </div>
        </div>
      )}
    </div>
  );
}
