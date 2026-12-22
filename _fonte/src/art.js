// Small illustrations in the navigation and training panels.
const art = {
  account:
    '<path fill="#187caa" d="M7 27a7 7 0 0 1-2-14 10 10 0 0 1 19-1 8 8 0 0 1 1 15Z"/><path fill="#61c7e8" d="M7 24a7 7 0 0 1-2-13 10 10 0 0 1 19-1 7 7 0 0 1 1 14Z"/><circle fill="#ebfbff" cx="15" cy="11" r="4"/><path fill="#ebfbff" d="M8 22a7 7 0 0 1 14 0Z"/><circle fill="#80b744" cx="25" cy="23" r="7"/><path d="M22 23l2 2 4-5" stroke="#fff" stroke-width="2" fill="none"/>',
  pawn: '<path fill="#639d42" d="M8 30C3 30 4 26 9 22L13 17L9 15L10 12L14 11A6 6 0 1 1 21 10L24 14L20 17Q20 22 26 26Q29 31 8 30Z"/><path fill="#96c94e" d="M5 28L8 24Q14 20 13 16L9 15V12L14 11A6.2 6.2 0 1 1 20 10L22 14L18 16Q19 24 13 29Z"/><ellipse fill="#cae67a" cx="16" cy="5" rx="2.8" ry="1.5" transform="rotate(-28 16 5)"/>',
  study:
    '<path fill="#1263a1" d="M6 12L26 12V23Q17 31 6 23Z"/><path fill="#259ed6" d="M6 13L16 18V27Q10 26 6 23Z"/><path fill="#71e1ff" d="M1 12V15L16 22L31 15V12Z"/><path fill="#34b8ef" d="M.5 12L16 4.5L31.5 12L16 19.5Z"/><path fill="#238dcb" d="M16 19.5L31.5 12V14.5L16 22Z"/><path stroke="#ffcf52" stroke-width="1.7" d="M29 15V24"/><path fill="#ffc32f" d="M27.5 27L28.7 21H29.5L31 27Z"/>',
  exercise:
    '<path fill="#c8471c" d="M1 15L14 4L30 15V20L16 31L1 20Z"/><path fill="#ff8934" d="M1 15L7 10Q12 16 14 11Q15 9 10 8L16 3L21 7C24 -2 33 7 25 10L31 15L25 20C20 14 15 20 21 22L16 26Z"/><path fill="#fa6321" d="M16 26V31L31 19V15L25 20Q20 14 18 19L21 22Z"/><path fill="#ffc373" d="M2 15L7 10L8 11L3 16ZM11 8L16 3L17 4L13 8Z"/>',
  progress:
    '<path d="M7 5H2Q2 17 12 17M25 5H30Q30 17 20 17" stroke="#eda02d" stroke-width="3" fill="none"/><path fill="#ffc334" d="M6 2H26Q26 16 18 20V25L23 27H9L14 25V20Q6 16 6 2Z"/><path fill="#ffde55" d="M6 2H18L15 19Q6 16 6 2Z"/><path fill="#f49f23" d="M16 5L18 9L22 9L19 12L20 16L16 14L12 16L13 12L10 9L14 9Z"/><path fill="#855435" d="M8 26H24V31H8Z"/><path fill="#fbc050" d="M12 27H20V30H12Z"/>',
  browse:
    '<rect x="2" y="4" width="8" height="24" rx="1.5" fill="#5a9d49"/><rect x="10" y="2" width="8" height="26" rx="1.5" fill="#d95a42"/><path fill="#6ab9e9" d="M18 6L25 4L31 26L24 28Z"/><path d="M3 8H9M11 6H17M20 10L26 8M3 24H9M11 24H17M24 24L29 22" stroke="#ffe6ba" stroke-width="2"/>',
  import:
    '<path fill="#3da7d7" d="M2 16H30V28H2Z"/><path fill="#85dcff" d="M2 16L6 12H26L30 16L26 23H6Z"/><path fill="#144f70" d="M4 17H28L25 21H7Z"/><path fill="#79bb51" d="M8 9L16 1L24 9H20V19H12V9Z"/><path fill="#a3dc66" d="M8 9L16 1V19H12V9Z"/>',
  editor:
    '<rect x="2" y="3" width="25" height="25" rx="3" fill="#f4dcb3"/><path fill="#aa5746" d="M3 4h8v8H3zM19 4h7v8h-7zM11 12h8v8h-8zM3 20h8v7H3zM19 20h8v7h-8z"/><path d="M10 30l3-8L27 8l5 5-14 14Z" fill="#f8be38"/><path d="M10 30l3-8 5 5z" fill="#fff1ce"/><path d="M24 11l3-3 5 5-3 3z" fill="#f47757"/>',
  settings:
    '<ellipse fill="#d8e0ea" cx="16" cy="6" rx="12" ry="4.8"/><path fill="#8c9baa" d="M4 6C4 12 28 12 28 6V25C28 31 4 31 4 25Z"/><path d="M4 12C4 18 28 18 28 12M4 19C4 25 28 25 28 19" stroke="#617183" stroke-width="2" fill="none"/><path fill="#a5b3bd" d="M8 10L13 11V28L8 27Z"/><circle cx="24" cy="23" r="8" fill="#80b744"/><path d="M20 23L23 26L28 20" stroke="#fff" stroke-width="2.3" fill="none"/>',
  flame:
    '<path fill="#ff842c" d="M15 1C19 12 7 11 8 19Q4 17 5 12C-6 35 32 37 28 17L25 10Q25 15 22 16Q25 7 15 1Z"/><path fill="#ffda4b" d="M16 14Q17 18 12 21C5 32 27 33 21 22Z"/>',
  coach:
    '<path fill="#446173" d="M1 32Q1 24 11 23H21Q31 24 31 32Z"/><path fill="#eee" d="M8 23L12 21H20L24 23L21 29L16 26L11 29Z"/><path fill="#bf8459" d="M12 20H20V26H12Z"/><path fill="#eab285" d="M6 8H26L24 21L20 24H12L8 21Z"/><path fill="#553827" d="M7 14L4 5L7 6Q9 -1 20 2Q30 4 25 15L22 7Q15 10 8 8ZM7 15L10 18Q16 14 22 18L25 15Q25 26 16 26Q7 26 7 15Z"/><path fill="#fff" d="M12 19H20Q16 24 12 19Z"/><g fill="#fff8" stroke="#483a33" stroke-width="1.1"><rect x="8.5" y="11" width="6.6" height="4.5" rx="1"/><rect x="17" y="11" width="6.6" height="4.5" rx="1"/><path d="M15 12H17"/></g><circle fill="#261b15" cx="12" cy="13" r="1"/><circle fill="#261b15" cx="20" cy="13" r="1"/>',
}
export const illustration = (key, css = '') =>
  '<svg class="art ' + css + '" aria-hidden="true" viewBox="0 0 32 32">' + art[key] + '</svg>'
