# Soundscape Container Format Specification
### `.soundscape` File Format — Version 1.0.0

---

## Overview

A `.soundscape` file is a ZIP archive with a defined internal structure. It packages a scene descriptor with any audio assets that are not part of the guaranteed baseline library, making scenes fully self-contained and portable across devices, platforms, and renderer versions.

The format follows the same pattern used by EPUB, DOCX, XLSX, and JAR — a renamed zip with a known internal layout. Any standard ZIP library can read and write `.soundscape` files.

---

## File Extension and MIME Type

| Property | Value |
|----------|-------|
| Extension | `.soundscape` |
| MIME type | `application/x-soundscape` |
| Magic bytes | `PK\x03\x04` (standard ZIP local file header) |

---

## Internal Structure

```
scene.soundscape
├── manifest.json              ← Required. Scene descriptor (schema v1.1+)
├── container.json             ← Required. Container manifest (defined below)
├── assets/                    ← Required directory, may be empty
│   ├── {uuid}.wav             ← Bundled audio assets, named by UUID
│   ├── {uuid}.wav
│   └── {uuid}.flac
├── thumbnails/                ← Optional directory
│   └── {uuid}.jpg             ← Scene thumbnail image
├── impulses/                  ← Optional directory
│   └── {uuid}.wav             ← Bundled impulse response assets
└── meta/
    ├── attribution.txt        ← Required if any CC-BY/CC-BY-SA assets present
    └── README.txt             ← Optional. Human-readable scene notes
```

### Rules

1. `manifest.json` must be the first file in the archive (stored at offset 0 after the ZIP local file header). This allows renderers to read the descriptor without scanning the full archive.
2. All paths are relative to the archive root. No absolute paths. No path traversal (`../`) permitted.
3. Directory names are lowercase. File names in `assets/` and `impulses/` are the asset UUID followed by the original file extension, lowercase. Example: `a1b2c3d4-0001-0001-0001-000000000001.wav`.
4. The archive must not be password-protected or use encryption.
5. The archive must not use ZIP64 extensions unless the total uncompressed size exceeds 4 GB (which should never occur in practice for audio scenes).

---

## Compression Policy

Different file types compress differently. The following rules apply to all files within the archive:

| File type | Compression method | Rationale |
|-----------|-------------------|-----------|
| `manifest.json` | DEFLATE | Text compresses well; small file |
| `container.json` | DEFLATE | Text compresses well; small file |
| `meta/*.txt` | DEFLATE | Text compresses well |
| `assets/*.wav` | STORE (no compression) | PCM audio is incompressible; DEFLATE wastes CPU for no size benefit |
| `assets/*.flac` | STORE | Already internally compressed |
| `assets/*.mp3` | STORE | Already internally compressed |
| `assets/*.ogg` | STORE | Already internally compressed |
| `impulses/*.wav` | STORE | Same as audio assets |
| `thumbnails/*.jpg` | STORE | Already internally compressed |
| `thumbnails/*.png` | DEFLATE | PNG uses lossless compression but ZIP can improve it slightly |

Renderers must not reject archives that violate compression policy — this is a recommendation for authoring tools, not a validity constraint.

---

## container.json

A second JSON file at the archive root, separate from `manifest.json`. Contains metadata about the container itself that is independent of the scene descriptor.

```json
{
  "formatVersion": "1.0.0",
  "createdWith": "Soundscape Studio 1.0.0",
  "createdAt": "2026-04-20T12:00:00Z",
  "schemaVersion": "1.1.0",
  "bundledAssets": [
    {
      "id": "a1b2c3d4-0001-0001-0001-000000000001",
      "path": "assets/a1b2c3d4-0001-0001-0001-000000000001.wav",
      "contentHash": "sha256:a3f1c2e4b5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1b2c3d4e5f6a7b8c9d0e1f2",
      "uncompressedSizeBytes": 5038592
    }
  ],
  "totalBundledSizeBytes": 5038592,
  "baselineLibraryVersion": "1.0.0",
  "requiredBaselineAssets": [
    {
      "id": "00000000-0000-0000-0000-000000000001",
      "contentHash": "sha256:0000000000000000000000000000000000000000000000000000000000000001"
    }
  ]
}
```

### Fields

