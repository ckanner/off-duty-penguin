import { seriesSounds } from './series-sound.js'

// Source-space cuts stay independent of the export resolution.
export const sheets = {
  characters: [1254, 1254], props: [1254, 1254], ice: [1505, 1045],
  room: [941, 1672], words: [872, 2268]
}
export const cuts = {
  tired: ['characters', 73, 15, 502, 562], happy: ['characters', 642, 18, 576, 557],
  shock: ['characters', 53, 627, 543, 580], sleep: ['characters', 695, 641, 500, 577],
  sofa: ['props', 22, 164, 601, 370], bag: ['props', 720, 67, 437, 475],
  quilt: ['props', 4, 712, 615, 472], voice: ['props', 634, 770, 602, 351],
  ice: ['ice', 16, 54, 1478, 936],
  aside: ['words', 576, 1980, 296, 136]
}
export const replies = ['home', 'both', 'bag']
export const titles = ['first', 'home', 'both', 'bag', 'second', 'sleep', 'voice']
export const sounds = ['crack', 'swish', 'click', 'duvet', 'pop', 'bounce', 'thud', 'gasp', 'clasp', 'sigh', 'glide', ...seriesSounds]
export const audioAssets = [...sounds, 'clockwork']
export function asset(name) {
  const ext = audioAssets.includes(name) ? 'mp3' : name === 'room' ? 'jpg' : 'png'
  return './assets/' + name + '.' + ext
}
