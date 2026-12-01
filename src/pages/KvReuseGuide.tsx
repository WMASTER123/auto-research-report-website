import { useState } from "react";
import { Link } from "react-router-dom";
import { KV_PROBLEMS, kvAnalysisLink } from "./kv-reuse";
import "./kv-reuse.css";

const blockSize = 4;
const firstRequest = Array.from("ABCDEFGHIJKL");
const fragmentPaths = [
  ["完整重算", "计算 A", "计算 D", "计算 C", "提供任务质量和延迟的参照。"],
  ["精确前缀", "复用 A", "计算 D", "计算 C", "A 需满足块边界与驻留条件。"],
  ["直接拼接", "复用 A", "计算 D", "沿用旧 C", "C 仍带有 B 的上下文，需评估质量损失。"],
  ["选择性修复", "复用 A", "计算 D", "部分重算 C", "记录重算比例、输出质量和首 token 延迟。"],
];

function PrefixFigure() {
  const [common, setCommon] = useState(10);
  const [available, setAvailable] = useState(true);
  const reused = available ? Math.floor(common / blockSize) * blockSize : 0;
  const secondRequest = firstRequest.map((token, i) => i < common ? token : token.toLowerCase());
  return <figure className="kv-figure">
    <figcaption>两次请求如何映射到物理块</figcaption>
    <div className="kv-controls">
      <label>相同前缀长度 <output>{common}</output>
        <input aria-label="相同前缀长度" type="range" min="0" max="11" value={common}
          onChange={event => setCommon(Number(event.target.value))} /></label>
      <label><input type="checkbox" checked={available} onChange={event => setAvailable(event.target.checked)} /> 旧块仍驻留且共享域相同</label>
    </div>
    {[firstRequest, secondRequest].map((tokens, row) => <div className="kv-token-row" key={row}>
      <strong>{row === 0 ? "初次请求" : "后续请求"}</strong>
      {[0, 1, 2].map(block => {
        const hit = row === 1 && (block + 1) * blockSize <= reused;
        return <div className={"kv-block" + (hit ? " kv-block-hit" : "")} key={block}>
          <code>{tokens.slice(block * blockSize, (block + 1) * blockSize).join(" ")}</code>
          <small>{hit ? "复用块 " + (block + 1) : row === 0 ? "物理块 " + (block + 1) : "新算块"}</small>
        </div>;
      })}
    </div>)}
    <p aria-live="polite">共有 {common} 个相同 token，实际复用 {reused} 个，仍需计算 {firstRequest.length - reused} 个。</p>
    <small>教学设定：普通稠密因果模型、顺序输入、块长 4。字母代表 token，大小写表示不同 token；第二个请求至少有一个不同的尾部 token。</small>
  </figure>;
}

