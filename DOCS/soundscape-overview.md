# Soundscape — Generative Layered Audio Engine
### Product Overview & Vision Document

---

## The Core Idea

Soundscape is a browser-based generative audio tool that lets users build complex, living soundscapes by layering synthesized audio, procedural noise, and recorded environmental samples. Unlike simple ambient sound apps, Soundscape treats every parameter — volume, filter cutoff, spatial position, reverb wetness — as a continuous dimension that can be automated, crossfaded, or driven by external input in real time.

The result is a single tool that serves multiple distinct creative needs: tinnitus masking, focus and sleep aid, ambient music production, podcast and audiobook sound design, film and game audio, and generative art installation.

---

## The Problem It Solves

Existing options occupy two extremes:

- **Full DAWs** (Ableton, Logic, Reaper) — powerful but steep learning curves, expensive, and designed for music production rather than ambient soundscape work
- **Simple ambient apps** (Noisli, myNoise, Calm) — easy but static, no synthesis, no export, no customization beyond basic mixing

Nothing sits cleanly between them. A podcaster who needs a believable medieval tavern background currently either hires a sound designer or spends hours manually layering files in Audacity. An indie game developer who needs adaptive forest ambience either learns FMOD — a significant investment — or ships placeholder audio. A person with tinnitus who needs a specific frequency profile to mask their symptoms has no tool to build it precisely.

Soundscape closes that gap.

---

## Target Audiences

### Primary
- **Tinnitus sufferers** — need precise frequency-matched masking noise, not generic white noise apps
- **Focus and sleep users** — binaural beat integration, customizable ambience, offline use
- **Indie game developers** — adaptive stems, loop-point export, dimensional crossfading without FMOD complexity
- **Podcast and audiobook producers** — scene-matched ambience, voice ducking, export to WAV, timeline automation

### Secondary
- **Ambient music producers** — generative soundscapes exportable to Spotify/streaming
- **Film and video producers** — stems export, spatial audio, scene presets
- **Sound designers and educators** — the synthesis and DSP layer as a learning tool
- **Neurodivergent users** — sensory regulation, customizable auditory environments

---

## Audio Source Types

### Synthesized (generated in real time)
- Oscillators: sine, triangle, sawtooth, square
- Noise generators: white, pink, brown
- Binaural beat pairs (delta 2Hz, theta 6Hz, alpha 10Hz, beta 20Hz, gamma 40Hz)
- Custom waveforms via wavetable
- Modulated waveforms (e.g. sine wave amplitude-modulated by pink noise for organic hum)

### Recorded Samples (imported or bundled library)

**Water**
Still pond, babbling brook, fast rapids, waterfall (near/far), rain on leaves, rain on tin roof, rain on water surface, dripping cave, ocean waves (calm/rough/stormy), tidal pools, river current, ice melt drip

**Weather**
Light rain, moderate rain, heavy downpour, hail on various surfaces, distant thunder rumble, close thunder crack, wind through grass, wind through deciduous trees, wind through pines, howling wind, dust storm, fog horn

**Insects**
Crickets (single/chorus), cicadas, katydids, summer night meadow mix, mosquito hum, bees on hive, grasshoppers, beetles in leaf litter

**Birds**
Dawn chorus, robin, cardinal, crow, mockingbird, whippoorwill, loon, great horned owl, barn owl screech, red-tailed hawk, sandhill crane, woodpecker, hummingbird wings

**Mammals**
Coyote (lone/pack), wolf howl, horse (breathing/hooves/whinny), cattle, sheep flock, cat purring, dog breathing, deer in brush, squirrel chatter, whale song

**Farm / Rural**
Rooster, chicken coop, barn ambience, tractor in distance, screen door, windmill, grain in wind

**Forest / Environment**
Wind through canopy, branch creaks, footsteps on leaves/snow/gravel/dirt, fire crackling (small/large), cave drip, underground stream, open field ambience

**Crowds & People**
Sparse applause, full auditorium applause, standing ovation, stadium cheer, crowd murmur (indoor/outdoor), cocktail party hum, children playing, laughter (small group)

**Traffic & Transit**
Light city traffic, heavy traffic, highway (near/far), train passing, train station, subway car, subway platform, bus interior, airport terminal, airplane cabin, helicopter, distant siren

**Urban & Indoor**
Construction (distant), city park, shopping mall atrium, office open plan, server room hum, restaurant kitchen, coffee shop wash, hospital corridor, church/cathedral reverb, laundromat, elevator interior

**Industrial**
Factory floor, conveyor belt, hydraulic press rhythm, ship engine room, power plant hum, sawmill distance

