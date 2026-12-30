// Keep these destinations and labels identical on Resources and the checklist.
export const campusLinks = {
  map: ["Campus map", "校园地图", "https://campusmap.ufl.edu/", "Map", "地图"],
  bus: ["RTS buses", "RTS 公交", "https://taps.ufl.edu/alternative-transportation/rts/", "Bus", "公交"],
  shuttle: ["Campus Connector", "校园接驳车", "https://taps.ufl.edu/alternative-transportation/campus-connector/", "Shuttle", "接驳"],
  housing: ["UF Housing", "校内住宿", "https://housing.ufl.edu/", "Housing", "住宿"],
  dining: ["UF Dining", "餐厅与营业时间", "https://businessservices.ufl.edu/services/dining/", "Dining", "餐厅"],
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
  megaphone: '<path d="M3 9h4l13-6v18L7 15H3zM7 9v6l2 6h4l-2-4"/>',
  group: '<path d="M15 21v-2a6 6 0 0 0-12 0v2M13 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M17 4a4 4 0 0 1 0 7M17 14q5 1 5 7"/>',
  calendar: '<path d="M3 5h18v16H3zM7 3v4m10-4v4M3 10h18m-13 5 3 3 5-5"/>',
  briefcase: '<path d="M3 7h18v13H3zM8 7V4h8v3M3 12q9 5 18 0M12 13v3"/>',
  mail: '<path d="M3 5h18v14H3zm0 1 9 7 9-7"/>',
  phone: '<path d="M5 3h4l2 5-2.5 2q1.5 3.5 5.5 5.5L16 13l5 2v4q0 2-2 2Q4 20 3 5q0-2 2-2z"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c-6 6-6 12 0 18m0-18c6 6 6 12 0 18"/>',
  link: '<path d="m9.5 14.5 5-5M11 7l3-3a4.2 4.2 0 0 1 6 6l-3 3m-4 4-3 3a4.2 4.2 0 0 1-6-6l3-3"/>',
  heart: '<path d="M12 21C5 16 2.5 12.5 2.5 8.5a4.8 4.8 0 0 1 9.5-1.5 4.8 4.8 0 0 1 9.5 1.5C21.5 12.5 19 16 12 21z"/>',
  star: '<path d="m12 2.5 2.9 6.2 6.6.8-4.9 4.6 1.3 6.7L12 17.5l-5.9 3.3 1.3-6.7L2.5 9.5l6.6-.8z"/>',
  music: '<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',
  trophy: '<path d="M7 3h10v7a5 5 0 0 1-10 0zM7 5H3c0 4 1.5 6 4.5 6M17 5h4c0 4-1.5 6-4.5 6M12 15v4m-4 2h8"/>',
};

export const studentIcon = name => `<svg width="24" height="24" viewBox="0 0 24 24" fill="none"
  stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]}</svg>`;

// Used in the footer and in Join our community.
const socialIcons = {
  instagram: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
      <rect x="2" y="2" width="20" height="20" rx="6"/>
      <circle cx="12" cy="12" r="4.6"/>
      <circle cx="17.7" cy="6.3" r="1.25" fill="currentColor" stroke="none"/>
    </svg>`,
  wechat: `<svg width="23" height="23" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M9.3 16.3a10 10 0 0 1-3.8-.7l-3.3 1.7.9-3A6.5 6.5 0 0 1 .4 9.1c0-4 4-7.2 8.9-7.2 4.5 0 8.2 2.7 8.8 6.2-5.1-.7-9.6 2.8-8.8 8.2Z"/>
      <path d="M23.7 15c0-3.3-3.1-6-6.9-6s-6.8 2.7-6.8 6 3 5.9 6.8 5.9c1 0 2-.2 2.9-.5l2.7 1.6-.7-2.6a5.7 5.7 0 0 0 2-4.4Z"/>
      <g fill="var(--blue)"><circle cx="6" cy="7" r="1.1"/><circle cx="12" cy="7" r="1.1"/><circle cx="14.5" cy="13.5" r=".9"/><circle cx="19.3" cy="13.5" r=".9"/></g>
    </svg>`,
  official: `<svg width="23" height="23" viewBox="0 0 36 36" aria-hidden="true">
      <rect width="36" height="36" rx="5" fill="#3d83e7"/>
      <path fill="white" d="M9.4 11c0-.7.6-1 1.2-.7l3.6 1.8c2 1 3.2 3 3.2 5.3v6.9c0 .7-.6 1-1.2.8l-3.5-1.7c-2-1-3.3-3-3.3-5.3ZM26.8 11c0-.7-.6-1-1.2-.7L22 12.1c-2 1-3.2 3-3.2 5.3v6.9c0 .7.6 1 1.2.8l3.5-1.7c2-1 3.3-3 3.3-5.3Z"/>
    </svg>`,
  rednote: `<svg width="23" height="23" viewBox="0 0 36 36" aria-hidden="true">
      <rect width="36" height="36" rx="9" fill="#ff2442"/>
      <path fill="none" stroke="white" stroke-width="1.9" stroke-linejoin="round" d="M7 12v11H5M4 15l-1 6m7-6 1 6m5-9-3 5h3m1-2-4 6h4m-5 3 5-1m1-9h5m-2.5 0v9M17 23h7m0-9h6v4m-7 0h10v5h-3m-4-11v13m6-12v2"/>
    </svg>`,
  facebook: `<svg width="23" height="23" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M14 8h3V4h-3c-3 0-5 2-5 5v2H6v4h3v7h4v-7h3l1-4h-4V9q0-1 1-1z"/></svg>`,
  linkedin: `<svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="2" y="2" width="20" height="20" rx="4"/><path d="M7 10.5V17M7 7v.1M11 17v-6.5m0 3a2.8 2.8 0 0 1 5.6 0V17"/></svg>`,
  youtube: `<svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="5" width="20" height="14" rx="4"/><path fill="currentColor" d="m10 9 5 3-5 3z"/></svg>`,
};

// What the website editor offers. Names are [English, Chinese].
export const iconNames = {
  book: ["Book", "书本"], people: ["People", "人物"], checkin: ["Checklist", "清单"], forum: ["Message", "留言"], calendar: ["Calendar", "日历"],
  map: ["Map", "地图"], bus: ["Bus", "公交"], shuttle: ["Shuttle", "接驳车"], housing: ["House", "房屋"], dining: ["Dining", "餐饮"],
  megaphone: ["Megaphone", "喇叭"], group: ["Group", "群体"], mail: ["Mail", "邮件"], phone: ["Phone", "电话"], globe: ["Website", "网站"],
  link: ["Link", "链接"], heart: ["Heart", "爱心"], star: ["Star", "星星"], music: ["Music", "音乐"], trophy: ["Trophy", "奖杯"], briefcase: ["Briefcase", "公文包"],
};
export const socialIconNames = {
  instagram: ["Instagram", "Instagram"], wechat: ["WeChat", "微信"], official: ["WeChat Official Account", "微信公众号"], rednote: ["RedNote", "小红书"],
  facebook: ["Facebook", "Facebook"], linkedin: ["LinkedIn", "领英"], youtube: ["YouTube", "YouTube"],
  mail: iconNames.mail, phone: iconNames.phone, globe: iconNames.globe, link: iconNames.link,
};
export const cardIcon = (name) => socialIcons[name] || (icons[name] ? studentIcon(name) : "");

// Chinese characters stand in practice squares (田字格), as in a school exercise book.
export const squares = (html) => html.replace(/&[^;]+;|[\u4e00-\u9fff]/g, (letter) => letter.length > 1 ? letter : `<b>${letter}</b>`);
