# Soundscape Schema v1.0 — Design Notes & Annotated Example

---

## Design Principles

### 1. Determinism is a hard requirement

A descriptor with a fixed seed must produce bit-identical audio output on any conforming renderer, any platform, any time. This is not aspirational — it is a correctness requirement. Violations are bugs.

Determinism is achieved through:

- **Seeded PRNG** (xoshiro128++) for all random decisions — noise buffer generation, oneshot retrigger timing, variant pool selection, parameter variance offsets. The seed is stored in the descriptor. The draw order is defined by the schema and must not vary between renderer implementations.
- **Time-relative scheduling** — all AudioParam ramps are scheduled relative to render start time (t=0), never against wall clock `AudioContext.currentTime`. The OfflineAudioContext always starts at t=0.
- **Frequency/time units only** — no values expressed in raw sample counts. Sample counts are sample-rate-dependent. Every duration is in seconds, every frequency in Hz.
- **Defined loop interpolation** — the `crossfadeSec` field on loop points specifies exactly how the loop boundary is handled, eliminating implementation variance.

### 2. Additive versioning

The schema uses semantic versioning. The MAJOR version is the compatibility boundary:

- **PATCH** — clarifications, additional descriptions, no structural changes. All renderers remain compatible.
- **MINOR** — new optional fields added. Old descriptors remain valid (omitted fields use defaults). New renderers handle old descriptors.
- **MAJOR** — breaking changes (parameter renamed, field removed, semantic changed). Renderers must reject descriptors with a higher MAJOR version than they support. A migration function must be provided for each MAJOR bump.

**Rule:** Never rename a parameter in `parameterName`. Add new names, deprecate old ones across a MINOR version, remove in the next MAJOR.

### 3. Asset resolution by UUID, not path

Assets are referenced by UUID throughout the descriptor. The UUID is resolved to actual audio data by the asset store (IndexedDB in the browser implementation). This makes descriptors portable — the same descriptor loads correctly on any device that has the referenced assets in its local library, regardless of filesystem paths, filenames, or operating system.

Content hashes (SHA-256) provide integrity verification. A renderer may optionally verify that the resolved asset matches the stored hash before rendering.

### 4. Canonical parameter names are the shared vocabulary

Every feature that affects audio parameters — dimension mappings, automation lanes, randomization variance — references parameters by their canonical name from the `parameterName` enum. This single vocabulary is the contract between the authoring tool, the descriptor format, and the renderer.

Adding a new parameter is a MINOR version change. Renaming is a MAJOR version change. This constraint forces deliberate naming upfront.

### 5. Layers are typed via discriminated union

Each layer has a `type` field that determines which additional properties are valid. The five types are:

| Type | Description |
|------|-------------|
| `sample` | Plays a recorded audio asset, looping or oneshot |
| `oscillator` | Generates a periodic waveform (sine, triangle, sawtooth, square) |
| `noise` | Generates procedural colored noise (white, pink, brown) |
| `binaural` | Dual-oscillator binaural beat pair, one oscillator per channel |
| `modulator` | Routes one layer's output as a modulation signal to another layer's parameter |

All layer types share the base parameter set (gain, pan, filter, reverb, delay, spatial, randomization, dimension mappings, automation lanes).

---

## Canonical Parameter Reference

| Parameter | Units | Range | Default | Notes |
|-----------|-------|-------|---------|-------|
| `gain.volume` | linear | 0.0 – 1.0 | 0.5 | Master output gain for this layer |
| `gain.pan` | — | -1.0 – 1.0 | 0.0 | Simple stereo pan; ignored if spatial defined |
| `filter.frequency` | Hz | 20 – 20000 | 8000 | Filter cutoff or center frequency |
| `filter.q` | — | 0.1 – 30.0 | 1.0 | Filter resonance/bandwidth |
| `filter.gain` | dB | -40 – 40 | 0.0 | Peaking/shelf gain only |
| `reverb.wet` | linear | 0.0 – 1.0 | 0.0 | Reverb wet/dry mix |
| `reverb.roomSize` | — | 0.0 – 1.0 | 0.5 | Room size when using named preset |
| `delay.time` | seconds | 0.0 – 5.0 | 0.25 | Delay time |
| `delay.feedback` | linear | 0.0 – 0.99 | 0.3 | Delay feedback; never >= 1.0 |
| `delay.wet` | linear | 0.0 – 1.0 | 0.0 | Delay wet/dry mix |
| `spatial.azimuth` | degrees | -180 – 180 | 0.0 | Horizontal angle |
| `spatial.elevation` | degrees | -90 – 90 | 0.0 | Vertical angle |
| `spatial.distance` | linear | 0.0 – 1.0 | 0.5 | Normalized distance from listener |
| `playback.rate` | multiplier | 0.1 – 8.0 | 1.0 | Sample playback rate |
| `playback.loopStart` | seconds | 0.0 – ∞ | 0.0 | Loop start within asset |
| `playback.loopEnd` | seconds | 0.0 – ∞ | asset end | Loop end within asset |
| `osc.frequency` | Hz | 20 – 20000 | — | Oscillator frequency |
| `binaural.carrier` | Hz | 80 – 500 | — | Binaural carrier frequency |
| `binaural.beatFreq` | Hz | 0.5 – 40.0 | — | Binaural beat frequency |
| `random.gainVariance` | fraction | 0.0 – 1.0 | 0.0 | Gain variance per cycle |
| `random.pitchVariance` | semitones | 0.0 – 2.0 | 0.0 | Pitch variance per trigger |
| `random.retriggerMin` | seconds | 0.0 – ∞ | — | Minimum oneshot retrigger interval |
| `random.retriggerMax` | seconds | 0.0 – ∞ | — | Maximum oneshot retrigger interval |

