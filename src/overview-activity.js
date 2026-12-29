/** Select one call direction, with compatibility for an older overview API. */
export function activityForDirection(analytics, direction) {
  const typed = analytics.recent_activity_by_type?.[direction];
  const rows = Array.isArray(typed)
    ? typed
    : (Array.isArray(analytics.recent_activity) ? analytics.recent_activity : []);
  return rows.filter((item) => item?.type === direction);
}
