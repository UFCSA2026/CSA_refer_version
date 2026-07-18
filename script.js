const photos = {
  hero: "url('https://images.unsplash.com/photo-1523580494863-6f3031224c94?auto=format&fit=crop&w=1800&q=80')",
  meeting: "url('https://images.unsplash.com/photo-1517486808906-6ca8b3f04846?auto=format&fit=crop&w=1000&q=80')",
  career: "url('https://images.unsplash.com/photo-1551836022-d5d88e9218df?auto=format&fit=crop&w=1000&q=80')",
  culture: "url('https://images.unsplash.com/photo-1529156069898-49953e39b3ac?auto=format&fit=crop&w=1000&q=80')",
  campus: "url('https://images.unsplash.com/photo-1541339907198-e08756dedf3f?auto=format&fit=crop&w=1000&q=80')",
  sport: "url('https://images.unsplash.com/photo-1517649763962-0c623066013b?auto=format&fit=crop&w=1000&q=80')",
  code: "url('https://images.unsplash.com/photo-1531482615713-2afd69097998?auto=format&fit=crop&w=1000&q=80')",
  service: "url('https://images.unsplash.com/photo-1559027615-cd4628902d4a?auto=format&fit=crop&w=1000&q=80')"
};

const board = [
  ["Maya Chen", "President", "Building a home for every Gator who wants culture, community, and growth.", photos.culture],
  ["Alex Lin", "Internal Vice President", "UFCSA is where campus starts to feel smaller and friendlier.", photos.meeting],
  ["Sophia Wu", "External Vice President", "Partnerships make our members' ambitions feel reachable.", photos.career],
  ["Ryan Zhang", "Treasurer", "Good events need good planning, and a spreadsheet with personality.", photos.campus],
  ["Emily Huang", "Secretary", "I love keeping our members connected before, during, and after events.", photos.service],
  ["Kevin Li", "Public Relations", "Every poster, post, and photo should feel like UFCSA.", photos.code]
];

const routes = {
  home: homePage,
  about: aboutPage,
  board: () => boardPage("Meet Our Board", board),
  "past-board": pastBoardPage,
  sponsors: sponsorsPage,
  events: eventsPage,
  "culture-night": () => eventFeaturePage("Culture Night", "A spring showcase of performances, food, storytelling, and community traditions."),
  conference: () => eventFeaturePage("Conference", "A professional and cultural summit connecting students with alumni, recruiters, and campus leaders."),
  "gator-games": () => eventFeaturePage("Gator Games", "Friendly competitions, team challenges, and high-energy socials across campus."),
  "stem-connect": () => eventFeaturePage("STEM Connect", "Career panels, resume reviews, and technical workshops for students exploring science and engineering."),
  gallery: galleryPage,
  blogs: blogsPage,
  programs: programsPage,
  interns: () => programDetail("Interns", "A leadership development program for first-year and new members ready to learn how UFCSA runs."),
  "career-team": () => programDetail("Career Team", "A professional track for workshops, company nights, resume prep, and alumni connections."),
  "web-dev": () => programDetail("Web Dev", "A collaborative group building useful digital tools, event pages, and design systems for UFCSA."),
  sports: sportsPage,
  "mentor-mentee": () => programDetail("Mentor Mentee", "A semester-long matching program for academic guidance, friendship, and campus advice."),
  projects: () => programDetail("Projects", "Member-led initiatives spanning culture, design, service, tech, and storytelling."),
  resources: resourcesPage,
  contact: contactPage
};

const searchItems = Object.keys(routes).map((key) => ({
  key,
  label: key.split("-").map((word) => word[0].toUpperCase() + word.slice(1)).join(" ")
}));

function shell(title, subtitle, content, tone = "light-band") {
  return `
    <section class="page-hero">
      <p class="eyebrow">UF Chinese Student Association</p>
      <h1 class="page-title">${title}</h1>
      <p>${subtitle}</p>
    </section>
    <section class="${tone}">${content}</section>
  `;
}

