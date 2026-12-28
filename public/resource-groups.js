export const resourceGroups = {
  new: {
    title: ["New to UF", "初到佛大"],
    description: ["Get oriented, meet the student board, and find campus resources.", "了解校园生活、认识学生会理事，并查找校园资源。"],
    action: ["Explore student resources", "查看学生资源"],
    featured: "resources",
  },
  mentor: {
    title: ["Find a mentor", "寻找导师"],
    description: ["Connect with peers for advice on classes, campus life, and getting involved.", "认识学长学姐，交流选课、校园生活和参与活动的经验。"],
    action: ["See the mentoring program", "了解导师项目"],
    featured: "mentor-mentee",
  },
  career: {
    title: ["Career and internships", "职业与实习"],
    description: ["Explore internships, career support, and student-led projects.", "查找实习、职业支持和学生主导的项目。"],
    action: ["Explore internship opportunities", "查看实习机会"],
    featured: "interns",
  },
  activities: {
    title: ["Sports and activities", "体育与活动"],
    description: ["Find a team, join an activity, and see what UFCSA members have been up to.", "寻找运动队、参加校园活动，了解会员的近期动态。"],
    action: ["Explore UFCSA sports", "了解学生会体育活动"],
    featured: "sports",
  },
};

const legacyGroups = {
  "mentor-mentee": "mentor",
  conference: "career", "stem-connect": "career", interns: "career",
  "career-team": "career", "web-dev": "career", projects: "career",
  "culture-night": "activities", "gator-games": "activities", sports: "activities", gallery: "activities",
};

export function resourceGroup(id, entry) {
  return entry.group || (Object.hasOwn(legacyGroups, id) ? legacyGroups[id] : "new");
}

// `words` are the groups' texts, in the same order as resourceGroups.
export function groupedResources(directory, words = []) {
  const entries = Object.entries(directory);
  return Object.entries(resourceGroups).map(([id, group], index) => ({
    id, index, ...group, ...(words[index] && { title: words[index].title, description: words[index].body, action: words[index].action }), entries: entries.filter(([key, entry]) => resourceGroup(key, entry) === id),
  })).filter((group) => group.entries.length);
}
