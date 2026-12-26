export function localizedPost(post, lang) {
  if (lang !== "en") return post;
  const english = post.english || {};
  return {
    ...post,
    title: english.title || post.title,
    subtitle: english.subtitle ?? (english.title ? "" : post.subtitle),
    summary: english.summary || english.subtitle || english.title || post.summary,
    coverAlt: english.coverAlt || post.coverAlt,
  };
}
