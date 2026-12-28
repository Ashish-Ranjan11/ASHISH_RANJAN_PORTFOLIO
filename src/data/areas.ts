/** Which shelves each project belongs on. One project can sit on more than one. */
export const AREAS: [name: string, ids: string[]][] = [
  ["AI & ML", ["forge", "netraai", "atlas", "pulse", "aneye", "wematch"]],
  ["Full stack", ["forge", "ashaconnect", "digidarshan", "hackpath", "wematch"]],
  ["Research", ["atlas", "flint", "pulse", "aneye"]],
  ["Healthcare", ["netraai", "aneye", "ashaconnect"]],
];
