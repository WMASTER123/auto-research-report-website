import { useState } from "react";
import { Link } from "react-router-dom";
import { specDecProblems } from "./specdec-analysis";
import "./specdec-analysis.css";

export default function SpecDecAnalysis() {
  const [kind,setKind] = useState<"all"|"paper"|"pr">("all");
  const [query,setQuery] = useState("");
  const term = query.trim().toLowerCase();
  const rows = specDecProblems.map(problem => {
    const context = [problem.title,problem.background,problem.limitations,problem.opportunity].join(" ").toLowerCase();
    const evidence = problem.evidence.filter(card => (kind==="all" || card.kind===kind) && (!term || context.includes(term) || [card.title,card.summary,card.detail].join(" ").toLowerCase().includes(term)));
    return {problem,evidence};
  }).filter(row=>row.evidence.length>0);
  const cards = specDecProblems.flatMap(p=>p.evidence);
  return <article className="specdec-analysis">
    <header className="sd-analysis-intro">
      <p className="specdec-guide-eyebrow">PROBLEM-DRIVEN RESEARCH</p>
      <h2>从推测解码的真实系统瓶颈寻找研究机会</h2>
      <p>围绕候选计算、目标验证、状态恢复、分布式执行和服务负载，分析推测解码的实际瓶颈、已有解决方案及进一步的研究机会。</p>
      <p className="sd-analysis-count">{specDecProblems.length} 个研究问题 · {cards.filter(c=>c.kind==="paper").length} 个论文关联 · {cards.filter(c=>c.kind==="pr").length} 条 PR · 2026-11-30</p>
    </header>
    <nav className="sd-analysis-jump" aria-label="研究问题导航">{specDecProblems.map((p,i)=><button key={p.id} type="button" onClick={()=>{setQuery("");setKind("all");window.requestAnimationFrame(()=>document.getElementById("sd-problem-"+p.id)?.scrollIntoView({block:"start"}));}}>{String(i+1).padStart(2,"0")} · {p.title}</button>)}</nav>
    <div className="sd-analysis-filter">
      <div role="group" aria-label="证据类型">{(["all","paper","pr"] as const).map(k=><button key={k} type="button" aria-pressed={kind===k} onClick={()=>setKind(k)}>{k==="all"?"全部":k==="paper"?"论文":"工程 PR"}</button>)}</div>
      <input type="search" aria-label="搜索研究问题与证据" value={query} onChange={e=>setQuery(e.target.value)} placeholder="搜索问题、方法或 PR 编号"/>
    </div>
    {rows.length===0&&<p role="status">没有匹配的研究问题或证据。</p>}
    {rows.map(({problem,evidence})=><section key={problem.id} id={"sd-problem-"+problem.id} className="sd-analysis-problem">
      <h2><span>{String(specDecProblems.indexOf(problem)+1).padStart(2,"0")}</span> {problem.title}</h2>
      <div className="sd-analysis-gap">{([["背景（痛点与场景）",problem.background],["相关工作与现有局限",problem.limitations],["研究机会",problem.opportunity]] as const).map(([title,body],i)=><div key={title}><p className="specdec-guide-eyebrow">0{i+1}</p><h3>{title}</h3>{body.split("\n\n").map((paragraph,index)=><p key={index}>{paragraph}</p>)}</div>)}</div>
      {problem.id==="history"&&<p><Link to="/group-mods/diffspec?view=compare">相关组内 MOD：DiffSpec ↗</Link></p>}
      {(["paper","pr"] as const).map(k=>{const group=evidence.filter(c=>c.kind===k);return group.length>0&&<div key={k} className="sd-analysis-evidence"><h3>{k==="paper"?"相关论文":"社区工程 PR"}</h3><div className="sd-analysis-cards">{group.map(card=><details key={card.href}><summary><span className="sd-card-kind">{card.kind==="paper"?"论文":card.status}</span><strong>{card.title}</strong><span>{card.summary}</span></summary><div className="sd-card-detail"><p>{card.detail}</p><a href={card.href} target="_blank" rel="noreferrer">查看原始来源 ↗</a></div></details>)}</div></div>})}
    </section>)}
    <footer className="sd-analysis-archive"><Link to={{search:"view=paper"}}>学术综述（历史资产）</Link><Link to={{search:"view=report"}}>社区报告档案</Link></footer>
  </article>;
}
