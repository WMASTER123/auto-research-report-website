const mooncake = "https://www.usenix.org/system/files/fast25-qin.pdf#page=13";
const cacheCraft = "https://arxiv.org/pdf/2502.15734v1#page=11";

function NetworkEvidence() {
  return <figure className="kv-figure kv-evidence">
    <figcaption>同一合成负载下，跨节点传输需要多久？</figcaption>
    <p>Mooncake 图 13 在合成负载下模拟 24–400 Gbps 的总通信带宽，分别计量跨节点 KV 传输和平均首 token 延迟。以下端点按原图读数取近似值。</p>
    <table><caption>耗时，单位为秒；条长共用 0–6 秒尺度</caption>
      <thead><tr><th scope="col">带宽</th><th scope="col">实际传输</th><th scope="col">请求 TTFT</th></tr></thead>
      <tbody>{[{ bw: 24, transfer: 3.7, ttft: 5.1 }, { bw: 400, transfer: 0.1, ttft: 1.3 }].map(row =>
        <tr key={row.bw}><th scope="row">{row.bw} Gbps</th>{[row.transfer, row.ttft].map((time, i) =>
          <td key={i}><strong>≈ {time.toFixed(1)} s</strong><span className={"kv-time-track kv-series-" + i} aria-hidden="true"><i style={{ width: (time / 6 * 100) + "%" }} /></span></td>)}</tr>)}</tbody>
    </table>
    <p>纯重算的平均 TTFT 约为 2.6 秒。低带宽端出现拥塞，回载比重算慢；带宽超过 100 Gbps 时，这组实验的平均 TTFT 低于 2 秒。传输能与 prefill 部分重叠，图中两列不可相加，也不能相除后当作首 token 的网络等待占比。</p>
    <small>另一个独立实验传输 40 GB 数据，传输并发 64。在 4×200 和 8×400 Gbps 网卡上分别达到 87 和 190 GB/s。该微基准描述引擎带宽。<a href={mooncake}>核对 Mooncake 图 12–14</a></small>
  </figure>;
}

function FragmentEvidence() {
  return <figure className="kv-figure kv-evidence">
    <figcaption>同一模型、同一问答任务：少算了多少，又保留了多少质量？</figcaption>
    <p>Cache-Craft 在生产手册问答 Sys-X 上使用 LLaMA-3-8B、单张 A100 80 GB，每次检索五段。作者在 §5.4.1 同时报告以下三项汇总结果。</p>
    <div className="kv-metrics">
      <div><span>平均重算比例</span><strong>39%</strong><small>作者报告的 token 比例</small></div>
      <div><span>答案质量</span><strong>90%</strong><small>相对原始生成质量，以完整重算回答为参照的 ROUGE-L F1</small></div>
      <div><span>首 token 加速</span><strong>约 2.5×</strong><small>相对精确前缀缓存</small></div>
    </div>
    <p>三个数来自同一模型与负载，分母不同。90% 表示相对质量，不能解读为答对 90% 的问题。图 23a 按输入长度画出不同质量档的 TTFT；图 24 在另一条轨迹上另报 p99。<a href={cacheCraft}>核对 §5.4.1 与图 23–24</a></p>
    <table><caption>CacheBlend 图 12 · 固定 Yi-34B 和 2WikiMQA，按图估读均值</caption>
      <thead><tr><th scope="col">处理方式</th><th scope="col">答案 F1</th><th scope="col">TTFT</th></tr></thead>
      <tbody>{[
        ["完整重算", "0.33", "2.2 s"], ["精确前缀", "0.33", "1.9 s"],
        ["直接复用片段", "0.15", "0.2 s"], ["选择性修复", "0.32", "0.6 s"],
      ].map(([method, score, time]) => <tr key={method}><th scope="row">{method}</th><td>≈ {score}</td><td>≈ {time}</td></tr>)}</tbody>
    </table>
    <p>在这个子图中，直接复用最快，也损失了最多答案质量。选择性修复用额外计算换回了大部分 F1。图 16 另行扫描重算比例，两个图没有给出逐点对应的三项原始记录。实验使用自然检索结果；固定 A、C 并只做等长 B→D 替换是更窄的条件。<a href="https://www.microsoft.com/en-us/research/wp-content/uploads/2024/09/eurosys25-final999.pdf#page=10">核对 CacheBlend 图 12、16</a></p>
  </figure>;
}

export function KvQuestionEvidence({ problemId }: { problemId: string }) {
  if (problemId === "q5") return <NetworkEvidence />;
  if (problemId === "q6") return <FragmentEvidence />;
  return null;
}
