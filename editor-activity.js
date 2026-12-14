// Only pass explicit display values. Never persist request bodies or authentication secrets.
export async function logActivity(tx, actor, action, detail = "") {
  const time = Date.now();
  await tx.put("activity:" + time + "-" + crypto.randomUUID(), { time, actor, action, detail });
}

export function sectionsChanged(before, after) {
  return Object.keys(after).filter((key) => JSON.stringify(before?.[key]) !== JSON.stringify(after[key]));
}