function homePage() {
  return `
    <section class="hero" style="--hero:${photos.hero}">
      <div class="hero-content">
        <p class="eyebrow">University of Florida</p>
        <h1><span>UF</span> Chinese Student Association</h1>
        <p class="hero-subtitle">Culture, community, leadership, and lifelong Gator friendships.</p>
        <div class="action-row">
          <a class="primary-action" href="#about">Read More</a>
          <a class="outline-action" href="#events">See Events</a>
        </div>
      </div>
    </section>

    <section class="dark-band">
      <div class="intro-panel">
        <div>
          <h2>University of Florida Chapter</h2>
          <p>The <strong>UF Chinese Student Association</strong> is a vibrant student organization centered on cultural celebration, social connection, professional growth, and service.</p>
          <p>Through <strong>events, workshops, mentorship, athletics, and creative projects</strong>, UFCSA creates an inclusive space where students can find friends, grow as leaders, and share Chinese culture with the wider Gator community.</p>
        </div>
        <div class="video-tile" style="--tile:${photos.meeting}">
          <span class="play">▶</span>
        </div>
      </div>
    </section>

    <section class="light-band">
      <h2 class="section-title">Our Mission</h2>
      <div class="mission-grid">
        ${missionCard("Professional Development", "▣", "Prepare members for campus leadership, internships, graduate school, and career opportunities.")}
        ${missionCard("Culture", "●", "Celebrate Chinese heritage through performances, food, discussion, language, and shared traditions.")}
        ${missionCard("Community", "✦", "Create a welcoming home where students can build friendships and contribute to Gainesville.")}
      </div>
    </section>

    <section class="white-band">
      <div class="people-grid">
        ${board.slice(0, 3).map(personCard).join("")}
      </div>
    </section>

    <section class="dark-band">
      <h2 class="section-title">Our Values</h2>
      <div class="values-wrap">
        ${featureCard("Leadership", photos.career, "Members practice planning, public speaking, teamwork, and decision-making.")}
        ${featureCard("Mentorship", photos.meeting, "Older members help newer students navigate classes, clubs, and campus life.")}
        ${featureCard("Service", photos.service, "We partner with campus and community groups to give back with care.")}
        ${featureCard("Socials", photos.culture, "Big and small gatherings help members form real friendships.")}
        ${featureCard("Wellness", photos.sport, "Sports and low-pressure activities keep the community active and joyful.")}
      </div>
    </section>

    <section class="light-band">
      <h2 class="section-title">Sponsors</h2>
      <p style="max-width:760px;margin:0 auto 28px;text-align:center;">Interested in partnering with UFCSA? We welcome companies, alumni, and campus offices who want to support student culture and career growth.</p>
      <div class="sponsor-grid">
        ${sponsorCard("Diamond", "Gator Career Partners", "Current Featured Sponsor")}
        ${sponsorCard("Gold", "Asian Pacific Islander Affairs", "Campus Community Partner")}
        ${sponsorCard("Silver", "UF Alumni Network", "Mentorship Partner")}
      </div>
    </section>
  `;
}

function missionCard(title, icon, text) {
  return `<article class="mission-card"><h3>${title}</h3><span class="icon">${icon}</span><p>${text}</p></article>`;
}

function personCard(person) {
  return `<article class="person-card" style="--portrait:${person[3]}"><h3>${person[0]}</h3><span class="role">${person[1]}</span><p>"${person[2]}"</p></article>`;
}

function featureCard(title, image, text) {
  return `<article class="feature-card"><div class="image-tile" style="--tile:${image}"></div><div><h3>${title}</h3><p>${text}</p></div></article>`;
}

function sponsorCard(tier, name, note) {
  return `<article class="sponsor-card"><p class="sponsor-tier">${tier}</p><h3>${name}</h3><p>${note}</p><a class="primary-action" href="#sponsors">Learn More</a></article>`;
}

function aboutPage() {
  return shell("About", "UFCSA brings together students interested in Chinese culture, friendship, professional development, and service.", `
    <div class="split">
      <div>
        <h2>Mission Statement</h2>
        <p>To create a welcoming community where members can grow professionally, understand and share culture, and actively contribute to the local community.</p>
        <div class="button-pair">
          <a href="#board">Meet Our Board!</a>
          <a href="#sponsors">View Our Sponsors</a>
        </div>
      </div>
      <div class="image-tile" style="--tile:${photos.campus}"></div>
    </div>
  `) + timelineSection() + contactPage(false);
}

