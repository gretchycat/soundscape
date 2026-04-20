import { useState, useEffect, useRef, useCallback } from "react";

// ─── Noise generators ───────────────────────────────────────────────────────
function createNoiseBuffer(ctx, type = "white", duration = 4) {
  const sr = ctx.sampleRate;
  const len = sr * duration;
  const buf = ctx.createBuffer(1, len, sr);
  const data = buf.getChannelData(0);
  if (type === "white") {
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  } else if (type === "pink") {
    let b0=0,b1=0,b2=0,b3=0,b4=0,b5=0,b6=0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      b0=0.99886*b0+w*0.0555179; b1=0.99332*b1+w*0.0750759;
      b2=0.96900*b2+w*0.1538520; b3=0.86650*b3+w*0.3104856;
      b4=0.55000*b4+w*0.5329522; b5=-0.7616*b5-w*0.0168980;
      data[i]=(b0+b1+b2+b3+b4+b5+b6+w*0.5362)/5.512;
      b6=w*0.115926;
    }
  } else if (type === "brown") {
    let last = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      last = (last + 0.02 * w) / 1.02;
      data[i] = last * 3.5;
    }
  }
  return buf;
}

// ─── Layer definitions ───────────────────────────────────────────────────────
const LAYER_PRESETS = [
  { id: "white", label: "White Noise", icon: "≋", color: "#94a3b8", type: "noise", noiseType: "white" },
  { id: "pink",  label: "Pink Noise",  icon: "∿", color: "#c084fc", type: "noise", noiseType: "pink" },
  { id: "brown", label: "Brown Noise", icon: "≈", color: "#a16207", type: "noise", noiseType: "brown" },
  { id: "sine",  label: "Sine Wave",   icon: "∼", color: "#34d399", type: "osc",   wave: "sine" },
  { id: "tri",   label: "Triangle",    icon: "△", color: "#60a5fa", type: "osc",   wave: "triangle" },
  { id: "saw",   label: "Sawtooth",    icon: "⋀", color: "#fb923c", type: "osc",   wave: "sawtooth" },
  { id: "sq",    label: "Square",      icon: "⊓", color: "#f43f5e", type: "osc",   wave: "square" },
  { id: "bin",   label: "Binaural",    icon: "◑", color: "#fbbf24", type: "binaural" },
];

const FREQ_LABELS = ["Delta 2Hz","Theta 6Hz","Alpha 10Hz","Beta 20Hz","Gamma 40Hz"];
const FREQ_VALUES = [2, 6, 10, 20, 40];

// ─── Per-layer engine ────────────────────────────────────────────────────────
function buildLayerNodes(ctx, preset, params) {
  const gain = ctx.createGain();
  gain.gain.value = params.volume;
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = params.cutoff ?? 8000;
  filter.Q.value = 1;

  if (preset.type === "noise") {
    const buf = createNoiseBuffer(ctx, preset.noiseType);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    src.playbackRate.value = params.rate ?? 1;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start();
    return { src, gain, filter, stop: () => src.stop() };
  }

  if (preset.type === "osc") {
    const osc = ctx.createOscillator();
    osc.type = preset.wave;
    osc.frequency.value = params.freq ?? 110;
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    return { src: osc, gain, filter, stop: () => osc.stop() };
  }

  if (preset.type === "binaural") {
    const merger = ctx.createChannelMerger(2);
    const left = ctx.createOscillator();
    const right = ctx.createOscillator();
    const gL = ctx.createGain(); gL.gain.value = 1;
    const gR = ctx.createGain(); gR.gain.value = 1;
    const base = params.baseFreq ?? 200;
    const beat = params.beatFreq ?? 10;
    left.frequency.value = base;
    right.frequency.value = base + beat;
    left.connect(gL); gL.connect(merger, 0, 0);
    right.connect(gR); gR.connect(merger, 0, 1);
    merger.connect(gain);
    gain.connect(ctx.destination);
    left.start(); right.start();
    return {
      src: left, srcR: right, gain, filter: null,
      stop: () => { left.stop(); right.stop(); },
      updateBeat: (b) => { right.frequency.value = base + b; },
      updateBase: (b) => { left.frequency.value = b; right.frequency.value = b + beat; }
    };
  }
}

