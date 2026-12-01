import { useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import AclGraphAnalysis from "./AclGraphAnalysis";
import { resolveAclGraphSearch } from "./AclGraphTopic";
import { getAclGraphAnalysisStats } from "./aclgraph-analysis";
import TopicDetailLayout from "./TopicDetailLayout";
import TopicDirectoryCard from "./TopicDirectoryCard";
import type { Entry } from "./TopicPages";
import KvReuseGuide from "./KvReuseGuide";
import { KV_DESCRIPTION, KV_PATH, KV_PROBLEMS } from "./kv-reuse";

const sections = [{ id: "guide", label: "导引", search: "" }, { id: "analysis", label: "专题剖析", search: "view=analysis" }];
const stats = getAclGraphAnalysisStats(KV_PROBLEMS);
const repositories = new Map<string, number>();
for (const { prs } of KV_PROBLEMS) {
  for (const { repository } of prs) repositories.set(repository, (repositories.get(repository) ?? 0) + 1);
}
const repositorySummary = Array.from(repositories, ([repo, count]) => repo.split("/")[1] + " " + count).join(" · ");

export function KvReuseTopicCard() {
  return <TopicDirectoryCard title="KV 复用" description={KV_DESCRIPTION} path={KV_PATH} sections={sections}
    summary={stats.problems + " 个问题 · " + stats.papers + " 篇论文"}
    detail={stats.prs + " 条工程 PR · " + repositorySummary} />;
}

export default function KvReuseTopic({ entries }: { entries: readonly Entry[] }) {
  const [query, setQuery] = useSearchParams();
  const { normalizedParams, needsNormalize, section, problemId } = resolveAclGraphSearch(query, KV_PROBLEMS);
  const canonicalSearch = normalizedParams.toString();
  useEffect(() => {
    if (needsNormalize) setQuery(canonicalSearch, { replace: true });
  }, [canonicalSearch, needsNormalize, setQuery]);
  useEffect(() => {
    if (!problemId) window.scrollTo(0, 0);
  }, [section, problemId]);

  return <TopicDetailLayout title="KV 复用" subtitle="从跨请求精确前缀到文档片段复用"
    sections={sections.map(item => ({ label: item.label, to: { pathname: KV_PATH, search: item.search },
      current: item.id === section ? "page" : undefined }))}>
    {section === "guide" ? <KvReuseGuide /> : <AclGraphAnalysis problems={KV_PROBLEMS}
      dailyEntries={entries} heading="前缀何时可以复用，复用何时值得？" repositorySummary={repositorySummary} />}
  </TopicDetailLayout>;
}