function timelineSection() {
  const items = [
    ["2010", "UFCSA expands its cultural programming and welcomes a new wave of campus leaders."],
    ["2016", "Student committees begin hosting larger collaborative events with partner organizations."],
    ["2021", "Mentorship and digital community programs grow to support students across campus."],
    ["2024", "UFCSA launches new project, career, and wellness tracks for members."],
    ["2026", "The chapter continues building culture-forward programming for every Gator."]
  ];
  return `<section class="white-band"><h2 class="section-title">Timeline of Achievements</h2><div class="timeline">${items.map(([year, text]) => `<article class="timeline-item"><strong>${year}</strong><h3>${text.split(" ").slice(0, 4).join(" ")}</h3><p>${text}</p></article>`).join("")}</div></section>`;
}

function boardPage(title, people) {
  return shell(title, "The officers and chairs planning UFCSA events, programs, partnerships, and community spaces.", `<div class="people-grid">${people.map(personCard).join("")}</div>`, "white-band");
}

function pastBoardPage() {
  const years = ["2025-2026", "2024-2025", "2023-2024", "2022-2023", "2021-2022", "2020-2021"];
  return shell("Past Board", "A record of UFCSA leaders who helped shape the organization.", `<div class="program-grid">${years.map((year) => `<article class="program-card"><h3>${year}</h3><p>Executive and chair board archive.</p><a class="primary-action" href="#board">View Board</a></article>`).join("")}</div>`);
}

function sponsorsPage() {
  return shell("Sponsors", "Partner with UFCSA to support student leadership, cultural programming, and career access.", `<div class="sponsor-grid">${[
    ["Diamond", "Gator Career Partners", "Featured sponsor for professional programming."],
    ["Platinum", "UF Campus Partners", "Supporting cultural and community events."],
    ["Gold", "Local Gainesville Businesses", "Food, venue, and event support."],
    ["Silver", "Alumni Friends of UFCSA", "Mentorship and scholarship support."],
    ["Bronze", "Student Organization Allies", "Collaborative campus programming."],
    ["Community", "Family Supporters", "Helping every member feel welcome."]
  ].map((s) => sponsorCard(...s)).join("")}</div>`);
}

function eventsPage() {
  return shell("Events & Slides", "Find upcoming programs, workshop decks, and event recordings.", `
    <h2>Upcoming This Week</h2>
    <div class="event-list">
      ${eventRow("JUL 12", "Summer Welcome Social", "Food, games, and low-pressure introductions.")}
      ${eventRow("JUL 16", "Resume & Coffee Chat", "Peer review and recruiter-ready resume tips.")}
      ${eventRow("JUL 19", "Casual Sports Night", "Open play. No experience required.")}
    </div>
    <h2 class="section-title" style="margin-top:54px;">Slides</h2>
    <div class="tabs">
      <button class="tab-button active" data-tab="gbm">GBM</button>
      <button class="tab-button" data-tab="workshop">Workshop</button>
      <button class="tab-button" data-tab="professional">Professional</button>
      <button class="tab-button" data-tab="service">Service</button>
    </div>
    <div class="event-list tab-output"><article class="sponsor-card"><h3>Loading presentation slides...</h3><p>Select a category to preview UFCSA materials.</p></article></div>
  `);
}

function eventRow(date, title, text) {
  return `<article class="event-row"><div class="date-box">${date}</div><div><h3>${title}</h3><p>${text}</p></div><a class="primary-action" href="#contact">RSVP</a></article>`;
}

function eventFeaturePage(title, text) {
  return shell(title, text, `<div class="split"><div><h2>${title}</h2><p>${text}</p><p>Use this page for schedules, registration, committee information, photo recaps, and sponsor acknowledgements.</p><div class="button-pair"><a href="#events">Events & Slides</a><a href="#contact">Contact Committee</a></div></div><div class="image-tile" style="--tile:${photos.culture}"></div></div>`);
}

