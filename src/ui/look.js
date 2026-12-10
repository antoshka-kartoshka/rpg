import { HAIR_OPTIONS, SKIN_OPTIONS } from '../art/palette.js';

/** Внешность персонажа из параметров создания/состояния. */
export function buildLook({ body = 0, hair = 0, skin = 0 }) {
  const h = HAIR_OPTIONS[hair] ?? HAIR_OPTIONS[0];
  const s = SKIN_OPTIONS[skin] ?? SKIN_OPTIONS[0];
  return {
    style: body === 1 ? 'ponytail' : 'short', outfit: 'student', body,
    hair: h.color, hairShade: h.shade, skin: s.color, skinShade: s.shade, eye: '#3a5fc4'
  };
}