| Field | Required | Description |
|-------|----------|-------------|
| `formatVersion` | Yes | Version of this container format spec |
| `createdWith` | No | Authoring tool name and version |
| `createdAt` | Yes | ISO 8601 timestamp of archive creation |
| `schemaVersion` | Yes | Schema version of the enclosed `manifest.json` |
| `bundledAssets` | Yes | Array of assets physically present in `assets/` or `impulses/` |
| `bundledAssets[].id` | Yes | UUID matching the asset manifest in `manifest.json` |
| `bundledAssets[].path` | Yes | Path within the archive |
| `bundledAssets[].contentHash` | Yes | SHA-256 hash for integrity verification |
| `bundledAssets[].uncompressedSizeBytes` | Yes | Uncompressed byte count for progress reporting |
| `totalBundledSizeBytes` | Yes | Sum of all `uncompressedSizeBytes` values |
| `baselineLibraryVersion` | Yes | The baseline library version this scene was authored against |
| `requiredBaselineAssets` | Yes | Baseline assets this scene depends on; renderer must verify it has them |

---

## Baseline Library

### Definition

The baseline library is a versioned, immutable set of audio assets that every conforming renderer is guaranteed to have installed. Scenes that use only baseline assets require no bundled media — the `.soundscape` file contains only JSON and is typically under 10 KB.

### Versioning Contract

- The baseline library version tracks the schema MAJOR version. Schema v1.x always uses baseline library L1. Schema v2.x always uses baseline library L2.
- **Baseline assets are never removed.** L2 is a strict superset of L1. A scene authored against L1 remains valid against any future renderer.
- New assets are added to the baseline in MINOR releases. A renderer implementing schema v1.3 has all L1 assets introduced up to v1.3.
- Each baseline asset has a stable UUID and content hash that never changes. The hash is the asset's identity.

### Baseline Asset Registry Format

The baseline registry is a separate published JSON document per MAJOR version:

```json
{
  "libraryVersion": "1.0.0",
  "schemaCompatibility": "^1.0.0",
  "assets": [
    {
      "id": "00000000-0000-0000-0000-000000000001",
      "label": "White Noise — 30s mono 48kHz",
      "category": "synthesis",
      "subcategory": "noise",
      "contentHash": "sha256:0000000000000000000000000000000000000000000000000000000000000001",
      "mediaType": "audio/wav",
      "durationSec": 30.0,
      "sampleRate": 48000,
      "channels": 1,
      "loopPoints": { "start": 0.5, "end": 29.5, "crossfadeSec": 0.1 },
      "license": "CC0",
      "introducedInVersion": "1.0.0"
    }
  ]
}
```

### Baseline Asset Categories for v1.0.0

The initial baseline library (L1) targets broad coverage across all major scene types. Assets are all CC0 to permit unrestricted commercial use. Minimum set:

**Synthesis / Generated**
- White noise (30s, mono, 48kHz)
- Pink noise (30s, mono, 48kHz)
- Brown noise (30s, mono, 48kHz)

**Impulse Responses (for convolution reverb)**
- Small room (dry studio)
- Medium room (living room)
- Large room (concert hall)
- Cathedral
- Cave
- Outdoor (minimal reverb)

**Weather**
- Light rain (60s, stereo, 48kHz)
- Heavy rain (60s, stereo, 48kHz)
- Distant thunder (oneshot, mono)
- Close thunder crack (oneshot, mono)
- Wind — light breeze (60s, stereo)
- Wind — strong (60s, stereo)

**Water**
- Small stream (60s, stereo)
- Ocean waves — calm (60s, stereo)
- Ocean waves — rough (60s, stereo)

**Insects / Biology**
- Cricket chorus — summer night (60s, stereo)
- Cicada chorus (60s, stereo)

**Birds**
- Dawn chorus — mixed (60s, stereo)
- Single robin (oneshot, mono)

**Urban**
- Light city traffic (60s, stereo)
- Coffee shop wash (60s, stereo)

**Indoor**
- Room tone — quiet interior (30s, stereo)
- Fire crackling — small (60s, stereo)

This initial set of approximately 25 assets covers the most common scene types. Extended packs (fantasy, sci-fi, historical, game-audio) ship as optional downloadable library packs, not baseline.

---

## Renderer Verification Sequence

When a renderer opens a `.soundscape` file, it must follow this sequence before rendering:

