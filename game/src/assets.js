// Painted art for Lantern Tide: one whole-lake gouache background, a
// hand-painted angler and nine fish sprites, generated for this game and
// shipped as local files so play stays fully offline. The code-drawn scene
// remains only as a loading fallback and is never the cover.

const FISH_IDS = ['minnow', 'perch', 'carp', 'trout', 'koi', 'catfish', 'eel', 'pike', 'leviathan'];

function loadImage(src) {
  return new Promise((resolve) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    image.src = src;
  });
}

export const painted = {
  background: null,
  angler: null,
  fish: {},
  ready: false,
};

export const assetsReady = Promise.all([
  loadImage('assets/lake-dusk.jpg'),
  loadImage('assets/angler.webp'),
  ...FISH_IDS.map((id) => loadImage(`assets/fish-${id}.webp`)),
]).then(([background, angler, ...fishImages]) => {
  painted.background = background;
  painted.angler = angler;
  FISH_IDS.forEach((id, index) => { painted.fish[id] = fishImages[index]; });
  painted.ready = Boolean(background && angler && fishImages.every(Boolean));
  return painted.ready;
});
