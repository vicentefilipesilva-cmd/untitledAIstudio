/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import Phaser from 'phaser';
import type { MutableRefObject } from 'react';
import { GameEngine } from './engine';
import { SCREEN_HEIGHT, SCREEN_WIDTH } from '../types/game';

export class AdventureScene extends Phaser.Scene {
  private readonly engineRef: MutableRefObject<GameEngine | null>;
  private frameTexture: Phaser.Textures.CanvasTexture | null = null;

  constructor(engineRef: MutableRefObject<GameEngine | null>) {
    super('adventure');
    this.engineRef = engineRef;
  }

  public create() {
    const frameCanvas = document.createElement('canvas');
    frameCanvas.width = SCREEN_WIDTH * 2;
    frameCanvas.height = SCREEN_HEIGHT * 2;
    this.engineRef.current = new GameEngine(frameCanvas);
    this.frameTexture = this.textures.addCanvas('adventure-frame', frameCanvas);
    this.add.image(0, 0, 'adventure-frame')
      .setOrigin(0, 0)
      .setDisplaySize(SCREEN_WIDTH * 2, SCREEN_HEIGHT * 2);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.shutdown, this);
  }

  public update() {
    const engine = this.engineRef.current;
    if (!engine) return;
    engine.update();
    engine.render();
    this.frameTexture?.refresh();
  }

  private shutdown() {
    this.engineRef.current?.stop();
    this.engineRef.current = null;
    this.frameTexture = null;
  }
}
