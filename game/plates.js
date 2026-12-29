import { titlesheets } from './types.js'

// Source-space cuts. The new sheets are never in the ice-scene barrier.
export const seriesSheets={
  friday:[1254,1254],bai:[1254,1254],desk:[1254,1254],
  office:[941,1672],roof:[941,1672],...titlesheets
}

export const seriesCuts={
  cat:['friday',17,58,531,529], smug:['friday',635,76,535,535],
  jump:['friday',24,645,590,576], nap:['friday',660,754,542,426],
  boss:['bai',57,78,533,526], snore:['bai',673,80,534,530],
  gasp:['bai',62,670,535,535], wave:['bai',658,670,533,535],
  cup:['desk',112,10,438,603], file:['desk',655,106,550,485],
  clock:['desk',84,630,473,606], seal:['desk',667,633,529,597]
}
export function scenery(name) {
  return './assets/'+name+(name==='office'||name==='roof'?'.jpg':'.png')
}