// ─── Knob component ──────────────────────────────────────────────────────────
function Knob({ value, min, max, onChange, label, format, color }) {
  const ref = useRef();
  const drag = useRef(null);
  const pct = (value - min) / (max - min);
  const angle = -140 + pct * 280;

  useEffect(() => {
    const onMove = (e) => {
      if (!drag.current) return;
      const dy = drag.current.y - (e.clientY ?? e.touches?.[0]?.clientY);
      drag.current.y = e.clientY ?? e.touches?.[0]?.clientY;
      const delta = dy / 150;
      const nv = Math.min(max, Math.max(min, drag.current.val + delta * (max - min)));
      drag.current.val = nv;
      onChange(nv);
    };
    const onUp = () => { drag.current = null; };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
    window.addEventListener("touchmove", onMove, { passive: false });
    window.addEventListener("touchend", onUp);
    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
      window.removeEventListener("touchmove", onMove);
      window.removeEventListener("touchend", onUp);
    };
  }, [min, max, onChange]);

  const onDown = (e) => {
    e.preventDefault();
    drag.current = { y: e.clientY ?? e.touches?.[0]?.clientY, val: value };
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
      <div
        ref={ref}
        onMouseDown={onDown}
        onTouchStart={onDown}
        style={{
          width: 44, height: 44, borderRadius: "50%", cursor: "ns-resize", position: "relative",
          background: `conic-gradient(${color}88 0deg, ${color} ${(pct*280+90).toFixed(0)}deg, transparent 0)`,
          boxShadow: `0 0 12px ${color}44, inset 0 0 8px #0004`,
          border: `2px solid ${color}66`,
          userSelect: "none",
        }}
      >
        <div style={{
          position: "absolute", top: "50%", left: "50%",
          width: 3, height: 16, marginLeft: -1.5, marginTop: -16,
          background: color, borderRadius: 2, transformOrigin: "bottom center",
          transform: `rotate(${angle}deg)`,
          transition: "none",
        }} />
        <div style={{
          position: "absolute", inset: 6, borderRadius: "50%",
          background: "#111",
        }} />
      </div>
      <div style={{ fontSize: 10, color: "#666", textAlign: "center", lineHeight: 1.2 }}>
        <div>{format(value)}</div>
        <div style={{ fontSize: 9, color: "#444" }}>{label}</div>
      </div>
    </div>
  );
}

