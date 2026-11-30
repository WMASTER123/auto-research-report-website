export type SpecDecEvidence = { kind: "paper" | "pr"; title: string; href: string; summary: string; detail: string; status?: "已合并" | "开放" | "已关闭未合并" };
export type SpecDecProblem = { id: string; title: string; background: string; limitations: string; opportunity: string; evidence: SpecDecEvidence[] };
const core = "https://github.com/vllm-project/vllm/pull/";
const ascend = "https://github.com/vllm-project/vllm-ascend/pull/";
const paper = (title: string, href: string, summary: string, detail: string): SpecDecEvidence => ({kind:"paper",title,href,summary,detail});
const pr = (repo: string, number: number, status: NonNullable<SpecDecEvidence["status"]>, title: string, summary: string, detail: string): SpecDecEvidence => ({kind:"pr",title: `${repo === core ? "vLLM" : "vLLM-Ascend"} #${number} · ${title}`,href:repo+number,status,summary,detail});

// First review edition. Paper entries are drawn from the reviewed survey; PR descriptions checked 2026-11-30.
export const specDecProblems: SpecDecProblem[] = [
  {
    id:"physical-budget", title:"动态投机预算如何兑现为真实计算节省？",
    background:"在线请求的接受概率、上下文和并发不断变化。减少草稿或验证位置并不必然减少物理 query 行：固定宽度草稿、Graph Padding 和注意力后端的离散切换都可能吞掉收益。",
    limitations:"vLLM Dynamic SD 已按批大小调整 K，Adaptive Verification 已按接受概率和实测形状成本分配验证预算。DFlash 窄化、MegaTree 节点预算等工作进一步改变执行宽度。仅提出一个动态 K 控制器不足以构成研究机会。",
    opportunity:"在现有策略和专用内核之上，检验后端、上下文及图桶切换造成的成本预测误差；联合控制实际草稿与验证工作量。固定候选轨迹，与最佳静态 K、已有 AV/DSD 及计入转换成本的离线先知比较，测真实行数、ITL 和 SLO goodput。",
    evidence:[
      paper("ForeSpark","https://arxiv.org/abs/2611.13442v2","联合草稿与验证预算。","以相同草稿主干的调度消融为比较入口，不能把 greedy 性能证据直接外推到随机采样保证。"),
      paper("EVICT","https://aclanthology.org/2026.findings-emnlp.380/","成本感知候选验证。","验证决策的成本不仅由接受率决定；其 MoE 成本估计及单请求和批处理实验条件应分别对照。"),
      pr(core,66612,"开放","按实际 K 收缩 DFlash 草稿","动态 K 减少逻辑长度后，草稿不再总以最大宽度执行。","PR 报告单 H100、Qwen3-8B、K7 动态调度下 DFlash2 并发128 输出吞吐 +22.8%；普通 DFlash 接受长度略降，默认关闭。"),
      pr(core,68129,"已合并","避免验证宽度触发 prefill plan","Step5 SWA 的均匀验证不再受四行阈值限制。","4×GB300、TP4+EP、FP8 KV、MTP6，并发64 输出吞吐 1155→1250 tok/s；并发1基本持平。"),
      pr(ascend,23808,"开放","MegaTree 动态节点预算","根据并发裁剪祖先闭合的候选树，并匹配图宽度。","依赖 #23324；不匹配捕获时回退 eager，PR 的测试栏尚为 todo。")
    ]
  },
  {
    id:"state-commit", title:"Hybrid 模型的合法状态提交能否退出关键路径？",
    background:"普通 Attention 可排除未接受的 KV 后缀；GDN、KDA、SSM 等递推状态需要恢复到接受边界。连续批处理、抢占、前缀复用和异步草稿增加了状态所有权与完成依赖。",
    limitations:"ReplaySSM、RecoverSSM 和已有延迟提交方案已减少快照与重复计算。Ascend 新提案进一步把恢复提交放到侧流、合并图回放，并发布专用 TileLang 算子。不能把回滚或简单异步化当作新问题。",
    opportunity:"比较已有恢复策略与专用内核后，找出仍暴露在关键路径的状态物化、依赖和缓存边界成本。先证明接受状态正确，再测提交、回放与下一轮计算的实际重叠；若强基线已消除损失，应收缩该问题。",
    evidence:[
      paper("ReplaySSM","https://arxiv.org/abs/2610.13778v1","以检查点与记录重建递推状态。","比较递推状态快照与回放成本，重点检查状态精度和接受边界；不同模型状态布局不可直接等同。"),
      paper("HybridSpec","https://arxiv.org/abs/2611.04055v1","面向混合架构的验证与成本控制。","已有评估使用固定 DFlash 候选；组件收益和组合收益需独立归因。"),
      pr(core,66595,"开放","在下一次验证中回放接受 token","采样后只记录待提交计数，缓存边界和请求离开时仍完成提交。","GLM-5.3-Flash TP4、MTP5、FP32 KDA state，并发128 吞吐 +5.4%；局部收益随批大小变化。"),
      pr(ascend,23335,"开放","异步 RecoverSSM 与 CPU 长度同步","侧流提交、ready/done 事件及合并图回放。","整合 #22866；保留连接器、cache reuse、异常及 shutdown fences。异步与图捕获默认关闭，colocated APC 异步扩展不在此 PR 内。"),
      pr(ascend,22548,"开放","TileLang RecoverSSM 算子","A3 专用四 token verify、commit 与 PLE compact。","PR 报告 B16 verify、15 active rows P50 153.00→123.12 μs；硬件证据来自 #22045 集成环境，而非独立 main。")
    ]
  },
  {
    id:"history",title:"长上下文与 Agent 工作流中，草稿应该保留多少历史？",
    background:"长历史扩大草稿 KV、投影与访存成本，同时代码、工具调用和多轮对话可能带来可检索的重复结构。目标模型需要的历史与草稿真正消费的历史并不相同。",
    limitations:"MagicDec、LongSpec 已缩减草稿历史，社区已有 sliding-window KV 尾部管理及 lookahead block hash。DiffSpec 与 APC 的组合仍需区分检索状态、KV 身份与容量影响。",
    opportunity:"在目标历史完整、总显存预算相同的条件下，比较窗口、检索和 APC 单独及组合效果。按上下文长度与重复率分层，区分接受率、草稿成本、KV 容量和 TTFT。组内 DiffSpec 可作为具体工程入口。",
    evidence:[
      paper("MagicDec","https://proceedings.iclr.cc/paper_files/paper/2025/hash/13f972adf12bdf886583d48cd528002f-Abstract-Conference.html","使用低成本草稿 KV 支撑长上下文推测。","长上下文和批大小共同影响收益；不能从特定实验推出普遍并发阈值。"),
      paper("LongSpec","https://aclanthology.org/2026.acl-long.83/","有界草稿 KV 与位置/验证处理。","不仅是缓存裁剪，还涉及位置及候选验证的设计。"),
      pr(core,63245,"开放","EAGLE-3 draft-only context window","目标保留完整上下文，草稿注意力只看最后 N 个 token。","单 A40、Llama-3.1-8B、K3、greedy、batch1，32K 时接受长度 1.06→2.14；每长度6条提示。"),
      pr(core,64109,"已合并","DFlash/DSpark 草稿 KV 仅保留必要尾部","按实际消费窗口和 in-flight margin 分配块。","修改分配策略而非截断目标历史；未解决全部混合 KV 分组和页填充问题。"),
      pr(core,61589,"已合并","Lookahead block hash","缓存身份包含下一个 token，避免 EAGLE/MTP 命中时丢弃最后一块。","本地 prefix cache 路径；有 KV connector 时保留旧哈希。与 DiffSpec 的兼容性须单独验证。")
    ]
  },
  {
    id:"distributed",title:"多卡 MoE 投机怎样避免专家热点与协调损失？",
    background:"验证行扩大 MoE 专家计算与通信。各 rank 的实际请求、候选长度和路由不均；不同布局还可能导致 collective 不一致。",
    limitations:"TP rank0 已统一 AV 预算及请求容量，Ascend 已屏蔽图填充造成的虚假专家热点。最新 DP refill 方案尝试利用同步后既定图的剩余容量，因此不应重复做简单 rank 协调或 padding mask。",
    opportunity:"在合法通信契约、已启用 padding 修复和现有预算策略下，衡量真实候选引发的专家倾斜与最慢 rank 等待。只有投机特有的残余损失才纳入本专题；普通 MoE 负载均衡交给相关专题。",
    evidence:[
      paper("HybridSpec","https://arxiv.org/abs/2611.04055v1","混合模型验证长度与专家路由成本。","以路由感知成本控制为强基线，不能将其主实验直接解释为分布式通信优化。"),
      pr(core,62769,"已合并","统一 TP rank 的自适应验证决策","由 rank0 广播预算与逐请求容量。","解决 rank 不同布局导致的 collective hang，不等于优化专家负载。"),
      pr(ascend,20242,"已合并","MC2 专家分发屏蔽图 padding","在图重放前刷新有效行，阻止虚假行制造热点。","作者 Kimi-K3 profile 中原热点 rank grouped matmul 约491 μs、其余约330 μs；不能将差值直接视为端到端收益。"),
      pr(core,70191,"开放","DP 同步后填充 DSpark 验证预算","在已选择 FULL graph 的容量内接纳更多既有草稿。","PR 测试两节点各8×H20 的 PD 分离部署，保留原图描述符及 DP 对齐形状。"),
      pr(core,70653,"开放","DFlash2 跨 TP 候选分数归约","在选择候选前聚合条件分数，避免 rank 近似平局分歧。","两张 RTX PRO 5000 Blackwell、TP2；需要计入额外归约成本及采样分布一致性。")
    ]
  },
  {
    id:"critical-path",title:"草稿、验证和采样的局部优化，何时转化为服务收益？",
    background:"草稿权重访问、顺序精化、采样与元数据准备都可能消耗时间，但真正决定输出延迟的是端到端关键路径。草稿越快不代表整轮同比加速。",
    limitations:"DFlash/DSpark 已采用并行或半自回归草稿，社区已有持久化、专用 GEMM、图采样、紧凑词表和设备长度等优化。已被消除的同步与复制不能作为新研究动机。",
    opportunity:"先以真实 trace 判断 draft、target verify、sampling、metadata 的暴露耗时与重叠。固定候选及正确性，对照最新专用实现，只研究存在可测服务收益的剩余瓶颈；若问题来自状态提交或形状预算，归入前两题。",
    evidence:[
      paper("DSpark","https://arxiv.org/abs/2607.05147v1","并行主干与顺序 Markov 精化。","关注精化成本、候选质量以及随机选择的 proposal law，而非只比较候选数量。"),
      paper("Weights That Stay","https://arxiv.org/abs/2611.00506v1","降低草稿精化阶段的权重访问与执行成本。","以权重驻留和融合消融作为候选基线，验证实际阶段占比后再评估可迁移性。"),
      pr(core,68701,"已合并","Kimi GQA DSpark 专用草稿路径","草稿 751→463 μs，整步 8.39→8.12 ms。","8×B300，TP8+DCP8，K4、batch1；局部降幅38%，整步约3.2%，target verify 仍占主要成本。"),
      pr(ascend,20254,"开放","拒绝采样 ACL Graph 回放","固定 launch shape 并将多个采样 kernel 一次回放。","作者 910B profile 原路径设备约110–170 μs、host约1.98 ms；须独立验证端到端收益。"),
      pr(ascend,23657,"开放","DSpark reduced-vocabulary 采样","每个 Markov 步在紧凑词表中采样，最后一次映射至 target 空间。","作者 checkpoint 为32K draft vocab / 248320 target vocab、K7；新增紧凑缓存约6.84 MiB/rank（16 slots、BF16），不支持所有映射及 sampler 模式。")
    ]
  }
];
