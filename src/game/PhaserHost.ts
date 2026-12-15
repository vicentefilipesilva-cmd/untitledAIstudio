/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import Phaser from 'phaser';
import type { MutableRefObject } from 'react';
import { GameEngine } from './engine';
import { OAKHAVEN_TILED_MAP } from './maps';
import type { MapData } from '../types/game';
import { spriteManager } from './sprites';
import { SCREEN_HEIGHT, SCREEN_WIDTH, TILE_SIZE } from '../types/game';
import { createWorldMapRenderData, getWorldTerrainTheme, type WorldTerrainTheme } from './worldMapRenderData';

export class AdventureScene extends Phaser.Scene {
  private readonly engineRef: MutableRefObject<GameEngine | null>;
  private frameTexture: Phaser.Textures.CanvasTexture | null = null;
  private readonly worldLayers: Phaser.Tilemaps.TilemapLayer[] = [];
  private readonly tileGidsByCharacter = new Map<string, number>();
  private readonly createdAtlasKeys = new Set<string>();
  private grassVariantGid = 0;
  private canopyGid = 0;
  private bridgeGid = 0;
  private waterAnimationGids: number[] = [];
  private waterTilePositions: Array<{ x: number; y: number }> = [];
  private waterFrame = -1;
  private activeTilemap: Phaser.Tilemaps.Tilemap | null = null;
  private activeMapData: MapData | null = null;
  private activeLayout: string[] | null = null;

  constructor(engineRef: MutableRefObject<GameEngine | null>) {
    super('adventure');
    this.engineRef = engineRef;
  }

