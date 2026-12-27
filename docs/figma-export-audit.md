# Figma export audit

## Desktop verification

The installed TactUI Kit was updated locally and run in Figma Desktop using the full export. The first attempt reported **File too large** because the installed UI retained a 500 KB limit. Updating ui.html resolved that error. The 841,801-byte export generated a kit.

Visual inspection found a serious layout issue. The first generated frame was approximately 1,620 × 72,781 px. A revised grid layout was then generated, but the second frame measured approximately 3,348 × 1,982,510 px in Figma. The revised layout needs further debugging. Both generated frames remain in the file for inspection. Import succeeds, visual quality does not yet meet the acceptance criteria.

The Desktop Bridge was unavailable, so inspection used the Figma UI. Individual component parity and all variable modes remain unverified.

- Catalog components: 158
- Specialized recipes: 5
- Captured previews: 153
- Missing previews: none
- Layers: 1751
- Auto Layout candidates: 779
- SVG layers: 176
- Layers extending outside preview bounds: 303
- SVG layers rejected by importer: 0
- Interactive previews: 50
- Structural issues: 0

## Issues

## Manual verification

Import the latest plugin in Figma Desktop and generate this JSON. Inspect layout, fonts, states, clipping and variable modes. Structural validation cannot establish visual parity.