// ─── Layer strip ─────────────────────────────────────────────────────────────
function LayerStrip({ preset, nodes, params, onParam, onRemove }) {
  const c = preset.color;
  const isBinaural = preset.type === "binaural";
  const isOsc = preset.type === "osc";

  return (
    <div style={{
      background: "#0d0d0d",
      border: `1px solid ${c}33`,
      borderLeft: `3px solid ${c}`,
      borderRadius: 8,
      padding: "10px 14px",
      display: "flex",
      alignItems: "center",
      gap: 16,
      flexWrap: "wrap",
      boxShadow: `0 2px 16px ${c}11`,
      position: "relative",
    }}>
      {/* Label */}
      <div style={{ minWidth: 90 }}>
        <div style={{ fontSize: 20, marginBottom: 2 }}>{preset.icon}</div>
        <div style={{ fontSize: 11, fontFamily: "monospace", color: c, letterSpacing: 1 }}>{preset.label}</div>
      </div>

      {/* Volume */}
      <Knob value={params.volume} min={0} max={1} color={c}
        label="Volume" format={v => `${Math.round(v*100)}%`}
        onChange={v => onParam("volume", v)} />

      {/* Noise: cutoff + rate */}
      {preset.type === "noise" && <>
        <Knob value={params.cutoff ?? 8000} min={200} max={20000} color={c}
          label="Cutoff" format={v => `${Math.round(v)}Hz`}
          onChange={v => onParam("cutoff", v)} />
        <Knob value={params.rate ?? 1} min={0.25} max={4} color={c}
          label="Rate" format={v => `${v.toFixed(2)}x`}
          onChange={v => onParam("rate", v)} />
      </>}

      {/* Osc: freq + cutoff */}
      {isOsc && <>
        <Knob value={params.freq ?? 110} min={20} max={2000} color={c}
          label="Freq" format={v => `${Math.round(v)}Hz`}
          onChange={v => onParam("freq", v)} />
        <Knob value={params.cutoff ?? 8000} min={200} max={20000} color={c}
          label="Cutoff" format={v => `${Math.round(v)}Hz`}
          onChange={v => onParam("cutoff", v)} />
      </>}

      {/* Binaural */}
      {isBinaural && <>
        <Knob value={params.baseFreq ?? 200} min={80} max={500} color={c}
          label="Carrier" format={v => `${Math.round(v)}Hz`}
          onChange={v => onParam("baseFreq", v)} />
        <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          <div style={{ fontSize: 9, color: "#555", fontFamily: "monospace" }}>BEAT FREQ</div>
          {FREQ_VALUES.map((f, i) => (
            <button key={f}
              onClick={() => onParam("beatFreq", f)}
              style={{
                fontSize: 9, padding: "2px 8px",
                background: params.beatFreq === f ? c : "#1a1a1a",
                color: params.beatFreq === f ? "#000" : "#666",
                border: `1px solid ${params.beatFreq === f ? c : "#333"}`,
                borderRadius: 4, cursor: "pointer", fontFamily: "monospace",
                transition: "all 0.15s",
              }}>
              {FREQ_LABELS[i]}
            </button>
          ))}
        </div>
        <Knob value={params.volume} min={0} max={1} color={c}
          label="Mix" format={v => `${Math.round(v*100)}%`}
          onChange={v => onParam("volume", v)} />
      </>}

      {/* Remove */}
      <button onClick={onRemove} style={{
        position: "absolute", top: 6, right: 8,
        background: "none", border: "none", color: "#444",
        cursor: "pointer", fontSize: 16, lineHeight: 1,
        padding: 0,
      }}>×</button>
    </div>
  );
}

// ─── Waveform visualizer ─────────────────────────────────────────────────────
function Visualizer({ analyser }) {
  const canvasRef = useRef();
  const raf = useRef();

  useEffect(() => {
    if (!analyser) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    const buf = new Uint8Array(analyser.frequencyBinCount);
    const draw = () => {
      raf.current = requestAnimationFrame(draw);
      analyser.getByteFrequencyData(buf);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = "#080808";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      const w = canvas.width / buf.length;
      for (let i = 0; i < buf.length; i++) {
        const h = (buf[i] / 255) * canvas.height;
        const hue = 180 + (i / buf.length) * 120;
        ctx.fillStyle = `hsla(${hue}, 80%, 55%, 0.85)`;
        ctx.fillRect(i * w, canvas.height - h, w - 0.5, h);
      }
    };
    draw();
    return () => cancelAnimationFrame(raf.current);
  }, [analyser]);

  return (
    <canvas ref={canvasRef} width={600} height={80}
      style={{ width: "100%", height: 80, borderRadius: 6, display: "block",
        border: "1px solid #1a1a1a" }} />
  );
}

