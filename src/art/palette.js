/** Единая художественная палитра Эйларии. Все спрайты и тайлы берут цвета отсюда. */
export const PAL = {
  outline: '#1a1226',
  // природа
  grass: '#4faf5c', grassHi: '#6cc96f', grassLo: '#3c8c4a', grassDk: '#2f7040',
  dgrass: '#357a4a', dgrassHi: '#4a955c', dgrassLo: '#28603c',
  forest: '#2c5e40', forestHi: '#3a7350', forestLo: '#1f4a32',
  dirt: '#c9a06a', dirtHi: '#dcb884', dirtLo: '#a87f4e',
  sand: '#e3cf9a', sandLo: '#c4ad76',
  cobble: '#9aa0b8', cobbleHi: '#b4bad0', cobbleLo: '#7c829c', cobbleLine: '#666c86',
  water: '#3f8fd4', waterHi: '#6db8ea', waterLo: '#2f6fb0', waterFoam: '#bfe6f7',
  trunk: '#7a5236', trunkHi: '#96693f', trunkLo: '#5c3d28',
  leaf: '#3f9552', leafHi: '#5cb56a', leafLo: '#2e7440',
  dleaf: '#2c6e46', dleafHi: '#3d8a58', dleafLo: '#1e5234',
  flowerRed: '#ff6b81', flowerYellow: '#ffd166', flowerBlue: '#7cc4ff', flowerWhite: '#f4f0ff',
  rock: '#8d92a8', rockHi: '#a9aec2', rockLo: '#6a6f85',
  // строения
  wallStone: '#b8b0a0', wallStoneHi: '#d0c8b8', wallStoneLo: '#948c7c', wallStoneLine: '#7c7466',
  wallWood: '#a07850', wallWoodHi: '#bc9264', wallWoodLo: '#7c5a3a', wallWoodLine: '#64472e',
  wallAcademy: '#d8dcf0', wallAcademyHi: '#eef1ff', wallAcademyLo: '#aab0d0', wallAcademyLine: '#8890b8',
  roofRed: '#c4503c', roofRedHi: '#e06a50', roofRedLo: '#96382a',
  roofBlue: '#4a5fc4', roofBlueHi: '#6478e0', roofBlueLo: '#364696',
  wood: '#b08856', woodHi: '#c8a06c', woodLo: '#8c6a40', woodLine: '#745634',
  carpetRed: '#a03c50', carpetRedHi: '#bc5064', carpetRedLo: '#7c2c3e',
  carpetBlue: '#3c5aa0', carpetBlueHi: '#5070bc', carpetBlueLo: '#2c447c',
  gold: '#e8b64c', goldHi: '#ffd98a', goldLo: '#a97f2e',
  // подземелье
  cave: '#565064', caveHi: '#6a6478', caveLo: '#443f52',
  caveWall: '#38334a', caveWallHi: '#4a4460', caveWallLo: '#2a2638',
  root: '#5c4a38', rootHi: '#74604a', rootLo: '#443628',
  crystal: '#7ce8ff', crystalHi: '#c4f4ff', crystalLo: '#3fa8cc',
  crystalViolet: '#b78cff', crystalVioletHi: '#dcc8ff', crystalVioletLo: '#7c52cc',
  // магия
  fire: '#ff8c42', fireHi: '#ffd166', fireLo: '#e0502a',
  waterMagic: '#4dc9ff', waterMagicHi: '#a8e8ff',
  wind: '#9fe8b4', windHi: '#d8ffe4',
  earth: '#d8b47c', earthHi: '#f0d4a4',
  light: '#ffe9a0', lightHi: '#fff8dc',
  dark: '#b06ce8', darkHi: '#d8b0ff',
  // персонажи
  skin: ['#f2c9a0', '#e0ac7e', '#b07c52'],
  skinShade: ['#d8a87c', '#c49066', '#946240'],
  hairColors: ['#3a3448', '#8a5a3a', '#e8d8a0', '#c4503c', '#5a7ac4', '#b06ce8', '#e8e8f0', '#4a955c'],
  hairShade: ['#26222f', '#6c4228', '#c4b478', '#96382a', '#3c5a96', '#7c52cc', '#b8b8c8', '#2e7440'],
  eye: '#3a5fc4',
  cloth: '#4a5fc4', clothHi: '#6478e0', clothLo: '#364696',
  robe: '#7c52cc', robeHi: '#9a70e8', robeLo: '#5c3a9c',
  leather: '#8c6a40', leatherHi: '#a8845a', leatherLo: '#6c5030',
  steel: '#aab2c8', steelHi: '#ccd4e8', steelLo: '#7c849c',
  white: '#f4f0ff', whiteLo: '#c8c4dc',
  red: '#e0506a', redLo: '#a83248',
  green: '#5ee06b', greenLo: '#3aa04a',
  bone: '#e8e4d4', boneLo: '#b8b4a4',
  slime: '#5ecb6a', slimeHi: '#9fe8a4', slimeLo: '#3a9c4a',
  wolf: '#8a92ac', wolfHi: '#aab2c8', wolfLo: '#646c86',
  spirit: '#9c6ce0', spiritHi: '#c8a4ff', spiritLo: '#6c44b0',
  bossRoot: '#6c5640', bossRootHi: '#8a7256', bossRootLo: '#4c3c2c', bossCore: '#9fe86b', bossCoreHi: '#d8ffb0'
};

/** Варианты волос для создания персонажа: [название, цвет, тень]. */
export const HAIR_OPTIONS = PAL.hairColors.map((c, i) => ({ color: c, shade: PAL.hairShade[i] }));
export const SKIN_OPTIONS = PAL.skin.map((c, i) => ({ color: c, shade: PAL.skinShade[i] }));