  public create() {
    const frameCanvas = document.createElement('canvas');
    frameCanvas.width = SCREEN_WIDTH * 2;
    frameCanvas.height = SCREEN_HEIGHT * 2;
    this.engineRef.current = new GameEngine(frameCanvas);
    this.syncMapRenderer();
    this.frameTexture = this.textures.addCanvas('adventure-frame', frameCanvas);
    this.add.image(0, 0, 'adventure-frame')
      .setOrigin(0, 0)
      .setDisplaySize(SCREEN_WIDTH * 2, SCREEN_HEIGHT * 2)
      .setScrollFactor(0)
      .setDepth(10);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.shutdown, this);
  }

  public update() {
    const engine = this.engineRef.current;
    if (!engine) return;
    engine.update();
    this.syncMapRenderer();
    this.syncAnimatedWater();
    engine.render();
    this.frameTexture?.refresh();
  }

  private createWorldTilesetTexture(theme: WorldTerrainTheme) {
    const textureKey = `world-tiles-${theme}`;
    if (this.createdAtlasKeys.has(textureKey)) return;

    const sourceTileset = OAKHAVEN_TILED_MAP.tilesets[0];
    if (!sourceTileset) throw new Error('The world map tileset is missing.');

    const atlas = document.createElement('canvas');
    atlas.width = sourceTileset.columns * sourceTileset.tilewidth;
    atlas.height = Math.ceil(sourceTileset.tilecount / sourceTileset.columns) * sourceTileset.tileheight;
    const context = atlas.getContext('2d');
    if (!context) throw new Error('Unable to create the Oakhaven tileset atlas.');
    context.imageSmoothingEnabled = false;
    this.waterAnimationGids = [];

    for (const tile of sourceTileset.tiles) {
      const spriteName = tile.properties?.find(property => property.name === 'sprite')?.value;
      const character = tile.properties?.find(property => property.name === 'character')?.value;
      if (typeof spriteName !== 'string' || typeof character !== 'string') {
        throw new Error(`World tileset entry ${tile.id} has no sprite or character mapping.`);
      }
      const regionalSpriteName = `tile_${theme}_${spriteName.slice('tile_'.length)}`;
      const source = spriteManager.sprites[regionalSpriteName] ||
        spriteManager.sprites[`terrain_${spriteName}`] ||
        spriteManager.sprites[spriteName];
      if (!source) throw new Error(`World map sprite "${spriteName}" is unavailable.`);
      context.drawImage(
        source,
        (tile.id % sourceTileset.columns) * sourceTileset.tilewidth,
        Math.floor(tile.id / sourceTileset.columns) * sourceTileset.tileheight,
        sourceTileset.tilewidth,
        sourceTileset.tileheight
      );

      const gid = sourceTileset.firstgid + tile.id;
      if (!this.tileGidsByCharacter.has(character)) this.tileGidsByCharacter.set(character, gid);
      if (spriteName === 'tile_grass_alt') this.grassVariantGid = gid;
      if (character === '~') this.canopyGid = gid;
      if (character === '=') this.bridgeGid = gid;
      if (/^W[0-2]$/.test(character)) {
        this.waterAnimationGids[Number(character[1])] = gid;
      }
    }

    if (!this.tileGidsByCharacter.has('.') || !this.tileGidsByCharacter.has('T') ||
      !this.grassVariantGid || !this.canopyGid || !this.bridgeGid ||
      this.waterAnimationGids.length !== 3 || this.waterAnimationGids.some(gid => !gid)) {
      throw new Error('The world tileset is missing required terrain, bridge, canopy, or water animation entries.');
    }

    this.textures.addCanvas(textureKey, atlas);
    this.createdAtlasKeys.add(textureKey);
  }

  private createWorldTilemap(mapData: MapData) {
    this.activeTilemap?.destroy();
    this.activeTilemap = null;
    this.worldLayers.length = 0;
    this.waterTilePositions = [];
    this.waterFrame = -1;

    const theme = getWorldTerrainTheme(mapData);
    this.createWorldTilesetTexture(theme);
    const mapDefinition = OAKHAVEN_TILED_MAP;
    const sourceTileset = mapDefinition.tilesets[0];
    if (!sourceTileset) throw new Error('The world map tileset is missing.');
    const textureKey = `world-tiles-${theme}`;
    const tilemap = this.make.tilemap({
      tileWidth: TILE_SIZE,
      tileHeight: TILE_SIZE,
      width: mapData.width,
      height: mapData.height
    });
    this.activeTilemap = tilemap;
    const tileset = tilemap.addTilesetImage(
      sourceTileset.name,
      textureKey,
      TILE_SIZE,
      TILE_SIZE,
      0,
      0,
      sourceTileset.firstgid
    );
    if (!tileset) throw new Error('Phaser could not create the world tileset.');

    const renderData = createWorldMapRenderData(mapData, {
      byCharacter: this.tileGidsByCharacter,
      grassVariant: this.grassVariantGid,
      canopy: this.canopyGid,
      bridge: this.bridgeGid
    });
    const renderLayers = [
      { name: 'ground', data: renderData.ground },
      { name: 'structures', data: renderData.structures },
      { name: 'canopy', data: renderData.canopy }
    ];

    for (const [depth, sourceLayer] of renderLayers.entries()) {
      const layer = tilemap.createBlankLayer(
        sourceLayer.name,
        tileset,
        0,
        0,
        mapData.width,
        mapData.height,
        TILE_SIZE,
        TILE_SIZE
      );
      if (!layer) throw new Error(`Phaser could not create the world "${sourceLayer.name}" layer.`);
      sourceLayer.data.forEach((gid, index) => {
        if (gid === 0) return;
        const placed = layer.putTileAt(gid, index % mapData.width, Math.floor(index / mapData.width), false);
        if (!placed) throw new Error(`Phaser could not place tile gid ${gid} in "${sourceLayer.name}".`);
      });
      layer.setScale(2);
      layer.setDepth(depth);
      this.worldLayers.push(layer);
    }

    this.cameras.main.setBounds(
      0,
      0,
      mapData.width * TILE_SIZE * 2,
      mapData.height * TILE_SIZE * 2
    );
    mapData.layout.forEach((row, y) => {
      for (let x = 0; x < row.length; x++) {
        if (row[x] === 'W') this.waterTilePositions.push({ x, y });
      }
    });
    this.activeMapData = mapData;
    this.activeLayout = mapData.layout.slice();
  }

  private syncMapRenderer() {
    const engine = this.engineRef.current;
    if (!engine) return;
    const layoutChanged = !this.activeLayout ||
      this.activeLayout.length !== engine.currentMapData.layout.length ||
      engine.currentMapData.layout.some((row, index) => this.activeLayout?.[index] !== row);
    if (this.activeMapData !== engine.currentMapData || layoutChanged) {
      this.createWorldTilemap(engine.currentMapData);
    }
    engine.externalMapRendererEnabled = true;
    for (const layer of this.worldLayers) layer.setVisible(true);
    this.cameras.main.setScroll(engine.camera.x * 2, engine.camera.y * 2);
  }

  private syncAnimatedWater() {
    const frame = Math.floor(Date.now() / 350) % this.waterAnimationGids.length;
    if (frame === this.waterFrame || this.waterTilePositions.length === 0) return;
    const structuresLayer = this.worldLayers[1];
    const gid = this.waterAnimationGids[frame];
    if (!structuresLayer || gid === undefined) return;
    for (const position of this.waterTilePositions) {
      structuresLayer.putTileAt(gid, position.x, position.y, false);
    }
    this.waterFrame = frame;
  }

  private shutdown() {
    this.engineRef.current?.stop();
    this.engineRef.current = null;
    this.frameTexture = null;
    this.activeTilemap?.destroy();
    this.activeTilemap = null;
    this.worldLayers.length = 0;
    this.waterTilePositions = [];
    this.activeMapData = null;
    this.activeLayout = null;
  }
}