// ─── Main App ────────────────────────────────────────────────────────────────
export default function SoundscapeApp() {
  const ctxRef = useRef(null);
  const analyserRef = useRef(null);
  const [running, setRunning] = useState(false);
  const [layers, setLayers] = useState([]); // { id, preset, params, nodes }
  const [masterVol, setMasterVol] = useState(0.7);
  const masterGain = useRef(null);

  const getCtx = useCallback(() => {
    if (!ctxRef.current) {
      ctxRef.current = new (window.AudioContext || window.webkitAudioContext)();
      masterGain.current = ctxRef.current.createGain();
      masterGain.current.gain.value = masterVol;
      const analyser = ctxRef.current.createAnalyser();
      analyser.fftSize = 256;
      masterGain.current.connect(analyser);
      analyser.connect(ctxRef.current.destination);
      analyserRef.current = analyser;
    }
    return ctxRef.current;
  }, []);

  const togglePlay = () => {
    if (!running) {
      const ctx = getCtx();
      if (ctx.state === "suspended") ctx.resume();
      setRunning(true);
    } else {
      layers.forEach(l => { try { l.nodes?.stop(); } catch {} });
      setLayers(prev => prev.map(l => ({ ...l, nodes: null })));
      if (ctxRef.current) { ctxRef.current.close(); ctxRef.current = null; }
      analyserRef.current = null;
      masterGain.current = null;
      setRunning(false);
    }
  };

  const addLayer = (preset) => {
    const defaultParams = {
      volume: 0.5,
      cutoff: 8000,
      rate: 1,
      freq: preset.type === "osc" ? 110 : undefined,
      baseFreq: 200,
      beatFreq: 10,
    };
    const id = `${preset.id}-${Date.now()}`;
    let nodes = null;
    if (running) {
      const ctx = getCtx();
      // Rewire: build node to masterGain
      nodes = buildLayerNodesToGain(ctx, preset, defaultParams, masterGain.current);
    }
    setLayers(prev => [...prev, { id, preset, params: defaultParams, nodes }]);
  };

  const removeLayer = (id) => {
    setLayers(prev => {
      const l = prev.find(x => x.id === id);
      if (l?.nodes) try { l.nodes.stop(); } catch {}
      return prev.filter(x => x.id !== id);
    });
  };

  const updateParam = (id, key, value) => {
    setLayers(prev => prev.map(l => {
      if (l.id !== id) return l;
      const p = { ...l.params, [key]: value };
      if (l.nodes) {
        if (key === "volume") l.nodes.gain.gain.value = value;
        if (key === "cutoff" && l.nodes.filter) l.nodes.filter.frequency.value = value;
        if (key === "rate" && l.nodes.src?.playbackRate) l.nodes.src.playbackRate.value = value;
        if (key === "freq" && l.nodes.src?.frequency) l.nodes.src.frequency.value = value;
        if (key === "beatFreq" && l.nodes.updateBeat) l.nodes.updateBeat(value);
        if (key === "baseFreq" && l.nodes.updateBase) l.nodes.updateBase(value);
      }
      return { ...l, params: p };
    }));
  };

  // When play starts, spin up nodes for existing layers
  useEffect(() => {
    if (!running) return;
    const ctx = getCtx();
    setLayers(prev => prev.map(l => {
      if (l.nodes) return l;
      const nodes = buildLayerNodesToGain(ctx, l.preset, l.params, masterGain.current);
      return { ...l, nodes };
    }));
  }, [running]);

  useEffect(() => {
    if (masterGain.current) masterGain.current.gain.value = masterVol;
  }, [masterVol]);

  return (
    <div style={{
      minHeight: "100vh", background: "#080808", color: "#ccc",
      fontFamily: "'JetBrains Mono', 'Fira Code', 'Courier New', monospace",
      padding: "24px 20px",
      maxWidth: 720, margin: "0 auto",
    }}>
      {/* Header */}
      <div style={{ marginBottom: 24 }}>
        <div style={{ fontSize: 28, fontWeight: 700, letterSpacing: -1, color: "#e0e0e0" }}>
          SOUNDSCAPE
        </div>
        <div style={{ fontSize: 11, color: "#444", letterSpacing: 3 }}>
          LAYERED AUDIO SYNTHESIZER
        </div>
      </div>

      {/* Visualizer */}
      {running && analyserRef.current && (
        <div style={{ marginBottom: 20 }}>
          <Visualizer analyser={analyserRef.current} />
        </div>
      )}

      {/* Transport */}
      <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 28 }}>
        <button
          onClick={togglePlay}
          style={{
            padding: "10px 28px", fontSize: 13, letterSpacing: 2,
            background: running ? "#1a1a1a" : "#18181b",
            color: running ? "#f43f5e" : "#34d399",
            border: `1px solid ${running ? "#f43f5e44" : "#34d39944"}`,
            borderRadius: 6, cursor: "pointer",
            boxShadow: running ? "0 0 16px #f43f5e22" : "0 0 16px #34d39922",
            fontFamily: "inherit", fontWeight: 700,
            transition: "all 0.2s",
          }}>
          {running ? "■  STOP" : "▶  PLAY"}
        </button>

        <div style={{ display: "flex", alignItems: "center", gap: 10, flex: 1 }}>
          <span style={{ fontSize: 10, color: "#444" }}>MASTER</span>
          <input type="range" min={0} max={1} step={0.01} value={masterVol}
            onChange={e => setMasterVol(+e.target.value)}
            style={{ flex: 1, accentColor: "#34d399" }} />
          <span style={{ fontSize: 10, color: "#666", minWidth: 30 }}>
            {Math.round(masterVol * 100)}%
          </span>
        </div>
      </div>

      {/* Add Layer palette */}
      <div style={{ marginBottom: 24 }}>
        <div style={{ fontSize: 10, color: "#444", letterSpacing: 2, marginBottom: 10 }}>
          ADD LAYER
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {LAYER_PRESETS.map(p => (
            <button key={p.id} onClick={() => addLayer(p)}
              style={{
                padding: "6px 14px", fontSize: 11, letterSpacing: 1,
                background: "#111", color: p.color,
                border: `1px solid ${p.color}44`,
                borderRadius: 20, cursor: "pointer",
                fontFamily: "inherit",
                boxShadow: `0 0 8px ${p.color}11`,
                transition: "all 0.15s",
                display: "flex", alignItems: "center", gap: 6,
              }}
              onMouseEnter={e => { e.target.style.background = `${p.color}22`; }}
              onMouseLeave={e => { e.target.style.background = "#111"; }}
            >
              <span>{p.icon}</span> {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* Layer strips */}
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {layers.length === 0 && (
          <div style={{
            textAlign: "center", padding: "40px 20px",
            color: "#333", fontSize: 12, letterSpacing: 1,
            border: "1px dashed #1a1a1a", borderRadius: 8,
          }}>
            Add a layer above to begin building your soundscape
          </div>
        )}
        {layers.map(l => (
          <LayerStrip key={l.id}
            preset={l.preset}
            nodes={l.nodes}
            params={l.params}
            onParam={(k, v) => updateParam(l.id, k, v)}
            onRemove={() => removeLayer(l.id)}
          />
        ))}
      </div>

      {/* Footer */}
      <div style={{ marginTop: 40, fontSize: 9, color: "#2a2a2a", textAlign: "center", letterSpacing: 2 }}>
        USE HEADPHONES FOR BINAURAL EFFECTS · WEB AUDIO API
      </div>
    </div>
  );
}

// helper — builds nodes connecting to an explicit destination gain
function buildLayerNodesToGain(ctx, preset, params, destGain) {
  const gain = ctx.createGain();
  gain.gain.value = params.volume;
  gain.connect(destGain);

  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = params.cutoff ?? 8000;
  filter.Q.value = 1;

  if (preset.type === "noise") {
    const buf = createNoiseBuffer(ctx, preset.noiseType);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    src.playbackRate.value = params.rate ?? 1;
    src.connect(filter); filter.connect(gain);
    src.start();
    return { src, gain, filter, stop: () => { try { src.stop(); } catch {} } };
  }

  if (preset.type === "osc") {
    const osc = ctx.createOscillator();
    osc.type = preset.wave;
    osc.frequency.value = params.freq ?? 110;
    osc.connect(filter); filter.connect(gain);
    osc.start();
    return { src: osc, gain, filter, stop: () => { try { osc.stop(); } catch {} } };
  }

  if (preset.type === "binaural") {
    const merger = ctx.createChannelMerger(2);
    const left = ctx.createOscillator();
    const right = ctx.createOscillator();
    const gL = ctx.createGain(); gL.gain.value = 1;
    const gR = ctx.createGain(); gR.gain.value = 1;
    const base = params.baseFreq ?? 200;
    const beat = params.beatFreq ?? 10;
    left.frequency.value = base;
    right.frequency.value = base + beat;
    left.connect(gL); gL.connect(merger, 0, 0);
    right.connect(gR); gR.connect(merger, 0, 1);
    merger.connect(gain);
    left.start(); right.start();
    return {
      src: left, srcR: right, gain, filter: null,
      stop: () => { try { left.stop(); right.stop(); } catch {} },
      updateBeat: (b) => { right.frequency.value = left.frequency.value + b; },
      updateBase: (b) => { const beat = right.frequency.value - left.frequency.value; left.frequency.value = b; right.frequency.value = b + beat; }
    };
  }
}
