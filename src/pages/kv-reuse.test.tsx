// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import index from "../../public/word-reports/topics.json";
import TopicPages, { type TopicIndex } from "./TopicPages";
import { KV_PROBLEMS } from "./kv-reuse";
import { computeCommandSearchResults } from "../shell/CommandSearchModal";

function open(path: string) {
  render(<MemoryRouter initialEntries={[path]}><Routes>
    <Route path="/topics/:topicId" element={<TopicPages index={index as unknown as TopicIndex} />} />
  </Routes></MemoryRouter>);
}

describe("published KV reuse topic", () => {
  beforeEach(() => {
    vi.spyOn(window, "scrollTo").mockImplementation(() => {});
    HTMLElement.prototype.scrollIntoView = vi.fn();
  });
  afterEach(() => { cleanup(); vi.restoreAllMocks(); });

  it("recomputes whole-block reuse and the uncached tail", () => {
    open("/topics/kv-reuse");
    expect(screen.getByText(/共有 10 个相同 token，实际复用 8 个，仍需计算 4 个/)).toBeTruthy();
    fireEvent.change(screen.getByRole("slider"), { target: { value: "7" } });
    expect(screen.getByText(/实际复用 4 个，仍需计算 8 个/)).toBeTruthy();
    fireEvent.click(screen.getByRole("checkbox"));
    expect(screen.getByText(/实际复用 0 个，仍需计算 12 个/)).toBeTruthy();
  });

  it("opens a shared card in its actual problem even with a conflicting problem parameter", () => {
    open("/topics/kv-reuse?view=analysis&problem=q1&card=pr-6521");
    expect(screen.getByRole("dialog").textContent).toContain("片段命中后跳过重复写回");
  });

  it("links a PR to the matching archived daily section and version", () => {
    open("/topics/kv-reuse?view=analysis&card=pr-66176");
    const row = index.topics.find(t => t.id === "kv-reuse")!.entries.find(e => e.workId.endsWith("#66176"))!;
    const link = screen.getByRole("link", { name: /站内日报/ });
    expect(link.getAttribute("href")).toBe("/reports/" + row.day + "?version=" + row.version + "&section=" + row.number);
  });

  it("agrees with the published index and finds each PR in its own problem", () => {
    const topic = index.topics.find(t => t.id === "kv-reuse")!;
    const cards = KV_PROBLEMS.flatMap(p => p.prs);
    expect(new Set(cards.map(c => c.prId)).size).toBe(topic.counts.total);
    expect(KV_PROBLEMS).toHaveLength(6);
    for (const p of KV_PROBLEMS) {
      expect(p.papers.length).toBeGreaterThan(0);
      expect(p.prs.length).toBeGreaterThan(0);
      for (const c of p.prs) {
        const hits = computeCommandSearchResults({ query: "#" + c.number, category: "topic", days: [],
          topics: [topic], deduplicatedPRs: [], mods: [], aclProblems: [] });
        expect(hits.map(h => h.to)).toEqual(["/topics/kv-reuse?view=analysis&problem=" + p.id]);
      }
    }
  });
});