---

## Annotated Example

This example describes a nighttime forest scene with:
- Looping brown noise base layer (low-frequency air movement)
- Cricket oneshot layer with randomized timing and pitch
- Owl call oneshot layer with low probability (long retrigger interval)
- Binaural alpha beat for focus/calm
- An intensity dimension that thickens the soundscape when raised

```json
{
  "meta": {
    "schemaVersion": "1.0.0",
    "libraryVersion": "1.0.0",
    "id": "f47ac10b-58cc-4372-a567-0e02b2c3d479",
    "title": "Forest Night",
    "description": "A quiet temperate forest after dark. Insects dominate the foreground. A distant owl calls occasionally. Raise intensity to add wind and rain.",
    "author": "Gretchen",
    "tags": ["forest", "night", "insects", "calm", "nature"],
    "category": "nature",
    "createdAt": "2026-04-20T00:00:00Z"
  },

  "assets": [
    {
      "id": "a1b2c3d4-0001-0001-0001-000000000001",
      "filename": "crickets_chorus_48k.wav",
      "location": "library",
      "contentHash": "sha256:a3f1c2e4b5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1b2c3d4e5f6a7b8c9d0e1f2",
      "mediaType": "audio/wav",
      "durationSec": 12.4,
      "sampleRate": 48000,
      "channels": 1,
      "loopPoints": { "start": 0.2, "end": 12.1, "crossfadeSec": 0.05 },
      "license": "CC0",
      "source": "https://freesound.org/s/123456/"
    },
    {
      "id": "a1b2c3d4-0002-0002-0002-000000000002",
      "filename": "great_horned_owl_call.wav",
      "location": "library",
      "contentHash": "sha256:b4c5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5",
      "mediaType": "audio/wav",
      "durationSec": 3.2,
      "sampleRate": 48000,
      "channels": 1,
      "license": "CC-BY",
      "attribution": "Great Horned Owl by xeno-canto user FieldRecorder42 (XC123456)",
      "source": "https://xeno-canto.org/123456"
    },
    {
      "id": "a1b2c3d4-0003-0003-0003-000000000003",
      "filename": "barn_owl_screech.wav",
      "location": "library",
      "contentHash": "sha256:c5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6",
      "mediaType": "audio/wav",
      "durationSec": 2.8,
      "sampleRate": 48000,
      "channels": 1,
      "license": "CC0"
    },
    {
      "id": "a1b2c3d4-0004-0004-0004-000000000004",
      "filename": "forest_night_wind_light.wav",
      "location": "library",
      "contentHash": "sha256:d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7",
      "mediaType": "audio/wav",
      "durationSec": 30.0,
      "sampleRate": 48000,
      "channels": 2,
      "loopPoints": { "start": 1.0, "end": 29.0, "crossfadeSec": 2.0 },
      "license": "CC0"
    }
  ],

  "layers": [
    {
      "id": "layer-0001-0001-0001-000000000001",
      "type": "noise",
      "label": "Air / Base",
      "noiseType": "brown",
      "bufferDurationSec": 8.0,
      "playbackRate": 1.0,
      "gain": 0.3,
      "filter": {
        "type": "lowpass",
        "frequency": 600,
        "q": 0.8
      },
      "stemGroup": "ambience",
      "dimensionMappings": [
        {
          "parameter": "gain.volume",
          "curve": {
            "keyframes": [
              { "t": 0.0, "v": 0.15 },
              { "t": 1.0, "v": 0.35, "interp": "linear" }
            ]
          }
        },
        {
          "parameter": "filter.frequency",
          "curve": {
            "keyframes": [
              { "t": 0.0, "v": 400 },
              { "t": 1.0, "v": 900, "interp": "exponential" }
            ]
          }
        }
      ]
    },

    {
      "id": "layer-0002-0002-0002-000000000002",
      "type": "sample",
      "label": "Crickets",
      "assetId": "a1b2c3d4-0001-0001-0001-000000000001",
      "playbackMode": "loop",
      "playbackRate": 1.0,
      "gain": 0.6,
      "spatial": {
        "azimuth": 15.0,
        "elevation": -10.0,
        "distance": 0.3,
        "panningModel": "HRTF"
      },
      "randomization": {
        "gainVariance": 0.08,
        "pitchVariance": 0.15
      },
      "stemGroup": "biology",
      "dimensionMappings": [
        {
          "parameter": "gain.volume",
          "curve": {
            "keyframes": [
              { "t": 0.0, "v": 0.5 },
              { "t": 0.6, "v": 0.7 },
              { "t": 1.0, "v": 0.55, "interp": "sine" }
            ]
          }
        }
      ]
    },

    {
      "id": "layer-0003-0003-0003-000000000003",
      "type": "sample",
      "label": "Owl Calls",
      "playbackMode": "oneshot",
      "variantPool": {
        "assetIds": [
          "a1b2c3d4-0002-0002-0002-000000000002",
          "a1b2c3d4-0003-0003-0003-000000000003"
        ],
        "selectionMode": "random-no-repeat"
      },
      "gain": 0.5,
      "spatial": {
        "azimuth": -45.0,
        "elevation": 20.0,
        "distance": 0.65,
        "panningModel": "HRTF"
      },
      "randomization": {
        "gainVariance": 0.12,
        "pitchVariance": 0.08,
        "retriggerMin": 120.0,
        "retriggerMax": 480.0,
        "retriggerOffsetVariance": 30.0
      },
      "stemGroup": "biology"
    },

    {
      "id": "layer-0004-0004-0004-000000000004",
      "type": "sample",
      "label": "Wind (intensity-driven)",
      "assetId": "a1b2c3d4-0004-0004-0004-000000000004",
      "playbackMode": "loop",
      "gain": 0.0,
      "stemGroup": "weather",
      "dimensionMappings": [
        {
          "parameter": "gain.volume",
          "curve": {
            "keyframes": [
              { "t": 0.0, "v": 0.0 },
              { "t": 0.4, "v": 0.0 },
              { "t": 0.7, "v": 0.4 },
              { "t": 1.0, "v": 0.7, "interp": "sine" }
            ]
          }
        }
      ]
    },

    {
      "id": "layer-0005-0005-0005-000000000005",
      "type": "binaural",
      "label": "Alpha Binaural (10Hz)",
      "carrierFrequency": 200.0,
      "beatFrequency": 10.0,
      "waveform": "sine",
      "gain": 0.15,
      "stemGroup": "synthesis"
    }
  ],

  "dimensions": [
    {
      "id": "intensity",
      "label": "Intensity",
      "description": "Controls overall scene density and energy. Low = quiet, sparse, calm. High = full wind, louder insects, thicker noise floor.",
      "defaultValue": 0.2,
      "minLabel": "Calm",
      "maxLabel": "Active",
      "transitionSec": 4.0,
      "gameApiEnabled": true
    }
  ],

  "randomization": {
    "seed": 2847361905,
    "algorithm": "xoshiro128++"
  },

  "export": {
    "durationSec": 3600.0,
    "sampleRate": 48000,
    "bitDepth": 24,
    "channels": 2,
    "loopExport": {
      "loopStart": 10.0,
      "loopEnd": 3599.0
    },
    "stems": true,
    "normalize": false,
    "fadeIn": 3.0,
    "fadeOut": 5.0,
    "metadata": {
      "title": "Forest Night",
      "artist": "Gretchen",
      "genre": "Ambient",
      "year": 2026,
      "comment": "Generated with Soundscape v1.0",
      "attribution": "Great Horned Owl by xeno-canto user FieldRecorder42 (XC123456) / CC-BY"
    }
  }
}
```

---

## Evolution Notes

Fields marked for potential addition in v1.1:

- `layer.eq` — multi-band parametric EQ as an array of filter stages, replacing the single `filter` object
- `layer.compressor` — per-layer dynamics compression parameters
- `dimension.snapPoints` — named positions on a dimension axis (e.g. "dawn", "noon", "dusk" on `time_of_day`) for UI affordance
- `asset.trimStart` / `asset.trimEnd` — non-destructive trim points stored in the asset manifest rather than per-layer
- `meta.collaborators` — array of contributor UUIDs for shared/community scenes

Fields under consideration for v2.0 (breaking):

- Splitting `parameterName` into namespaced enums per layer type to prevent invalid mappings at the schema level
- Replacing `curve.keyframes` with a more expressive spline format supporting bezier handles
- Ambisonic channel ordering specification (ACN vs FuMa)