```
1. OPEN ARCHIVE
   - Verify magic bytes PK\x03\x04
   - Reject if encrypted or corrupted

2. READ container.json
   - Parse and validate against container format version
   - Check schemaVersion is supported by this renderer
     → If MAJOR version too high: reject with "unsupported schema version"
     → If MAJOR version lower: apply migration if available, else reject

3. VERIFY BUNDLED ASSETS
   For each entry in container.json bundledAssets:
     - Locate file at specified path within archive
     - Compute SHA-256 of uncompressed bytes
     - Compare to contentHash
     → Mismatch: reject with "asset integrity failure: {uuid}"

4. VERIFY BASELINE ASSETS
   For each entry in container.json requiredBaselineAssets:
     - Locate asset in local baseline library by UUID
     - Compare contentHash to stored hash
     → Missing: reject with "missing baseline asset: {uuid}"
     → Mismatch: reject with "baseline asset corrupted: {uuid}"

5. READ manifest.json
   - Parse and validate against schema version from step 2
   - Validate all assetIds in layers resolve to entries in asset manifest
   - Validate all assetIds in asset manifest have a resolvable location

6. RESOLVE ASSETS
   For each asset in manifest:
     - location "baseline"  → load from local baseline library by UUID
     - location "bundled"   → load from archive assets/ or impulses/ folder
     - location "library"   → load from local IndexedDB asset store by UUID
     - location "embedded"  → decode base64 from manifest.json
     - location "url"       → fetch from remote URI (warn user: non-deterministic)
     → Any asset unresolvable: halt with specific error listing missing UUIDs

7. BUILD AUDIO GRAPH
   - Construct OfflineAudioContext at export.sampleRate and export.durationSec
   - Initialize seeded PRNG with randomization.seed using xoshiro128++ algorithm
   - Build node graph from layers in order
   - Apply dimension default values and automation curves

8. RENDER
   - Call startRendering()
   - Apply fadeIn and fadeOut
   - Apply normalization if export.normalize is true
   - Encode to target format
   - Embed metadata and loop point smpl chunk if loopExport is defined
```

---

## Authoring Tool Requirements

Tools that produce `.soundscape` files must:

1. Generate a valid UUID v4 for every new scene (`meta.id`) and asset (`assets[].id`).
2. Compute and store SHA-256 content hashes for all non-URL assets at write time.
3. Store audio assets using the STORE compression method in the ZIP archive.
4. Ensure `manifest.json` is the first entry in the ZIP central directory.
5. Never bundle baseline assets — if an asset has `location: "baseline"`, it must not appear in `assets/` or `impulses/`.
6. Generate `container.json` with accurate `uncompressedSizeBytes` for each bundled asset.
7. Aggregate all CC-BY and CC-BY-SA attribution strings into `meta/attribution.txt`.
8. Validate the descriptor against the schema before writing.

---

## Partial Portability Levels

Not all `.soundscape` files are equally portable. The following levels are defined for documentation and UI purposes:

| Level | Name | Description |
|-------|------|-------------|
| 0 | **Universal** | Uses only baseline assets. Opens on any conforming renderer with no downloads. Typically < 10 KB. |
| 1 | **Self-Contained** | All non-baseline assets are bundled. Opens on any conforming renderer. May be large. |
| 2 | **Library-Dependent** | Some assets have `location: "library"`. Requires the recipient to have matching assets in their local library. |
| 3 | **URL-Dependent** | Some assets have `location: "url"`. Requires network access and remote availability. Not suitable for archival. |

Authoring tools should display the portability level prominently when exporting or sharing a scene. The recommended sharing format is Level 0 or Level 1.

---

## Version History

| Version | Date | Changes |
|---------|------|---------|
| 1.0.0 | 2026-04-20 | Initial specification |

---

## Open Questions for v1.1

- **Delta updates** — if a user wants to update one asset in a large bundle, should the format support patch archives that reference a base archive by hash? Would reduce re-download size for large library packs.
- **Asset streaming** — for very large scenes, should renderers be permitted to stream assets from the archive rather than decompressing to memory? Requires sequential access guarantees.
- **Signing** — should `.soundscape` files support an optional cryptographic signature for scene authenticity verification? Relevant if community sharing infrastructure is built.
- **Multi-scene archives** — should a single archive be permitted to contain multiple scenes sharing assets? Useful for album-style releases (e.g. "Four Seasons" pack with four scenes sharing a common asset library).
