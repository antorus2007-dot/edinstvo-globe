import { Vector2 } from 'three'
import { CAM } from './config.js'

export const motion = {
  reveal: 0,
  settle: 0,
  reduced: false,
  assets: 0,
  spin: 0.42,
  tilt: 0.2,
  scrollTurn: 0,
  hover: null,
  pinned: null,
  pointerOn: false,
  pointer: new Vector2(),
  cam: { ...CAM.hero },
  rig: null,
  assembly: null,
  flagMeshes: new Map(),
  anchors: new Map(),
}