**Sports & Events**
Baseball park ambience, stadium between plays, race track, carnival midway, fireworks crowd reaction

**Rare / Specialty**
Aurora recordings, geothermal venting, underwater ambience, submarine hum, vinyl record crackle, old clock ticking

---

## Core Feature Set

### Layer Engine
- Unlimited simultaneous layers
- Per-layer: volume, mute, solo, remove
- Loop mode (continuous) and oneshot mode (triggered, with probabilistic retrigger timing)
- Per-layer processing chain: EQ/filter, reverb send, spatial position, playback rate

### Per-Layer Processing
- **BiquadFilter** — lowpass, highpass, bandpass, notch, peaking EQ
- **Gain** — with smoothed ramping to avoid clicks
- **Playback rate** — pitch and speed shift for samples
- **Convolution reverb** — room size presets via impulse responses
- **Delay** — echo with feedback control
- **WaveShaper** — harmonic saturation/warmth
- **Spatial panner** — azimuth, elevation, distance using HRTF model

### Binaural Beat Generator
- Dual oscillator with per-channel routing (requires headphones)
- Carrier frequency control
- Beat frequency presets: delta, theta, alpha, beta, gamma
- Mixable with other layers at any level

### Dimensional Parameter System

The dimensional system is the architectural feature that distinguishes Soundscape from every comparable tool.

Rather than treating layer parameters as static values, each layer defines response curves across named dimensions. Moving a dimension slider smoothly crossfades all mapped parameters simultaneously using scheduled AudioParam ramps.

**Built-in dimensions:**
- **Intensity** (0.0 → 1.0) — calm to chaotic; drives gain, filter brightness, reverb size
- **Time of Day** (0 → 24h) — transitions layer presence and character across a simulated day cycle
- **Weather State** — clear, overcast, raining, storming; crossfades appropriate layers
- **Season** — subtle shifts in which biological layers are present and at what level
- **Danger / Tension** — game-audio focused; drives rhythmic and tonal character of ambience

**Custom dimensions** — users can define named dimensions with arbitrary parameter mappings per layer.

**Transition time** is configurable per dimension — a time-of-day transition might take 60 seconds to feel natural; a game intensity transition might take 1.5 seconds for responsiveness.

**Game API** — a simple JavaScript interface allowing external software to drive dimensions programmatically:

```javascript
soundscape.setDimension("intensity", 0.8, 2.0); // value, transition seconds
soundscape.setDimension("timeOfDay", 22.5, 30.0);
```

### Randomization Engine
- Per-layer random variance on: volume, pitch, timing, filter frequency
- Oneshot layers: probabilistic retrigger with min/max interval and random offset
- Variant pools — multiple recordings of the same sound randomly selected on each trigger (footsteps, bird calls, thunder cracks)
- Seed-based deterministic randomization for reproducible renders

### Timeline & Automation
- Linear timeline for composition
- Per-dimension automation lanes — draw curves that play back over time
- Layer fade in/out at defined points
- Loop region with defined length for export
- Scene markers for podcast/game chapter navigation

### Scene Preset System
- Save entire mix state as a named scene (JSON)
- Scenes include: all layers, parameter values, dimension curves, automation data
- Export/import scenes as files for sharing
- Built-in scene library: "Forest Dawn," "Medieval Tavern," "Deep Space," "Thunderstorm," "Tokyo Intersection," "Recording Studio," etc.
- Community scene sharing (future)

### Voice Ducking
- Sidechain input from microphone or imported voice track
- DynamicsCompressor automatically lowers soundscape during speech
- Configurable threshold, ratio, attack, release
- Essential for podcast and audiobook production workflow

---

## Export System

All export uses `OfflineAudioContext` — the entire node graph renders faster than realtime to a buffer, then encodes to the target format. No real-time recording required.

### Export Modes

**Stereo mix** — single WAV or MP3 file, full mix, defined duration. For Spotify upload, YouTube, podcast bed, sleep audio.

**Stems** — each layer or layer group exported as a separate WAV file, time-aligned. For import into DAW or game engine.

**Loop export** — renders with loop-point metadata baked into WAV header. Game engines (Unity, Unreal, Godot) read these natively for seamless looping.

**Ambisonic export** — first-order ambisonics for VR/spatial audio applications.

**Dimension snapshot pair** — exports two matched stereo files representing two states of a dimension (e.g. calm/tense), with identical loop points for game engine crossfading.

### Format Support
- WAV (uncompressed, lossless) — preferred for production
- MP3 via lamejs — for distribution and streaming upload
- OGG — for web game deployment

---

