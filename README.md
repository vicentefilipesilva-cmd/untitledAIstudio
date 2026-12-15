<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://ai.google.dev/static/site-assets/images/share-ais-513315318.png" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/8a95afca-9b41-4b31-932e-76d017dfcce6

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Set the `GEMINI_API_KEY` in [.env.local](.env.local) to your Gemini API key
3. Run the app:
   `npm run dev`

## World map authoring

Regional roads, forest clearings, and settlement layouts are composed in `src/game/authoredMaps.ts`. Oakhaven's editable Tiled source is `src/game/maps/oakhaven.tiled.json`; regenerate its gameplay, ground, structure, and canopy layers with:

`npx tsx scripts/bootstrapOakhaven.ts`

The Phaser renderer builds its tile atlas from the game's existing sprite assets, while the map adapter preserves the current gameplay data model.
