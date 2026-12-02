// Withdrawn topics retain their source material but have no public reading entry.
export function isWithdrawnTopic(topicId: string | undefined) {
  return topicId === "kv-cache";
}

// Keep the order of the published index, with the KV reuse contribution at the end.
export function publicTopicsInOrder<T extends { id: string }>(topics: readonly T[]): T[] {
  const visible = topics.filter(topic => !isWithdrawnTopic(topic.id));
  return [...visible.filter(topic => topic.id !== "kv-reuse"), ...visible.filter(topic => topic.id === "kv-reuse")];
}

export function isWithdrawnTopicLink(href: string) {
  return isWithdrawnTopic(href.match(/^\/topics\/([^/?#]+)/)?.[1]);
}