## Technical Architecture

### Engine
- **Web Audio API** throughout — no native code required
- `AudioContext` for live playback
- `OfflineAudioContext` for export rendering
- `AudioWorklet` for any custom DSP exceeding built-in node capability
- `AnalyserNode` for spectrum visualization and VU metering

### Asset Storage
- Audio files stored in **IndexedDB** — persistent, offline, no server required
- Scene presets stored as JSON in IndexedDB
- Assets tagged with: category, subcategory, license type, loop-point data, sample rate

### State Management
- Layer graph represented as serializable JSON state
- AudioParam changes scheduled with ramp functions — no discontinuities
- Dimension state drives scheduled ramps across all mapped params simultaneously

### Deployment
- **Progressive Web App (PWA)** — installable from browser, works offline, no app store
- **Capacitor wrapper** — native iOS/Android shell for background audio session support
- Background audio via native audio session (critical for tinnitus/sleep use case)

### Source Attribution
Primary free asset sources:
- **Freesound.org** — CC licensed field recordings
- **BBC Sound Effects Library** — free for personal/non-commercial use, high production quality
- **xeno-canto.org** — comprehensive bird call database
- **Internet Archive** — historical and rare field recordings
- **Zapsplat** — free tier with attribution

License tracking per asset (CC0, CC-BY, CC-BY-NC) stored in asset metadata. CC0 assets only for any commercial preset library.

---

## Competitive Positioning

| Tool | Synthesis | Export | Dimensions | Game Audio | Price |
|------|-----------|--------|------------|------------|-------|
| myNoise | No | No | No | No | Freemium |
| Noisli | No | No | No | No | Freemium |
| FMOD | No | Yes | Yes | Yes | Free/Licensed |
| Wwise | No | Yes | Yes | Yes | Free/Licensed |
| Ableton | Yes | Yes | Manual | Via Max | $$$  |
| **Soundscape** | **Yes** | **Yes** | **Yes** | **Yes** | **Free/PWA** |

FMOD and Wwise are the only tools with comparable dimensional capability, but both require significant technical expertise, desktop software installation, and integration work. Neither is accessible to a solo podcaster or a tinnitus sufferer. Soundscape runs in a browser tab.

---

## Monetization Paths

**Content production** — use the tool to produce ambient soundscape tracks, upload to Spotify/YouTube Music/Apple Music. The tool and the content library are mutually promotional.

**Premium scene library** — core tool free, curated professional scene packs as one-time purchases (Medieval Fantasy Pack, Sci-Fi Environments Pack, Horror Atmosphere Pack, etc.)

**Asset library subscription** — access to a growing cloud library of high-quality recorded samples, beyond the bundled free set.

**Pro export features** — ambisonic export, stems, dimension snapshot pairs as a paid tier targeting game/film professionals.

**Licensing to developers** — the dimensional engine as a JavaScript library for integration into other tools or game engines.

---

## Development Sequence

Each phase is independently shippable and useful.

**Phase 1 — Core engine** *(complete)*
Layered synthesis, noise generators, binaural beats, per-layer controls, spectrum visualizer

**Phase 2 — Asset pipeline**
File import, IndexedDB storage, category/tag browser, loop-point detection

**Phase 3 — Export**
OfflineAudioContext render, WAV export, MP3 encode via lamejs, loop export with metadata

**Phase 4 — Processing**
Convolution reverb, spatial panner, delay, per-layer EQ, voice ducking

**Phase 5 — Randomization**
Oneshot mode, probabilistic retrigger, variant pools, parameter variance ranges

**Phase 6 — Dimensional system**
Dimension definition, per-layer curve mapping, smooth crossfade engine, game API

**Phase 7 — Timeline**
Automation lanes, dimension curves, scene markers, loop region, linear render

**Phase 8 — Scene presets**
Save/load, built-in library, import/export, community sharing infrastructure

**Phase 9 — Native packaging**
Capacitor wrapper, background audio session, iOS/Android distribution

---

## Summary

Soundscape is a generative layered audio engine that lives in the browser and exports to any format a creator needs. Its dimensional crossfading system — where any parameter can be mapped to named axes like intensity, time of day, or weather state — makes it uniquely suited for adaptive audio that responds to context rather than just playing back statically. The tool serves everyone from a tinnitus sufferer who needs a precisely tuned masking noise to a game developer who needs adaptive forest ambience without learning FMOD, and it does so through a single coherent architecture built entirely on open web standards.

The working prototype already demonstrates the core synthesis and layering engine. Everything else on the roadmap is additive.

---

*Generated from design conversation — living document, update as scope evolves*
