import * as THREE from 'three';

export const PALETTE = {
  background: '#08060D',
  primaryPink: '#E987B7',
  lightPink: '#F6C5DC',
  highlightWhite: '#FFF0F5',
  deepPink: '#D94D91',
  pollenGold: '#F5B84B',
  pollenAmber: '#E88F2A',
  stemGreen: '#6EAA75',
  stemBaseGreen: '#4A7C54',
  leafGreen: '#4F9869',
  leafHighlight: '#7EC48D',
  pistilGreenWhite: '#DFECDD',
  stigmaCream: '#F4F7E6',
} as const;

export const THREE_COLORS = {
  background: new THREE.Color(PALETTE.background),
  primaryPink: new THREE.Color(PALETTE.primaryPink),
  lightPink: new THREE.Color(PALETTE.lightPink),
  highlightWhite: new THREE.Color(PALETTE.highlightWhite),
  deepPink: new THREE.Color(PALETTE.deepPink),
  pollenGold: new THREE.Color(PALETTE.pollenGold),
  pollenAmber: new THREE.Color(PALETTE.pollenAmber),
  stemGreen: new THREE.Color(PALETTE.stemGreen),
  stemBaseGreen: new THREE.Color(PALETTE.stemBaseGreen),
  leafGreen: new THREE.Color(PALETTE.leafGreen),
  leafHighlight: new THREE.Color(PALETTE.leafHighlight),
  pistilGreenWhite: new THREE.Color(PALETTE.pistilGreenWhite),
  stigmaCream: new THREE.Color(PALETTE.stigmaCream),
};

export function lerpColor(
  out: THREE.Color,
  a: THREE.Color,
  b: THREE.Color,
  t: number,
): THREE.Color {
  return out.copy(a).lerp(b, Math.max(0, Math.min(1, t)));
}
