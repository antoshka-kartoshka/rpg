import Phaser from 'phaser';

/**
 * Клавиатура: WASD/стрелки — движение; J/Space — атака, K/Shift — рывок,
 * 1/2 — магия, E — действие, Q — зелье, Tab/I — меню, M — карта, Esc — пауза.
 * Действия ловятся событием 'down' клавиши (надёжно даже для очень быстрых нажатий).
 */
export class KeyboardControls {
  constructor(scene, input) {
    this.input = input;
    const kb = scene.input.keyboard;
    this.keys = kb.addKeys({
      up: 'W', down: 'S', left: 'A', right: 'D',
      up2: 'UP', down2: 'DOWN', left2: 'LEFT', right2: 'RIGHT'
    });
    kb.addCapture(['SPACE', 'TAB', 'UP', 'DOWN', 'LEFT', 'RIGHT', 'SHIFT']);
    this.vec = { x: 0, y: 0 };
    const bind = (code, action) => {
      const k = kb.addKey(code);
      k.on('down', () => this.input.trigger(action));
    };
    bind('J', 'attack'); bind('SPACE', 'attack');
    bind('K', 'dodge'); bind('SHIFT', 'dodge');
    bind('ONE', 'spell1'); bind('TWO', 'spell2');
    bind('E', 'interact'); bind('Q', 'potion');
    bind('TAB', 'menu'); bind('I', 'menu');
    bind('M', 'map'); bind('ESC', 'pause');
  }
  update() {
    const k = this.keys;
    let x = 0, y = 0;
    if (k.left.isDown || k.left2.isDown) x -= 1;
    if (k.right.isDown || k.right2.isDown) x += 1;
    if (k.up.isDown || k.up2.isDown) y -= 1;
    if (k.down.isDown || k.down2.isDown) y += 1;
    this.vec.x = x; this.vec.y = y;
  }
  reset() {
    this.vec.x = 0; this.vec.y = 0;
    for (const k of Object.values(this.keys)) k.reset?.();
  }
}
