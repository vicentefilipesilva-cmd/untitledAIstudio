/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import Phaser from 'phaser';
import type { MutableRefObject } from 'react';
import { GameEngine } from './engine';
import { OAKHAVEN_TILED_MAP } from './maps';
import type { TiledTileLayer } from './tiledMap';
import { spriteManager } from './sprites';
import { SCREEN_HEIGHT, SCREEN_WIDTH, TILE_SIZE } from '../types/game';

export class AdventureScene extends Phaser.Scene {
  private readonly engineRef: MutableRefObject<GameEngine | null>;
  private frameTexture: Phaser.Textures.CanvasTexture | null = null;
  private readonly oakhavenLayers: Phaser.Tilemaps.TilemapLayer[] = [];

  constructor(engineRef: MutableRefObject<GameEngine | null>) {
    super('adventure');
    this.engineRef = engineRef;
  }

  public create() {
    this.createOakhavenTilesetTexture();
    this.createOakhavenTilemap();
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
    engine.render();
    this.frameTexture?.refresh();
  }

  private createOakhavenTilesetTexture() {
    const sourceTileset = OAKHAVEN_TILED_MAP.tilesets[0];
    if (!sourceTileset) throw new Error('Oakhaven has no Tiled tileset.');

    const atlas = document.createElement('canvas');
    atlas.width = sourceTileset.columns * sourceTileset.tilewidth;
    atlas.height = Math.ceil(sourceTileset.tilecount / sourceTileset.columns) * sourceTileset.tileheight;
    const context = atlas.getContext('2d');
    if (!context) throw new Error('Unable to create the Oakhaven tileset atlas.');
    context.imageSmoothingEnabled = false;

    for (const tile of sourceTileset.tiles) {
      const spriteName = tile.properties?.find(property => property.name === 'sprite')?.value;
      if (typeof spriteName !== 'string') {
        throw new Error(`Oakhaven tile ${tile.id} has no sprite mapping.`);
      }
      const source = spriteManager.sprites[`terrain_${spriteName}`] || spriteManager.sprites[spriteName];
      if (!source) throw new Error(`Oakhaven sprite "${spriteName}" is unavailable.`);
      context.drawImage(
        source,
        (tile.id % sourceTileset.columns) * sourceTileset.tilewidth,
        Math.floor(tile.id / sourceTileset.columns) * sourceTileset.tileheight,
        sourceTileset.tilewidth,
        sourceTileset.tileheight
      );
    }

    this.textures.addCanvas('oakhaven-tiles', atlas);
  }

  private createOakhavenTilemap() {
    if (!this.textures.exists('oakhaven-tiles')) {
      throw new Error('Unable to load the Oakhaven Tiled tileset image.');
    }

    const mapDefinition = OAKHAVEN_TILED_MAP;
    if (mapDefinition.tilesets.length !== 1) {
      throw new Error('Oakhaven currently requires exactly one Tiled tileset.');
    }
    const sourceTileset = mapDefinition.tilesets[0];
    const tilemap = this.make.tilemap({
      tileWidth: mapDefinition.tilewidth,
      tileHeight: mapDefinition.tileheight,
      width: mapDefinition.width,
      height: mapDefinition.height
    });
    const tileset = tilemap.addTilesetImage(
      sourceTileset.name,
      'oakhaven-tiles',
      sourceTileset.tilewidth,
      sourceTileset.tileheight,
      0,
      0,
      sourceTileset.firstgid
    );
    if (!tileset) throw new Error('Phaser could not create the Oakhaven tileset.');

    const renderLayers = mapDefinition.layers.filter(
      (layer): layer is TiledTileLayer =>
        layer.type === 'tilelayer' &&
        (layer.name === 'ground' || layer.name === 'structures' || layer.name === 'canopy')
    );
    if (renderLayers.length !== 3) {
      throw new Error('Oakhaven must define ground, structures, and canopy Tiled layers.');
    }

    for (const [depth, sourceLayer] of renderLayers.entries()) {
      const layer = tilemap.createBlankLayer(
        sourceLayer.name,
        tileset,
        0,
        0,
        mapDefinition.width,
        mapDefinition.height,
        mapDefinition.tilewidth,
        mapDefinition.tileheight
      );
      if (!layer) throw new Error(`Phaser could not create the Oakhaven "${sourceLayer.name}" layer.`);
      sourceLayer.data.forEach((gid, index) => {
        if (gid === 0) return;
        const placed = layer.putTileAt(gid, index % mapDefinition.width, Math.floor(index / mapDefinition.width), false);
        if (!placed) throw new Error(`Phaser could not place tile gid ${gid} in "${sourceLayer.name}".`);
      });
      layer.setScale(2);
      layer.setDepth(depth);
      this.oakhavenLayers.push(layer);
    }

    this.cameras.main.setBounds(
      0,
      0,
      mapDefinition.width * TILE_SIZE * 2,
      mapDefinition.height * TILE_SIZE * 2
    );
  }

  private syncMapRenderer() {
    const engine = this.engineRef.current;
    const usingTiledRenderer = engine?.currentMapId === 'village';
    if (engine) engine.externalMapRendererEnabled = usingTiledRenderer;
    for (const layer of this.oakhavenLayers) layer.setVisible(usingTiledRenderer);
    if (usingTiledRenderer && engine) {
      this.cameras.main.setScroll(engine.camera.x * 2, engine.camera.y * 2);
    } else {
      this.cameras.main.setScroll(0, 0);
    }
  }

  private shutdown() {
    this.engineRef.current?.stop();
    this.engineRef.current = null;
    this.frameTexture = null;
    this.oakhavenLayers.length = 0;
  }
}
