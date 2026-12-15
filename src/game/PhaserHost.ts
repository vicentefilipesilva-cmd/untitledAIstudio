/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import Phaser from 'phaser';
import type { MutableRefObject } from 'react';
import { GameEngine } from './engine';
import { OAKHAVEN_TILED_MAP } from './maps';
import type { TiledTileLayer } from './tiledMap';
import oakhavenTilesetUrl from './maps/oakhaven-tiles.png';
import { SCREEN_HEIGHT, SCREEN_WIDTH, TILE_SIZE } from '../types/game';

export class AdventureScene extends Phaser.Scene {
  private readonly engineRef: MutableRefObject<GameEngine | null>;
  private frameTexture: Phaser.Textures.CanvasTexture | null = null;
  private readonly oakhavenLayers: Phaser.Tilemaps.TilemapLayer[] = [];

  constructor(engineRef: MutableRefObject<GameEngine | null>) {
    super('adventure');
    this.engineRef = engineRef;
  }

  public preload() {
    this.load.image('oakhaven-tiles', oakhavenTilesetUrl);
  }

  public create() {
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
        layer.type === 'tilelayer' && (layer.name === 'ground' || layer.name === 'structures')
    );
    if (renderLayers.length !== 2) {
      throw new Error('Oakhaven must define ground and structures Tiled layers.');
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
