export type SpecDecEvidence = { kind: "paper" | "pr"; title: string; href: string; summary: string; detail: string; status?: "已合并" | "开放" | "已关闭未合并" };
export type SpecDecProblem = { id: string; title: string; background: string; limitations: string; opportunity: string; evidence: SpecDecEvidence[] };
const core = "https://github.com/vllm-project/vllm/pull/";
const ascend = "https://github.com/vllm-project/vllm-ascend/pull/";
const paper = (title: string, href: string, summary: string, detail: string): SpecDecEvidence => ({kind:"paper",title,href,summary,detail});
const pr = (repo: string, number: number, status: NonNullable<SpecDecEvidence["status"]>, title: string, summary: string, detail: string): SpecDecEvidence => ({kind:"pr",title: `${repo === core ? "vLLM" : "vLLM-Ascend"} #${number} · ${title}`,href:repo+number,status,summary,detail});

// First review edition. Paper entries are drawn from the reviewed survey; PR descriptions checked 2026-11-30.
export const specDecProblems: SpecDecProblem[] = [
  {
    id:"physical-budget", title:"架构感知的验证成本与草稿—验证联合预算",
    background:"在线 Serving 中，同一批次往往包含代码、自然语言和工具调用等不同生成任务，其逐位置接受概率与历史长度均不相同。在固定 K 的推测解码中，低置信请求的后部候选可能被大量拒绝；高置信请求却可能因统一长度而无法进一步摊薄目标模型调用。并发升高后，验证行还会与正常输出位置争用计算资源。\n\n这种代价并不是候选数量的线性函数。Dense 模型的额外行可以共享权重读取，MoE 模型则可能激活此前未访问的专家；长上下文 Attention 的 KV 访问、Hybrid 模型的递推状态以及后端 Graph bucket 同样影响边际成本。逻辑 K 下降也未必令物理 query block 缩小，验证长度跨过内核阈值时甚至可能切换到另一种执行计划。",
    limitations:"SpecDec++ 从候选置信度及停止策略出发减少低价值草稿；EVICT 结合候选预期收益与测得的 MoE 验证代价选择候选，HybridSpec 利用目标模型前段路由信息估计实例相关代价。长度曲线便宜但只能反映平均成本，早期路由探测能提供更具体的信息却需要额外执行。专家权重字节模型进一步解释了专家覆盖与权重复用，但唯一权重字节数不是实际 HBM 流量，也不能单独描述 grouped GEMM 或通信。\n\nvLLM 已提供按 batch size 配置 K 的 Dynamic SD，以及按逐请求 survival probability 和启动时实测成本分配全局预算的 Adaptive Verification。#63421 以单次 Triton kernel 降低预算选择本身的开销；#66612 则揭示即使调度已缩短 K，DFlash 草稿仍可能按最大宽度运行。#68129 修复 Step5 验证超过四个 query 时落入 prefill plan 的问题。Ascend #23808 将节点预算扩展至祖先闭合的 MegaTree，但变长节点预算还受图覆盖限制。\n\nForeSpark 把控制前移至并行草稿生成之前，以减少生成后不验证的候选；其与 DSpark 的比较说明联合控制有价值，但生成前的信息不如生成后丰富。对精确随机采样，基于已抽样 token 的筛选还可能改变有效 proposal law，不能直接沿用针对原始提议分布的拒绝采样证明。",
    opportunity:"可以把候选预算建模为带执行约束的两阶段决策：草稿前根据历史反馈、上下文和后端成本曲线预分配资源；草稿后依据可合法使用的置信信息调整验证范围。成本模型应显式包含实际 query rows、专家覆盖、KV 访问以及 graph/kernel plan，而不是只拟合 K。重点是在收益临界点准确区分成本相近但执行路径不同的配置，并控制特征采集与决策自身的代价。\n\n对随机采样，进一步研究哪些观察量可以用于不改变原提议分布的预算调整；若根据实现的候选重新选择，就推导相应条件提议分布和接受修正规则。可用小词表枚举与统计分布测试先验证语义，再在同一候选轨迹和显存预算下，与最佳固定 K、Dynamic SD、Adaptive Verification、ForeSpark 类联合控制和计入转换成本的离线先知比较。主要指标是实际草稿/验证行、有效输出率、ITL 和 SLO goodput，而非单独追求接受长度。",
    evidence:[
      paper("SpecDec++","https://arxiv.org/abs/2405.19715v3","自适应候选长度与提前停止。","候选生成前后的可用信息不同；停止策略的最优性依赖成本模型与采样假设。"),
      paper("Expert Bytes / Best Draft Length","https://arxiv.org/abs/2610.34440v1","从专家权重字节与内核带宽解释 MoE 最优草稿长度。","独特专家字节数是逻辑权重覆盖，不能替代实际 HBM 流量与跨 rank dispatch 测量。"),
      paper("DSpark","https://arxiv.org/abs/2607.05147v1","置信估计与半自回归草稿。","附录给出随机采样选择偏差反例；联合预算需明确选择前后的提议分布。"),
      pr(core,63421,"已合并","Triton 化 AV 预算选择","消除服务中的重复编译并降低选择成本。","作者 H200 microbenchmark：host 76–90→约15 μs，GPU 85–100→22–30 μs；不等于整轮同倍加速。"),
      paper("ForeSpark","https://arxiv.org/abs/2611.13442v2","联合草稿与验证预算。","以相同草稿主干的调度消融为比较入口，不能把 greedy 性能证据直接外推到随机采样保证。"),
      paper("EVICT","https://aclanthology.org/2026.findings-emnlp.380/","成本感知候选验证。","§§2–4、Tables 1–2：验证决策的成本不仅由接受率决定；其 MoE 成本估计及单请求和批处理实验条件应分别对照。"),
      paper("HybridSpec","https://arxiv.org/abs/2611.04055v1","利用模型架构和早期路由信息决定验证长度。","§§3.2–4.4、Tables 1/3：在固定 DFlash proposal 上比较验证策略；早期路由信息的额外执行成本需要计入净收益。"),
      pr(core,66612,"开放","按实际 K 收缩 DFlash 草稿","动态 K 减少逻辑长度后，草稿不再总以最大宽度执行。","PR 报告单 H100、Qwen3-8B、K7 动态调度下 DFlash2 并发128 输出吞吐 +22.8%；普通 DFlash 接受长度略降，默认关闭。"),
      pr(core,68129,"已合并","避免验证宽度触发 prefill plan","Step5 SWA 的均匀验证不再受四行阈值限制。","4×GB300、TP4+EP、FP8 KV、MTP6，并发64 输出吞吐 1155→1250 tok/s；并发1基本持平。"),
      pr(ascend,23808,"开放","MegaTree 动态节点预算","根据并发裁剪祖先闭合的候选树，并匹配图宽度。","依赖 #23324；不匹配捕获时回退 eager，PR 的测试栏尚为 todo。")
    ]
  },
  {
    id:"state-commit", title:"递推与混合架构中的组合式状态恢复和提交",
    background:"当推测解码验证 K 个候选后只接受其中 A 个时，下一轮模型必须从接受的已计算前缀继续。Transformer Attention 的 KV 通常能够通过有效长度与页表排除未接受后缀，而 GDN、KDA 或 SSM 递推将多个位置的信息合入同一状态，简单缩短 token 数无法恢复正确的矩阵状态。混合模型还包含短卷积历史、Attention KV 和位置元数据，需要让各分量对应同一个逻辑计算边界。\n\n在线 Serving 的连续批处理、抢占恢复、APC 以及流水并行会使暂存状态在不同批次和设备阶段之间传递。输出 token 已经确认也不意味着其对应的所有目标状态已完成计算；异步执行如果提前复用缓冲区或发布缓存块，可能令后续请求读到错误状态。",
    limitations:"BatchSpec 研究不规则验证与批处理状态问题；ReplaySSM 通过检查点与输入记录重建有效状态，减少每个候选位置保留完整状态的需求；Twig 将树形递推状态因子化，支持并行验证后只恢复接受路径。它们分别改善状态存储、恢复或候选几何，但具体布局、精度及可复用条件不同。\n\n工程证据进一步说明正确的递推算子并不足够。SGLang #40001 发现非末级 PP stage 没有提交接受状态，且较深流水中回传结果可能与另一 microbatch 的暂存行配对；接受长度正常时准确率仍可能显著下降。vLLM #66595 提议把接受 token 的 replay 放入下一轮 verify，在缓存块边界或请求离开时仍须先完成提交。Ascend #23335 将 RecoverSSM 提交移到侧流，协调 ready/done 事件、资源所有权、异常和连接器边界；#22548 提供专用 TileLang verify/commit，降低算子本身的代价。后两项仍为开放提案，且专用算子的数值契约来自特定集成环境。\n\n因此，回滚算子、状态表示、请求身份及执行生命周期是不同问题；局部算子更快不保证异步流水中合法的状态提交可以被完全隐藏。",
    opportunity:"研究可组合的 accepted-prefix 状态协议，使不同后端的状态分量明确关联请求身份、已计算位置、执行 epoch 和物理存储生命周期。对 Attention KV、递推矩阵、卷积历史和 metadata 分别定义 tentative、committed 和 reusable 的边界，并保留后端专用的 snapshot、replay 或 factorized reconstruction 实现。在不复制整份状态的前提下，探索延迟提交与 cache publication、抢占恢复、PP microbatch 配对的兼容性。\n\n性能上，将必要的恢复工作与可异步重叠的状态准备分离；只有被后续消费者依赖的 commit 才应进入等待集合。验证应包含接受长度 0 至 K、全接受及修正 token、重复多轮、前缀命中、请求重排、抢占、PP overlap；以相同计算边界的状态与 logits 为正确性参照，并比较内存流量、暴露提交时延及端到端输出吞吐。以现有 RecoverSSM 和专用算子为基线检验公共协议是否值得引入。",
    evidence:[
      paper("BatchSpec","https://aclanthology.org/2026.findings-emnlp.498/","批内不规则状态与 Hybrid 验证。","以 batch-size-one 参考比较贪心一致性，需区分浮点差异与真实状态错误。"),
      paper("Twig","https://arxiv.org/abs/2608.01651v2","因子化递推状态与树形验证。","并行验证候选节点、重建接受路径；kernel 与在线收益须分开读。"),
      {kind:"pr",title:"SGLang #40001 · PP 与 Hybrid 状态提交",href:"https://github.com/sgl-project/sglang/pull/40001",status:"已合并",summary:"修复非末级 PP 状态未提交与 microbatch 配对错误。",detail:"作者 GLM-5.3-Flash PP2 + MTP 复现 GSM8K 0.745（无 spec 0.990），接受长度仍约3.5；说明接受指标不能代替状态正确性。"},
      paper("ReplaySSM","https://arxiv.org/abs/2610.13778v1","以检查点与记录重建递推状态。","比较递推状态快照与回放成本，重点检查状态精度和接受边界；不同模型状态布局不可直接等同。"),
      paper("HybridSpec","https://arxiv.org/abs/2611.04055v1","面向混合架构的验证与成本控制。","已有评估使用固定 DFlash 候选；组件收益和组合收益需独立归因。"),
      pr(core,66595,"开放","在下一次验证中回放接受 token","采样后只记录待提交计数，缓存边界和请求离开时仍完成提交。","GLM-5.3-Flash TP4、MTP5、FP32 KDA state，并发128 吞吐 +5.4%；局部收益随批大小变化。"),
      pr(ascend,23335,"开放","异步 RecoverSSM 与 CPU 长度同步","侧流提交、ready/done 事件及合并图回放。","整合 #22866；保留连接器、cache reuse、异常及 shutdown fences。异步与图捕获默认关闭，colocated APC 异步扩展不在此 PR 内。"),
      pr(ascend,22548,"开放","TileLang RecoverSSM 算子","A3 专用四 token verify、commit 与 PLE compact。","PR 报告 B16 verify、15 active rows P50 153.00→123.12 μs；硬件证据来自 #22045 集成环境，而非独立 main。")
    ]
  },
  {
    id:"history", title:"长上下文与智能体任务中的草稿—目标信息协同",
    background:"长上下文推理与 Agent 多轮任务使两种原本不明显的成本同时增长：目标模型验证需要读更长的历史，草稿模型如果维护完整 KV 或重新投影目标隐藏特征，也要支付额外的计算和显存成本。当目标使用混合或线性 Attention 时，目标每轮推进可能很便宜，完整历史草稿反而成为瓶颈。\n\n另一方面，Agent 工作流中的工具调用格式、代码片段、重复模板与多轮反馈具有不同于一般对话的冗余结构。预测下一个局部片段未必需要草稿保留目标模型的所有历史，但过度删除信息会损伤特定任务的接受率，增加重新验证的次数。草稿与目标的历史表示是否必须相同，是值得独立研究的问题。",
    limitations:"MagicDec 和 LongSpec 说明有界或稀疏草稿 KV 能降低长上下文成本；Windowed-MTP 针对原生预测模块的完整历史代价限制草稿注意力窗口，DLite 从目标局部特征进行历史无关预测，AgentSpec 利用工作流的语义分段与 Agent-level redundancy 组织候选和预算。它们分别改变草稿历史访问、信息接口、候选来源与批内分配，不能统一归为简单的 KV 压缩。AsymSpec 改变验证模型使用的上下文，还会改变参照目标，属于不同的质量—效率契约。\n\n社区 #63245 的 EAGLE-3 draft-only window 在 A40 的 32K 实验中同时改善接受长度与速度，说明历史缩减有时能够修正草稿对长历史的适应问题；#64109 则只为 DFlash/DSpark 实际会读取的尾部保留 KV 块，主要降低容量预留。两者的作用机制不同。#61589 通过 lookahead token 扩展本地 prefix cache 的块身份，解决部分草稿依赖块后一个 token 时的错误复用条件。REST 以文本匹配与检索代替神经草稿，为历史复用提供另一种信息接口。组内 DiffSpec 使用已提交历史构造检索候选并维护紧凑草稿状态；其与 lookahead APC 的组合仍需要验证共享前缀、检索更新及状态身份之间的关系。",
    opportunity:"可以从信息需求而非单纯窗口长度出发设计草稿：根据任务阶段、上下文长度与历史重复性选择局部窗口、检索片段或目标中间特征，并按实际状态所有权组织 KV。对于轻量预测模块，研究训练目标能否同时兼顾接受分布、草稿历史访问量及特征传递成本；对检索路径，研究 committed history 与 APC 的互补性，以及历史更新与 cache reuse 的协议。\n\n评测时保留目标完整上下文作为精确推测基线，按历史长度、代码/工具调用/自然语言等工作流分层，比较固定窗口、动态窗口、目标特征和检索策略。固定总 HBM 与目标模型，单独观测接受长度、草稿投影、KV 容量、TTFT 与多轮输出 goodput。若使用不完整目标上下文，应额外报告相对于完整目标的质量变化，不能借用精确推测的分布保证。",
    evidence:[
      paper("Windowed-MTP","https://arxiv.org/abs/2607.21535v2","原生 MTP 的有界历史注意力。","避免草稿 KV 随完整历史增长，目标和草稿注意力成本需分别测量。"),
      paper("DLite","https://arxiv.org/abs/2610.23787","从目标特征构造历史无关草稿。","减少草稿独立历史依赖，但引入特征接口与训练条件。"),
      paper("AgentSpec","https://aclanthology.org/2026.emnlp-main.585/","面向 Agent 批处理的结构隔离草稿与动态预算。","利用语义工作流段与冗余组织候选，实验结论限于所测 Agent workloads。"),
      paper("AsymSpec","https://aclanthology.org/2026.emnlp-main.2311/","上下文不对称推测解码。","调整验证侧上下文可能改变完整目标的参考分布，质量与精确推测应分开比较。"),
      paper("REST","https://arxiv.org/abs/2311.08252","从文本匹配与检索生成草稿。","不需要独立神经草稿模型，但索引构建、匹配覆盖与检索延迟仍消耗资源。"),
      paper("MagicDec","https://proceedings.iclr.cc/paper_files/paper/2025/hash/13f972adf12bdf886583d48cd528002f-Abstract-Conference.html","使用低成本草稿 KV 支撑长上下文推测。","长上下文和批大小共同影响收益；不能从特定实验推出普遍并发阈值。"),
      paper("LongSpec","https://aclanthology.org/2026.acl-long.83/","有界草稿 KV 与位置/验证处理。","不仅是缓存裁剪，还涉及位置及候选验证的设计。"),
      pr(core,63245,"开放","EAGLE-3 draft-only context window","目标保留完整上下文，草稿注意力只看最后 N 个 token。","单 A40、Llama-3.1-8B、K3、greedy、batch1，32K 时接受长度 1.06→2.14；每长度6条提示。"),
      pr(core,64109,"已合并","DFlash/DSpark 草稿 KV 仅保留必要尾部","按实际消费窗口和 in-flight margin 分配块。","修改分配策略而非截断目标历史；未解决全部混合 KV 分组和页填充问题。"),
      pr(core,61589,"已合并","Lookahead block hash","缓存身份包含下一个 token，避免 EAGLE/MTP 命中时丢弃最后一块。","本地 prefix cache 路径；有 KV connector 时保留旧哈希。与 DiffSpec 的兼容性须单独验证。")
    ]
  },
  {
    id:"distributed", title:"分布式投机的通信契约与专家负载协调",
    background:"大模型在线部署常使用 TP、DP、EP 或 PP 的组合。在 MoE 的 collective-coupled 配置中，额外验证 token 不仅增加 GEMM 行数，也改变专家覆盖、跨设备 dispatch/combine 和每个 rank 的工作量。若某个专家 rank 接收到大量候选，其余 rank 可能在通信边界等待；图填充产生的无效行甚至可能集中路由到一个专家。\n\n不同请求的接受概率及并发度因 rank 而异，局部最优 K 未必相同。但各 rank 不能任意决定参与 collective 的布局与顺序；同样总行数也可能对应不同的逐请求边界。问题在于怎样保留有价值的异质性，同时使共享通信计划合法且代价可控。",
    limitations:"HybridSpec 利用路由信息改善验证成本选择，其主实验的固定候选及统一验证长度与多 rank 不规则执行仍是不同场景。vLLM Dynamic SD 对存在 DP collective 耦合的 MoE 默认回退至静态 K；#62769 则由 TP rank0 广播 Adaptive Verification 的预算和逐请求容量，解决布局分歧。#70653 进一步针对 DFlash2 近似平局造成的跨 TP 候选分歧，在选择前汇总条件分数；该方案增加归约，性能与一致性需要共同衡量。\n\nAscend #20242 修复 FULL graph 无效填充行造成的 MC2 专家热点，这已经排除一类虚假负载不均。vLLM #70191 尝试在 DP 同步选择图之后，利用已确定图容量接纳更多 DSpark 候选，减少预算过于保守导致的空闲。这些机制分别优化决策一致性、虚假行与图容量使用，尚不能由单一长度曲线解释真实专家路由、慢 rank 和通信重叠之间的关系。",
    opportunity:"在保持 collective 参与、顺序和 layout 契约的前提下，研究 rank 间共享预算与局部可变验证长度的表示：可以先确定公共容量或图桶，再在其中分配实际候选；也可以结合低成本的专家覆盖、负载和上下文信息协调候选，而非对所有 rank 使用相同长度。需要把协调消息、附加归约、填充、最慢 rank 等待及局部策略受限的机会损失计入成本。\n\n实验应在已启用 padding mask 和现有 TP/DP 协调机制的基础上，固定真实候选与路由轨迹比较统一长度、已有自适应预算、ragged 执行及图容量 refill。分别记录真实与无效行、专家直方图、dispatch/combine 时延、rank 间空泡及尾延迟。仅当收益来自投机特有的候选选择或通信契约时，才构成此处的独立研究机会。",
    evidence:[
      paper("EVICT","https://aclanthology.org/2026.findings-emnlp.380/","面向 MoE 的候选收益与验证成本。","长度曲线提供平均成本代理；跨 rank 的实例负载与通信尚需独立刻画。"),
      paper("HybridSpec","https://arxiv.org/abs/2611.04055v1","混合模型验证长度与专家路由成本。","以路由感知成本控制为强基线，不能将其主实验直接解释为分布式通信优化。"),
      pr(core,62769,"已合并","统一 TP rank 的自适应验证决策","由 rank0 广播预算与逐请求容量。","解决 rank 不同布局导致的 collective hang，不等于优化专家负载。"),
      pr(ascend,20242,"已合并","MC2 专家分发屏蔽图 padding","在图重放前刷新有效行，阻止虚假行制造热点。","作者 Kimi-K3 profile 中原热点 rank grouped matmul 约491 μs、其余约330 μs；不能将差值直接视为端到端收益。"),
      pr(core,70191,"开放","DP 同步后填充 DSpark 验证预算","在已选择 FULL graph 的容量内接纳更多既有草稿。","PR 测试两节点各8×H20 的 PD 分离部署，保留原图描述符及 DP 对齐形状。"),
      pr(core,70653,"开放","DFlash2 跨 TP 候选分数归约","在选择候选前聚合条件分数，避免 rank 近似平局分歧。","两张 RTX PRO 5000 Blackwell、TP2；需要计入额外归约成本及采样分布一致性。")
    ]
  },
  {
    id:"critical-path", title:"草稿—验证—采样的关键路径与算子协同",
    background:"低并发交互式推理往往以降低每个输出 token 的等待时间为目标。并行草稿虽然减少模型前向次数，但顺序精化、LM Head、跨 rank 归约、拒绝采样、metadata 及 device/host 同步仍可能串行暴露。更高并发下，验证内核、状态访存和通信又可能替代草稿成为瓶颈。单阶段耗时只有处于执行依赖图的关键路径上，才直接影响整轮时延。\n\n不同草稿架构的计算形态也不同：小型 AR 草稿重复访问权重，EAGLE 利用目标特征仍有多轮预测，DFlash 将多个预测位置并行化，DSpark 在并行主干后保留 Markov 精化。对于后者，进一步加速主干未必能够消除顺序采样和概率缓存成本。",
    limitations:"EAGLE-3、DFlash 与 DSpark 改变了草稿计算依赖；Weights That Stay 探索权重驻留与融合。工业实现已开始复用目标专用执行器并融合草稿阶段。vLLM #68701 在 Kimi K3.1 的专用 DSpark 路径中将草稿耗时由 751 降至 463 μs，但完整 step 仅由约 8.39 降至 8.12 ms，原草稿占比不足一成。这说明局部降幅很大时，整轮收益仍受 Target Verify 主导。\n\nAscend #20254 针对 910B 的拒绝采样 host dispatch 开销提议将多 kernel 纳入单次 ACL Graph；#22473 在所有草稿 attention groups 使用 FA3 的条件下跳过 CPU 长度回读，作者的 Step5 decode-only profile 中草稿至下一目标前向的间隔由约 2.265 ms 降至 0.057 ms。#23657 进一步针对 DSpark 的 reduced vocabulary，让 Markov 每步在紧凑词表中采样，最后映射至目标词表，代价是额外的紧凑缓存与支持条件。已有融合、异步及图优化逐步移动关键路径，因此不能仅以某个历史慢 kernel 为研究动机。",
    opportunity:"以整轮执行 DAG 为优化对象，而非逐个 kernel 独立追求最低时延。对不同 batch、K 和模型架构识别 draft、verify、sampler、metadata 与通信的暴露区间，先量化实际可消除的串行比例。对重复权重访问或 Markov 精化，可探索驻留与局部融合；对 sampler/metadata 可探索设备端数据流、跨阶段融合和减少中间材料化；对已经重叠的工作，应重点评估资源竞争而不是简单累加节省时间。\n\n采用固定候选与真实生成的双重实验：前者确保性能因果可归因，后者检查接受分布、随机采样与吞吐是否保持。对照最新专用执行器、已有 ACL/CUDA graph 和同步消除路径，并报告端到端 ITL、TPOT 及输出吞吐；依据关键路径占比估计优化上限，将主要来自状态恢复或执行形状的问题分别归入对应研究方向。",
    evidence:[
      paper("EAGLE-3","https://proceedings.neurips.cc/paper_files/paper/2025/hash/c7b5a35ea98b62512a869c19ea7b03cb-Abstract-Conference.html","多层特征融合与训练时测试。","对齐改善与草稿的逐步预测成本是不同维度。"),
      paper("DFlash","https://arxiv.org/abs/2602.06036v2","单次草稿主干并行生成候选块。","并行预测降低串行前向，但实际物理宽度、采样及缓存仍影响耗时。"),
      pr(ascend,22473,"已合并","FA3 路径跳过 CPU 长度同步","使用设备侧拒绝修正后的长度。","Step5 单节点 decode-only、16K 输入/1K 输出，作者 profile 的阶段间隔 2.264525→0.057296 ms；并非整轮时延。"),
      paper("DSpark","https://arxiv.org/abs/2607.05147v1","并行主干与顺序 Markov 精化。","关注精化成本、候选质量以及随机选择的 proposal law，而非只比较候选数量。"),
      paper("Weights That Stay","https://arxiv.org/abs/2611.00506v1","降低草稿精化阶段的权重访问与执行成本。","以权重驻留和融合消融作为候选基线，验证实际阶段占比后再评估可迁移性。"),
      pr(core,68701,"已合并","Kimi GQA DSpark 专用草稿路径","草稿 751→463 μs，整步 8.39→8.12 ms。","8×B300，TP8+DCP8，K4、batch1；局部降幅38%，整步约3.2%，target verify 仍占主要成本。"),
      pr(ascend,20254,"开放","拒绝采样 ACL Graph 回放","固定 launch shape 并将多个采样 kernel 一次回放。","作者 910B profile 原路径设备约110–170 μs、host约1.98 ms；须独立验证端到端收益。"),
      pr(ascend,23657,"开放","DSpark reduced-vocabulary 采样","每个 Markov 步在紧凑词表中采样，最后一次映射至 target 空间。","作者 checkpoint 为32K draft vocab / 248320 target vocab、K7；新增紧凑缓存约6.84 MiB/rank（16 slots、BF16），不支持所有映射及 sampler 模式。")
    ]
  },
  {
    id:"profitability",title:"动态服务负载下的投机启停、资源回收与性能评测",
    background:"实际请求到达率、生成长度与内容分布并不稳定。交互服务可能在低并发时追求 ITL，在突发负载时转向吞吐和 SLO goodput；RL rollout 则从大批量逐渐进入少量长尾请求。投机配置在一个稳定 operating point 上有效，不意味着在整段服务轨迹上有效。\n\n即使将 K 设置为 0，推测框架仍可能保留草稿权重、KV、概率缓存和 graph workspace，或者继续执行状态维护与特殊采样路径。因而关闭候选、恢复普通解码执行、释放推测资源是三个不同层次的问题；固定 batch 测试难以揭示资源迁移、冷启动、重新捕获和重新填充缓存带来的转换成本。",
    limitations:"BanditSpec 利用 bandit 选择推测配置，SmartSpec 从 goodput 优化服务，AdaServe 将验证预算与多 SLO 关联，TableTune 则直接测量 batch size × draft length 的成本表并在线纠偏。这些策略可以改善稳定或变化负载下的配置选择，但实际部署还取决于候选配置是否同时驻留、图捕获与可用 KV 容量是否发生变化。SPEED-Bench 与 Performance or Illusion? 进一步强调任务分布与基线设置对评价的影响。\n\nvLLM #65175 修复 XPress 的接受率估计器后，AV 在 c1/c8 仍约损失 8% 吞吐，而 c32 起超过关闭 AV 的配置，证明修复算法后仍有实际收益边界。#62784 已在没有请求需要候选时令 K=0，但仍维护草稿上下文状态；#67291 在 P/D 的 context-KV-only prefill 路径取消无用的草稿 metadata builder 与 workspace。Ascend #22485 按实际状态消费者释放 DSpark 不使用的 HC buffer。SGLang #50966 的作者实验中 steps=0 的 KDA ReplaySSM 路径仍比真正普通解码慢 7–16%，因而提议原地提交单 token。这些工作表明策略启停与真实资源生命周期必须共同考察。",
    opportunity:"研究面向长时间负载轨迹的多层配置切换机制：先建立普通解码、固定 K、现有动态策略的实际 operating regions，再决定何时减少 K、切换至真正 AR 路径或释放非必要草稿资源。引入负载预测、切换滞回及资源恢复预算，避免频繁变化带来的重新捕获、加载和缓存失效；对于 P/D 部署，区分必须交接的草稿 KV 与仅 Decode 需要的权重、图及 workspace。\n\n评价不应只使用一个固定并发点。可使用阶跃、突发和长尾 RL rollout、多轮 Agent 到达轨迹，固定总 HBM、目标精度和 SLO，比较调优 AR、最优固定投机配置、已有在线策略及计入转换成本的离线分段选择。报告 p50/p95/p99 ITL、TTFT、输出吞吐、SLO goodput、可用 KV tokens、切换恢复时间和状态正确性。研究机会在于策略收益能否覆盖切换、资源准备和容量机会成本，而不是再实现一个单纯的 K 控制器。",
    evidence:[
      paper("BanditSpec","https://proceedings.mlr.press/v267/hou25h.html","在线 bandit 配置选择。","关注不同推测配置的在线选择成本与可用动作空间。"),
      paper("SmartSpec","https://arxiv.org/abs/2406.14066v1","面向 Serving goodput 的推测优化。","以服务约束而非单请求接受率作为目标。"),
      paper("AdaServe","https://doi.org/10.1145/3767295.3769315","面向多 SLO 的推测预算。","按 TPOT 约束衡量 goodput，需与相同 SLO 的基线比较。"),
      paper("TableTune","https://arxiv.org/abs/2610.38968","实测成本表与在线接受反馈。","在作者所测 vLLM GPU 配置上接近调优固定长度，不能据此推断其他后端的阈值。"),
      paper("SPEED-Bench","https://proceedings.mlr.press/v306/abramovich26a.html","统一且多样化的推测解码评测。","用于组织任务与负载分层；评测配置需明确采样和硬件条件。"),
      paper("Speculative Decoding: Performance or Illusion?","https://proceedings.mlsys.org/paper_files/paper/2026/hash/554e056fe2b6d9fd27ffcd3367ae1267-Abstract-Conference.html","审视推测加速评价。","关注比较基线、任务组成和测量口径。"),
      pr(core,65175,"已合并","XPress 接入 acceptance estimator","修复 AV 未获得置信输入。","单 H100 Qwen3-8B XPress K15、greedy；修复后 c1/c8 仍约慢8%，c32 起吞吐超过 AV off。"),
      pr(core,62784,"已合并","无请求消费候选时跳过 drafting","所有 DP rank 都无需草稿时令 K=0。","EAGLE/MTP 仍同步草稿 KV；DFlash 保留 context KV 投影。并非完全回到 AR。"),
      pr(core,67291,"已合并","context-KV-only P 取消草稿 builder","P/D prefill 不使用草稿 attention 时不构造其 metadata/workspace。","保留 D 侧读取的 KV 布局；P 侧释放的 workspace 可转为 KV 容量。"),
      pr(ascend,22485,"已合并","移除 DSpark 无消费者的 HC buffer","按实际状态所有权而非通用 use_eagle 判定分配。","避免未使用 buffer 及 copy；自动 KV sizing 下容量可转化为 KV，不能只看总 HBM。"),
      {kind:"pr",title:"SGLang #50966 · steps=0 原地提交",href:"https://github.com/sgl-project/sglang/pull/50966",status:"开放",summary:"使单 token KDA verify 避免重复读取及 fold 状态。",detail:"作者 GLM-5.3-Flash NVFP4 TP4 B300 测得 steps=0 比同 batch AR 慢7–16%；提案仍保留卷积回滚等必要状态处理。"}
    ]
  }
];
