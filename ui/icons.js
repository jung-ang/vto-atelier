const paths = {
  cube: '<path d="m8 1 6 3.5v7L8 15l-6-3.5v-7L8 1Z"/><path d="m2 4.5 6 3.6 6-3.6M8 8v7"/>',
  person: '<circle cx="8" cy="3.5" r="2"/><path d="M4 15v-3l-1-5h10l-1 5v3M8 8v7"/>',
  shirt: '<path d="m5 2-4 3 2 4 2-1v6h6V8l2 1 2-4-4-3c-1 2-5 2-6 0Z"/>',
  layers: '<path d="m1 5 7-4 7 4-7 4-7-4Zm0 4 7 4 7-4M1 12l7 4 7-4"/>',
  sliders: '<path d="M2 4h12M2 12h12M5 2v4m6 4v4"/>',
  chart: '<path d="M2 2v12h12M4 10l3-4 3 3 4-6"/>',
  grid: '<rect x="2" y="2" width="12" height="12" rx="1"/><path d="M2 6h12M2 10h12M6 2v12M10 2v12"/>',
  wire: '<path d="m8 1 7 12H1L8 1Zm0 0v12M1 13l11-6M15 13 4 7"/>',
  seams: '<path d="m3 1 5 7-5 7M9 1l5 7-5 7M2 5h4m-1 6h4M9 5h4m-2 6h4"/>',
  chevron: '<path d="m6 4 4 4-4 4"/>',
  down: '<path d="m4 6 4 4 4-4"/>',
  close: '<path d="m4 4 8 8M12 4l-8 8"/>',
  expand: '<path d="M6 2H2v4m8-4h4v4M2 10v4h4m8-4v4h-4"/>',
  folder: '<path d="M1 4V2h5l2 2h7v10H1V4Z"/>',
  help: '<circle cx="8" cy="8" r="6"/><path d="M6 6a2 2 0 1 1 3 1.7C8 8.2 8 9 8 9m0 2v1"/>',
  upload: '<path d="M8 11V1M4 5l4-4 4 4M2 10v4h12v-4"/>',
  play: '<path d="m5 2 9 6-9 6V2Z"/>',
  pause: '<path d="M5 3v10M11 3v10"/>',
  gear: '<path d="m6 1-.5 2-2 .5L2 3l-1 2 1.5 1.5v3L1 11l1 2 1.5-.5 2 .5.5 2h4l.5-2 2-.5L14 13l1-2-1.5-1.5v-3L15 5l-1-2-1.5.5-2-.5-.5-2H6Z"/><circle cx="8" cy="8" r="2.5"/>',
  jacket: '<path d="m5 2-4 3 2 5 2-1v5h6V9l2 1 2-5-4-3-3 2-3-2ZM8 4v10M5 2l1 5 2-3 2 3 1-5"/>',
  pants: '<path d="M4 2h8l1 12H9L8 6 7 14H3L4 2Zm0 2h8M8 2v3"/>',
  reset: '<path d="M2 2v4h4M2 6a6 6 0 1 1 0 5"/>',
  step: '<path d="m2 3 8 5-8 5V3Zm11 0v10"/>',
  motion: '<circle cx="10" cy="2" r="1"/><path d="m3 8 4-3 4 2 3-1M7 5l1 5-4 5m4-5 4 4"/>',
};
export function icon(entryName) {
  return `<svg class="icon" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[entryName] || paths.cube}</svg>`;
}