function programsPage() {
  const programs = [
    ["Interns", "Leadership training for new members.", "#interns"],
    ["Career Team", "Professional development and alumni events.", "#career-team"],
    ["Web Dev", "Design and build UFCSA digital tools.", "#web-dev"],
    ["Sports", "Intramurals, casual play, and wellness.", "#sports"],
    ["Mentor Mentee", "Guidance, friendship, and campus advice.", "#mentor-mentee"],
    ["Projects", "Member-led creative and service initiatives.", "#projects"]
  ];
  return shell("Programs", "Explore UFCSA's member teams, leadership tracks, and recurring programs.", `<div class="program-grid">${programs.map(([title, text, href]) => `<article class="program-card"><h3>${title}</h3><p>${text}</p><a class="primary-action" href="${href}">Open</a></article>`).join("")}</div>`);
}

function programDetail(title, text) {
  return shell(title, text, `<div class="split"><div><h2>${title}</h2><p>${text}</p><p>Members can expect team meetings, social check-ins, hands-on work, and opportunities to help shape UFCSA's year.</p><div class="button-pair"><a href="#programs">All Programs</a><a href="#contact">Join Interest List</a></div></div><div class="image-tile" style="--tile:${title === "Web Dev" ? photos.code : photos.meeting}"></div></div>`);
}

function sportsPage() {
  return shell("UFCSA Sports", "Intramurals, casual play, and friendly competition for every experience level.", `
    <div class="split">
      <div>
        <h2>Play With UFCSA</h2>
        <p>UFCSA Sports includes volleyball, soccer, basketball, tennis, pickleball, flag football, ultimate, and casual activity nights. The best part: no prior experience is required.</p>
      </div>
      <div class="image-tile" style="--tile:${photos.sport}"></div>
    </div>
    <h2 class="section-title" style="margin-top:54px;">Testimonials</h2>
    <div class="people-grid">
      ${["Ashley Burke", "Cameron McMullen", "Bryan Park"].map((name) => `<article class="testimonial-card" style="--portrait:${photos.sport}"><h3>${name}</h3><span class="role">UFCSA Sports Member</span><p>"Sports helped me meet people, stay active, and feel at home on campus."</p></article>`).join("")}
    </div>
    <h2 class="section-title" style="margin-top:54px;">FAQs</h2>
    ${faq()}
  `, "white-band");
}

function faq() {
  const items = [
    ["How do I sign up?", "Watch UFCSA announcements and join the interest form linked from the contact page."],
    ["What if I am not experienced?", "That is completely fine. Casual sports are built for fun, learning, and meeting people."],
    ["What does the time commitment look like?", "Most teams meet once a week, with optional casual practices or socials."],
    ["I have more questions!", "Contact the Sports Coordinators through UFCSA channels or the contact form."]
  ];
  return `<div class="accordion">${items.map(([q, a]) => `<article class="accordion-item"><button class="accordion-button" type="button"><span>${q}</span><strong>+</strong></button><div class="accordion-content"><p>${a}</p></div></article>`).join("")}</div>`;
}

function galleryPage() {
  const imgs = [photos.meeting, photos.culture, photos.sport, photos.service, photos.career, photos.campus, photos.code, photos.hero];
  return shell("Gallery", "Spring 2026 memories, drive links, and yearbook previews.", `
    <div class="split">
      <div class="vertical-season">SPRING 2026</div>
      <div class="gallery-grid">${imgs.map((img) => `<article class="photo-card" style="--photo:${img}"></article>`).join("")}</div>
    </div>
    <h2 class="section-title" style="margin-top:54px;">Google Drive Links</h2>
    <div class="button-pair">
      ${["Spring 2026", "Fall 2025", "Spring 2025", "Fall 2024", "Spring 2024", "Fall 2023"].map((item) => `<a href="#gallery">${item}</a>`).join("")}
    </div>
  `, "white-band");
}

function blogsPage() {
  const posts = [
    ["How to Find Community During Your First Semester", "Tips from UFCSA mentors."],
    ["What Culture Night Means to Us", "Behind the scenes with performers and planners."],
    ["Career Prep Without the Stress Spiral", "Simple ways to start early."]
  ];
  return shell("Blogs", "Stories, recaps, and member guides from UFCSA.", `<div class="blog-grid">${posts.map(([title, text]) => `<article class="blog-card"><p class="sponsor-tier">Member Blog</p><h3>${title}</h3><p>${text}</p><a class="primary-action" href="#blogs">Read</a></article>`).join("")}</div>`);
}

