/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef } from 'react';
import type { GameEngine } from '../game/engine';
import { SCREEN_HEIGHT, SCREEN_WIDTH } from '../types/game';

interface GBAConsoleProps {
  engineRef: React.MutableRefObject<GameEngine | null>;
  scanlinesActive: boolean;
  isFullscreen: boolean;
  isOverlayOpen: boolean;
  isJournalOpen: boolean;
  onToggleFullscreen: () => void;
  onOpenJournal: () => void;
  onSwitchJournalTab: (direction: 'left' | 'right') => void;
  onOpenMap: () => void;
}

export const GBAConsole: React.FC<GBAConsoleProps> = ({
  engineRef,
  scanlinesActive,
  isFullscreen,
  isOverlayOpen,
  isJournalOpen,
  onToggleFullscreen,
  onOpenJournal,
  onSwitchJournalTab,
  onOpenMap
}) => {
  const phaserHostRef = useRef<HTMLDivElement | null>(null);
  const onOpenJournalRef = useRef(onOpenJournal);
  const onOpenMapRef = useRef(onOpenMap);
  const isOverlayOpenRef = useRef(isOverlayOpen);
  const isJournalOpenRef = useRef(isJournalOpen);
  const onSwitchJournalTabRef = useRef(onSwitchJournalTab);

  useEffect(() => {
    onOpenJournalRef.current = onOpenJournal;
    onOpenMapRef.current = onOpenMap;
    isOverlayOpenRef.current = isOverlayOpen;
    isJournalOpenRef.current = isJournalOpen;
    onSwitchJournalTabRef.current = onSwitchJournalTab;
  }, [isOverlayOpen, isJournalOpen, onOpenJournal, onOpenMap, onSwitchJournalTab]);

  useEffect(() => {
    if (!phaserHostRef.current) return;
    let cancelled = false;
    let phaserGame: { destroy: (removeCanvas: boolean, noReturn?: boolean) => void } | null = null;

    void Promise.all([import('phaser'), import('../game/PhaserHost')]).then(([phaserModule, hostModule]) => {
      if (cancelled || !phaserHostRef.current) return;
      const Phaser = phaserModule.default;
      phaserGame = new Phaser.Game({
        type: Phaser.AUTO,
        width: SCREEN_WIDTH * 2,
        height: SCREEN_HEIGHT * 2,
        parent: phaserHostRef.current,
        backgroundColor: '#080a10',
        render: {
          antialias: false,
          pixelArt: true,
          roundPixels: true,
          clearBeforeRender: true
        },
        scale: {
          mode: Phaser.Scale.FIT,
          autoCenter: Phaser.Scale.CENTER_BOTH
        },
        fps: {
          target: 60,
          forceSetTimeOut: false
        },
        scene: [new hostModule.AdventureScene(engineRef)]
      });
    }).catch(error => {
      console.error('Unable to initialize the Phaser game.', error);
    });

    const getEngine = () => engineRef.current;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.repeat && ['shift', 'c'].includes(e.key.toLowerCase())) {
        e.preventDefault();
        return;
      }
      const lower = e.key.toLowerCase();
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
        e.preventDefault();
      }
      if (e.key === 'Tab' || lower === 'j') {
        e.preventDefault();
        if (!e.repeat) onOpenJournalRef.current();
        return;
      }
      if (isJournalOpenRef.current && ['ArrowLeft', 'ArrowRight'].includes(e.key)) {
        e.preventDefault();
        if (!e.repeat) onSwitchJournalTabRef.current(e.key === 'ArrowLeft' ? 'left' : 'right');
        return;
      }
      if (lower === 'm' && !getEngine()?.isGameOver) {
        e.preventDefault();
        if (!e.repeat) onOpenMapRef.current();
        return;
      }
      if (isOverlayOpenRef.current) {
        getEngine()?.releaseInputs();
        return;
      }
      getEngine()?.handleKeyDown(e.key);
    };

    const handleKeyUp = (e: KeyboardEvent) => getEngine()?.handleKeyUp(e.key);
    const handleBlur = () => getEngine()?.releaseInputs();
    const handleVisibilityChange = () => {
      if (document.hidden) getEngine()?.releaseInputs();
    };
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleBlur);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      cancelled = true;
      phaserGame?.destroy(true);
      engineRef.current?.stop();
      engineRef.current = null;
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlur);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  return (
    <section className={`game-stage ${isFullscreen ? 'game-stage-fullscreen' : ''}`} aria-label="Game screen">
      <div className="game-screen-wrap">
        <div
          ref={phaserHostRef}
          className="game-phaser-host"
          onClick={() => engineRef.current?.handleActionPress('interact')}
          aria-label="Legend of the Chivalric Fall game. Use WASD or arrow keys to move."
          title="Click to interact; use WASD or arrow keys to move"
        />
        {scanlinesActive && (
          <div
            className="game-scanlines"
            aria-hidden="true"
            style={{
              backgroundImage: 'linear-gradient(rgba(18, 16, 16, 0) 50%, rgba(0, 0, 0, 0.28) 50%)',
              backgroundSize: '100% 4px'
            }}
          />
        )}
        <div className={`game-screen-controls ${isFullscreen ? 'game-screen-controls-fullscreen' : ''}`}>
          <button type="button" onClick={onOpenJournal} title="Open journal (J)">
            Journal <kbd>J</kbd>
          </button>
          <button type="button" onClick={onOpenMap} title="Open map (M)">
            Map <kbd>M</kbd>
          </button>
          <button
            type="button"
            onClick={onToggleFullscreen}
            title={isFullscreen ? 'Leave fullscreen (Esc)' : 'Play fullscreen'}
          >
            {isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
          </button>
        </div>
        <div className="touch-controls" aria-label="Touch game controls">
          <div className="touch-dpad" aria-label="Movement">
            {([
              ['ArrowUp', '▲', 'Move up'],
              ['ArrowLeft', '◀', 'Move left'],
              ['ArrowDown', '▼', 'Move down'],
              ['ArrowRight', '▶', 'Move right']
            ] as const).map(([key, label, description]) => (
              <button
                key={key}
                type="button"
                aria-label={description}
                onPointerDown={event => {
                  event.preventDefault();
                  event.stopPropagation();
                  if (isOverlayOpenRef.current) return;
                  event.currentTarget.setPointerCapture(event.pointerId);
                  engineRef.current?.handleKeyDown(key);
                }}
                onPointerUp={event => {
                  event.preventDefault();
                  event.stopPropagation();
                  engineRef.current?.handleKeyUp(key);
                }}
                onPointerCancel={() => engineRef.current?.handleKeyUp(key)}
                onLostPointerCapture={() => engineRef.current?.handleKeyUp(key)}
                onClick={event => event.stopPropagation()}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="touch-actions" aria-label="Actions">
            {([
              [' ', 'Attack', 'Attack'],
              ['e', 'Talk', 'Interact'],
              ['x', 'Guard', 'Shield'],
              ['Shift', 'Dash', 'Dash']
            ] as const).map(([key, label, description]) => (
              <button
                key={label}
                type="button"
                aria-label={description}
                onPointerDown={event => {
                  event.preventDefault();
                  event.stopPropagation();
                  if (isOverlayOpenRef.current) return;
                  event.currentTarget.setPointerCapture(event.pointerId);
                  if (key === 'Shift') engineRef.current?.handleActionPress('dash');
                  else engineRef.current?.handleKeyDown(key);
                }}
                onPointerUp={event => {
                  event.preventDefault();
                  event.stopPropagation();
                  if (key !== 'Shift') engineRef.current?.handleKeyUp(key);
                }}
                onPointerCancel={() => {
                  if (key !== 'Shift') engineRef.current?.handleKeyUp(key);
                }}
                onLostPointerCapture={() => {
                  if (key !== 'Shift') engineRef.current?.handleKeyUp(key);
                }}
                onClick={event => event.stopPropagation()}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>
      {!isFullscreen && (
        <p className="game-controls-hint">
          Move: WASD / arrows <span>·</span> Interact: E / Enter <span>·</span> Attack: Space / Z <span>·</span> Journal: J / Tab <span>·</span> Touch controls on mobile
        </p>
      )}
    </section>
  );
};