export default function KvReuseGuide() {
  return <article className="kv-guide">
    <section>
      <h2>同一份手册，为什么还要再读一遍？</h2>
      <p>两位用户先后提交同一份长手册。一个问保修期，另一个问退换流程。模型在读到不同问题之前，对同一串输入做了相同的前向计算。第一次请求结束后，如果每层注意力的键和值仍在缓存中，第二次请求就有机会从分叉处附近接着算。</p>
      <p>生成一个回答时，decode 会逐步读取该请求此前的 KV。跨请求复用把保存期限延伸到另一个请求，主要节省重复的输入处理（prefill），因此首先观察首 token 延迟（TTFT）。命中后仍需处理剩余输入，生成新 token 时仍要读取历史 KV。</p>
    </section>
    <section>
      <h2>从相同文本到可引用的块</h2>
      <p>先按相同的模型、分词和输入配置比较 token。vLLM 为完整块建立索引，块键结合父块、当前 token 和适用的额外身份信息，例如适配器、图像输入或隔离盐值。第二个请求从头沿块链查找，分叉后的同名片段具有不同的历史。</p>
      <PrefixFigure />
      <p>命中块可以由两个逻辑序列指向同一物理存储。请求结束时释放引用，空闲块在被回收前仍可命中。全量提示都相同的情形还需核对引擎如何取得末 token 的 logits；上图保留了非空尾部。</p>
      <p className="kv-reading"><a href="https://docs.vllm.ai/en/stable/design/prefix_caching/">vLLM 块键与缓存生命周期</a> · <Link to={kvAnalysisLink("q1")}>查看查询与共享读取的证据</Link></p>
    </section>
    <section>
      <h2>命中之后，从哪个位置继续？</h2>
      <figure className="kv-figure"><figcaption>混合模型的共同恢复边界</figcaption>
        <div className="kv-bars">{[["注意力 KV", 80], ["循环层检查点", 64], ["输入总长", 100]].map(([label, value]) =>
          <div key={label}><span>{label}</span><meter min={0} max={100} value={Number(value)} /><strong>{value}</strong></div>)}</div>
        <p>教学示例，单位为 token。若两种状态均可在 64 处恢复，输入长 100，则从 64 接续，剩余 36 个 token。选择检查点时还要考虑保存状态所占的空间。</p>
      </figure>
      <p>当多个请求争用显存，优先处理快要失去热前缀的请求可能节省下一次重算；它也可能延长其他请求的排队时间。缓存管理器决定先回收哪个块，接纳策略决定先运行谁，两种机制需要分别比较。</p>
      <figure className="kv-figure"><figcaption>接纳顺序如何改变重算次数</figcaption>
        <dl className="kv-routes">
          <dt>依次运行 Y、X</dt><dd>缓存原有 X → 计算 Y 并淘汰 X → 重新计算 X。两次未命中。</dd>
          <dt>先运行 X，再运行 Y</dt><dd>命中仍驻留的 X → 计算 Y 并替换 X。一次未命中，Y 多等待一个请求。</dd>
        </dl>
        <small>教学设定：两个已到达的请求串行执行，各有一个不同的等长可缓存前缀，缓存容量只能容纳其中一个。真实服务还需评估持续到达时冷请求的等待分布。</small>
      </figure>
    </section>
    <section>
      <h2>数据留在别处，移动请求还是移动 KV？</h2>
      <figure className="kv-figure"><figcaption>同一段缓存的三条服务路径</figcaption>
        <dl className="kv-routes">
          <dt>本实例命中</dt><dd>请求 → 当前副本 → 引用本地块。代价主要来自查找和剩余 prefill。</dd>
          <dt>路由到热副本</dt><dd>请求 → 路由器 → 热副本。需比较排队时间与可节省的重算。</dd>
          <dt>在当前副本回载</dt><dd>CPU 或远端存储 → KV 字节 → 当前副本。需比较传输、同步与重算，并观察可重叠的部分。</dd>
        </dl>
      </figure>
      <p>以无重叠的简化模型估算，回载时间等于固定开销加上 KV 字节数除以有效带宽。假设重算需 80 ms、KV 大小为 256 MiB、固定开销为 5 ms，有效带宽为 4 GiB/s 时回载需 67.5 ms；降到 2 GiB/s 时则需 130 ms。运行时传输与计算可以重叠，实测还应计入排队和设备就绪时间。</p>
    </section>
    <section>
      <h2>如果相同的文档出现在不同前文之后</h2>
      <p>旧请求是 A+B+C，新请求是 A+D+C。先设 B 与 D 等长，C 的位置保持不变。因果注意力仍能看到改变的前文，所以 C 的部分键和值可能变化。若 B 与 D 长度不同，还须处理位置编码。</p>
      <figure className="kv-figure"><figcaption>同一个新请求的四种处理方式</figcaption>
        <div className="kv-fragments">{fragmentPaths.map(([name, a, d, c, note]) =>
          <div key={name}><strong>{name}</strong><span>{a}</span><span>{d}</span><span>{c}</span><small>{note}</small></div>)}</div>
      </figure>
      <p>CacheBlend 和 Cache-Craft 分别研究如何识别需要修复的位置。比较时要同时记录任务质量、重算比例和服务延迟。<Link to={kvAnalysisLink("q6")}>阅读两篇论文及工程对照</Link></p>
    </section>
    <nav className="kv-questions" aria-label="按问题阅读证据"><h2>专题剖析</h2>
      {KV_PROBLEMS.map(p => <Link to={kvAnalysisLink(p.id)} key={p.id}><span>Q{p.index}</span>{p.title}</Link>)}
    </nav>
  </article>;
}