function resourcesPage() {
  const resources = ["Member Handbook", "Event Calendar", "Discord Guide", "Sponsor Packet", "Campus Partners", "Room Booking"];
  return shell("Resources", "Quick links for members, partners, and future UFCSA leaders.", `<div class="program-grid">${resources.map((name) => `<article class="resource-card"><h3>${name}</h3><p>Placeholder link for ${name.toLowerCase()}.</p><a class="primary-action" href="#contact">Request Access</a></article>`).join("")}</div>`);
}

function contactPage(wrap = true) {
  const form = `
    <h2 class="section-title">Contact Us</h2>
    <form class="contact-form">
      <select aria-label="Who would you like to contact?">
        <option>Select Contact</option>
        <option>President</option>
        <option>External Vice President</option>
        <option>Internal Vice President</option>
        <option>Sports Coordinator</option>
        <option>Webmaster</option>
      </select>
      <input type="text" placeholder="Name *" />
      <input type="email" placeholder="Email *" />
      <textarea rows="5" placeholder="Comment or Message"></textarea>
      <button class="primary-action" type="submit">Submit</button>
    </form>
  `;
  return wrap ? shell("Contact", "Have any questions or comments? Submit the form and UFCSA will get in contact with you shortly.", form, "white-band") : `<section class="light-band">${form}</section>`;
}

function render() {
  const key = location.hash.replace("#", "") || "home";
  const page = routes[key] || routes.home;
  document.querySelector("#app").innerHTML = page();
  document.querySelector(".main-nav").classList.remove("open");
  requestAnimationFrame(() => window.scrollTo({ top: 0, left: 0, behavior: "auto" }));
  bindDynamicControls();
}

function bindDynamicControls() {
  document.querySelectorAll(".accordion-button").forEach((button) => {
    button.addEventListener("click", () => button.closest(".accordion-item").classList.toggle("open"));
  });
  document.querySelectorAll(".tab-button").forEach((button) => {
    button.addEventListener("click", () => {
      document.querySelectorAll(".tab-button").forEach((item) => item.classList.remove("active"));
      button.classList.add("active");
      document.querySelector(".tab-output").innerHTML = `<article class="sponsor-card"><h3>${button.textContent} Slides</h3><p>UFCSA ${button.textContent.toLowerCase()} materials will appear here.</p></article>`;
    });
  });
  document.querySelectorAll("form").forEach((form) => {
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      alert("Thanks! This demo form is ready to connect to your UFCSA inbox.");
    });
  });
}

document.querySelector(".menu-toggle").addEventListener("click", () => {
  document.querySelector(".main-nav").classList.toggle("open");
});

const savedTheme = localStorage.getItem("theme");
if (savedTheme === "dark" || (!savedTheme && window.matchMedia("(prefers-color-scheme: dark)").matches)) {
  document.documentElement.classList.add("dark");
}

document.querySelector(".theme-button").addEventListener("click", () => {
  const isDark = document.documentElement.classList.toggle("dark");
  localStorage.setItem("theme", isDark ? "dark" : "light");
});

document.querySelector(".search-button").addEventListener("click", () => {
  document.querySelector(".search-panel").classList.add("open");
  document.querySelector("#site-search").focus();
});

document.querySelector(".close-search").addEventListener("click", () => {
  document.querySelector(".search-panel").classList.remove("open");
});

document.querySelector("#site-search").addEventListener("input", (event) => {
  const query = event.target.value.toLowerCase();
  const matches = searchItems.filter((item) => item.label.toLowerCase().includes(query)).slice(0, 6);
  document.querySelector(".search-results").innerHTML = query
    ? matches.map((item) => `<p><a href="#${item.key}">${item.label}</a></p>`).join("") || "<p>No matching pages yet.</p>"
    : "<p>Start typing to search the site.</p>";
});

document.querySelector(".login-button").addEventListener("click", () => {
  document.querySelector(".modal").classList.add("open");
});

document.querySelector(".close-modal").addEventListener("click", () => {
  document.querySelector(".modal").classList.remove("open");
});

window.addEventListener("hashchange", render);
render();
