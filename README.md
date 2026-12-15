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

Regional roads, forest clearings, and settlement layouts are composed in `src/game/authoredMaps.ts`. All campaign regions and town interiors now have editable Tiled sources in `src/game/maps/`, including Oakhaven, Whispering Weald, Aiguemorte, Val-de-Loire, Orléans, Tours, Dijon, Royal Road, and Château Noir. Regenerate their gameplay, ground, structure, canopy, bridge, animated-water, and exit metadata together with:

`npm run generate:tiled-maps`

Regenerate the shared editor tileset image with:

`node scripts/generateEnvironmentTileset.mjs`

The Phaser renderer builds regional atlases from the game's original sprite assets and renders every world map through separate ground, structure, and overhead layers. The existing map adapter keeps gameplay collision, exits, puzzles, and quests on their current data model.
