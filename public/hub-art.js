// The Student Hub's pictures: a UF landmark for each feature, drawn by tools/hub-art.py for day and for night, and the icons on the buttons.
const sizes = { news: [150, 300], games: [260, 224], buddy: [210, 132], eats: [226, 246], carpool: [206, 112], vote: [310, 206], raffle: [180, 214], forum: [214, 204], market: [230, 158], survey: [236, 200] };
export const landmarkSize = (key) => sizes[key];
// Only the picture for the current light is downloaded (see .hub-painting in hub.css).
export const painting = (name, more = "", style = "") => `<div class="hub-painting ${more}" style="--by-day:url(/art/hub-${name}-day.webp);--by-night:url(/art/hub-${name}-night.webp);${style}"></div>`;
export const art = (key) => painting(key, "hub-art", `aspect-ratio:${sizes[key].join("/")}`);

const icons = {
  hanger: "M12 8.5V7.6a2.6 2.6 0 1 0-2.6-2.6M12 8.5 2.8 15.4A1.4 1.4 0 0 0 3.6 18h16.8a1.4 1.4 0 0 0 .8-2.6L12 8.5Z",
  dance: "M9 18V5l11-2v13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm11-2a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z",
  camera: "M4 7h3.5L9 4.5h6L16.5 7H20a1.5 1.5 0 0 1 1.5 1.5v9A1.5 1.5 0 0 1 20 19H4a1.5 1.5 0 0 1-1.5-1.5v-9A1.5 1.5 0 0 1 4 7Zm8 9.5a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z",
  share: "M12 15V3.5m0 0L7.5 8M12 3.5 16.5 8M5 12v7a1.5 1.5 0 0 0 1.5 1.5h11A1.5 1.5 0 0 0 19 19v-7",
  random: "M3 7h3.5c5 0 6 10 11 10H21m0 0-3-3m3 3-3 3M3 17h3.5c1.8 0 3-1.3 4-3M21 7h-3.5c-1.8 0-3 1.3-4 3M21 7l-3-3m3 3-3 3",
  reset: "M4 5v5h5M4.6 10A8 8 0 1 1 4 13.5",
  night: "M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5Z",
  day: "M12 16.5a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9ZM12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.4 1.4M17.6 17.6 19 19M19 5l-1.4 1.4M6.4 17.6 5 19",
  close: "M6 6l12 12M18 6 6 18",
  back: "M14.5 5 7.5 12l7 7",
};
export const icon = (name) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${icons[name]}"/></svg>`;
