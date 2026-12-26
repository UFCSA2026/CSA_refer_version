// Keep these destinations and labels identical on Resources and the checklist.
export const campusLinks = {
  map: ["Campus map", "校园地图", "https://campusmap.ufl.edu/"],
  bus: ["RTS buses", "RTS 公交", "https://taps.ufl.edu/alternative-transportation/rts/"],
  shuttle: ["Campus Connector", "校园接驳车", "https://taps.ufl.edu/alternative-transportation/campus-connector/"],
  housing: ["UF Housing", "校内住宿", "https://housing.ufl.edu/"],
  dining: ["UF Dining", "餐厅与营业时间", "https://businessservices.ufl.edu/services/dining/"],
};

const icons = {
  book: '<path d="M12 6c-3-2-6-2.5-10-1.5V19c4-1 7-.5 10 1.5C15 18.5 18 18 22 19V4.5C18 3.5 15 4 12 6v14.5"/><path fill="#ff7138" stroke="none" d="M15 3.8V13l2-1.6 2 1V3z"/>',
  map: '<path d="m2 5 7-3 6 3 7-3v17l-7 3-6-3-7 3zM9 2v17m6-14v17"/>',
  bus: '<rect x="4" y="2" width="16" height="18" rx="4"/><path d="M4 7h16M4 13h16M7 20v2m10-2v2M8 16.5h.1m7.9 0h.1"/>',
  shuttle: '<path d="M2 6h13v12H9m-5 0H2zM15 9h4l3 5v4h-2m-5-4h7M5 9h6"/><circle cx="6.5" cy="18" r="2.4"/><circle cx="17.5" cy="18" r="2.4"/>',
  housing: '<path d="m2 11 10-9 10 9m-17-2v12h14V9m-10 12v-8h6v8"/>',
  dining: '<path d="M4 2v6q0 4 3.5 4T11 8V2M7.5 2v20M20 2c-4 2-5 7-5 12h5m0-12v20"/>',
  checkin: '<path d="M4 3h16v18H4zM9 3v3h6V3M8 13l3 3 5-6"/>',
  forum: '<path d="M3 4h18v13H11l-5 4v-4H3zM8 9h8m-8 4h5"/>',
  people: '<circle cx="9" cy="8" r="4"/><path d="M2 21v-2c0-6 14-6 14 0v2m0-17a4 4 0 0 1 0 8m2 3c3 0 4 2 4 4v2"/>',
};

export const studentIcon = name => `<svg width="24" height="24" viewBox="0 0 24 24" fill="none"
  stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]}</svg>`;

export function campusShortcuts(zh) {
  const short = zh ? { map: "地图", bus: "公交", shuttle: "接驳", housing: "住宿", dining: "餐厅" }
    : { map: "Map", bus: "Bus", shuttle: "Shuttle", housing: "Housing", dining: "Dining" };
  return `<div class="campus-links">${Object.entries(campusLinks).map(([key, pair]) =>
    `<a href="${pair[2]}" target="_blank" rel="noopener noreferrer" aria-label="${!zh && key === "shuttle" ? "Campus Connector shuttle" : pair[+zh]}">
      ${studentIcon(key)}<span>${pair[+zh]}</span><span>${short[key]}</span></a>`
  ).join("")}</div>`;
}
