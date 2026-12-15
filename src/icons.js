const paths = {
  hourglass: '<path d="M10 5h28M10 43h28M14 5v5c0 7 8 10 8 14s-8 7-8 14v5M34 5v5c0 7-8 10-8 14s8 7 8 14v5"/><path d="m20 14 4 4 4-4Zm-2 24 6-6 6 6Z" fill="currentColor" stroke="none"/>',
  map: '<path d="M4 11 17 6 31 11 44 6V36L31 42 17 37 4 42Z M17 6V37M31 11V42 M7 30L16 17 23 26 27 21 38 32"/><circle cx="36" cy="16" r="3"/>',
  settings: '<path d="m21 5 6 0 1 5 4 2 5-2 4 6-4 4 1 5 4 3-3 7-5-1-4 3-1 5H20l-1-5-4-3-5 1-3-7 4-3 0-5-4-4 4-6 5 2 4-2Z"/><circle cx="24.5" cy="23.5" r="7"/>',
  music: '<path fill="currentColor" stroke-width=".6" d="M20 12 39 7 39 30Q39 36 32 36C24 36 25 27 33 27L36 27V15L22 19V34C22 42 8 44 8 37Q8 31 19 31Z"/>',
  sfx: '<path d="M5 18H13L24 9V39L13 30H5ZM31 16Q39 24 31 32M37 10Q51 24 37 38"/>',
  shake: '<rect x="14" y="7" width="20" height="34" rx="3"/><path d="M8 13L4 19L9 25L5 32M40 13L44 19L39 25L43 32M22 35H26"/>',
  numbers: '<path d="M19 6L13 42M34 6L28 42M7 17H42M5 31H40"/>',
  mute: '<path d="M14 25V12l23-5v18m0 8q-1 3-6 3c-6 0-6-7-1-8M14 32v3c0 7-12 9-12 3 0-4 5-6 12-6ZM5 5 43 43"/>',
  scroll: '<g transform="rotate(31 24 24)"><path fill="currentColor" stroke="none" d="M9 7h30v4H9ZM7 8h35v2H7ZM9 37h30v4H9ZM7 38h35v2H7Z"/><path d="M12 11v26m4-26v26m19-26v26M30 15v8m0 3v2m-5-13v14m-4-12v6m0 3v6"/></g>',
  tower: '<path fill="currentColor" stroke="none" d="M24 1 26 9Q33 15 39 12L35 16H13L9 12Q17 15 22 9ZM16 17H32L33 21Q39 24 43 21L39 26H9L5 21Q9 24 15 21ZM14 27H34L35 31Q41 35 46 31L41 36H7L2 31Q8 35 13 31ZM11 37H37V41H41V44H7V41H11Z"/><path stroke="#fbefd3" stroke-width="2" d="M21 17V21M27 17V21M20 27V31M28 27V31M22 37V42M26 37V42"/>',
  book: '<path fill="currentColor" stroke="none" d="M4 12Q13 10 23 17V39Q13 33 4 35ZM44 12Q35 10 25 17V39Q35 33 44 35Z"/><path stroke="#fbefd3" stroke-width="1.4" d="M9 17 19 20M9 22 19 25M9 27 15 29M29 20 39 17M29 25 39 22M29 30 36 28"/><path d="M2 17V38Q13 37 22 41H26Q36 37 46 38V17"/>',
  kill: '<path d="M37 41 6 10V5H11L42 36M27 37 37 27M11 41 22 30M28 24 42 10V5H37L25 17M21 37 11 27" />',
  pause: '<path fill="currentColor" d="M14 12H19V36H14ZM29 12H34V36H29Z"/>',
  close: '<path d="M12 12 36 36M12 36 36 12"/>',
  retry: '<path d="M40 24a16 16 0 1 1-4-11l3 4M39 6v11H28"/>'
}
export function icon(name) {
  return `<svg viewBox="0 0 48 48" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="${['scroll','book'].includes(name)?2.2:3}" stroke-linecap="round" stroke-linejoin="round">${paths[name]}</svg>`
}

// A dry-brush edge made of individual tapered bristles, with a gold leaf border.
export function drawButton() {
  let seed = 41
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647
  let bristles = ''
  for (let i=0; i<150; i++) {
    const y = 8 + random()*104
    const x = random()*43 + 30*Math.pow(Math.abs(y-60)/54, 4)
    const end = 500 - random()*56 - 24*Math.pow(Math.abs(y-60)/54, 4)
    bristles += `<path d="M${x} ${y} Q260 ${y-2+random()*5} ${end} ${y-random()*5}L${end-47} ${y+random()*4}L${x+random()*60} ${y+random()*6}Z" opacity="${.35+random()*.65}"/>`
  }
  document.querySelector('.ink-btn').innerHTML = `
    <defs>
      <linearGradient id="jade" x2=".2" y2="1"><stop stop-color="#0f2928"/><stop offset=".5" stop-color="#164341"/><stop offset="1" stop-color="#0a282b"/></linearGradient>
      <linearGradient id="gold"><stop stop-color="#c19443"/><stop offset=".5" stop-color="#ffe2a4"/><stop offset="1" stop-color="#c19443"/></linearGradient>
    </defs>
    <g fill="#112f30">${bristles}</g>
    <path fill="url(#jade)" d="M42 17L452 12 471 66 444 105 37 108 29 53Z"/>
    <g stroke="url(#gold)" stroke-width="1.4" fill="none">
     <path d="M25 22H475M31 99H469 M50 18H450 M55 103H445"/>
     <path id="edge" d="M88 22H66L56 32H43V44L27 60L43 76V88H56L66 99H88 M42 24H50L29 45 M27 74L49 96H38 M49 43V36H57L42 51M49 77V84H57L42 69"/>
     <use href="#edge" transform="translate(500 0) scale(-1 1)"/>
    </g>`
  const knot = '<svg viewBox="0 0 80 30" fill="currentColor"><path d="M0 15 38 13 48 15 38 17ZM80 15Q66 16 58 27Q51 16 40 15Q51 14 58 3Q66 14 80 15ZM52 15 58 19 64 15 58 11Z" fill-rule="evenodd"/></svg>'
  document.querySelectorAll('.flourish').forEach(el => el.innerHTML=knot)
}
