// Canonical cards: a work cited under several problems shares one technical summary.
export type SpecDecEvidence = {
  kind: "paper" | "pr";
  title: string;
  href: string;
  summary: string;
  problem: string;
  method: string;
  outcome: string;
  locator: string;
  status?: "已合并" | "开放" | "已关闭未合并";
};

export const specDecEvidence = {
  "paper:SpecDec++": {
    "kind": "paper",
    "title": "SpecDec++",
    "href": "https://arxiv.org/abs/2405.19715v3",
    "summary": "自适应候选长度与提前停止。",
    "problem": "固定候选长度对易预测与难预测前缀付出相同的草稿计算，继续预测的边际收益可能低于新增前向成本。",
    "method": "把停止草稿生成建模为马尔可夫决策过程，利用候选质量预测决定继续还是交给目标验证。",
    "outcome": "适合逐步草稿的提前停止；理论决策建立在每次 draft/target 前向耗时为常数等假设上。共享批预算、变长 graph 和 MoE 成本需另行建模。",
    "locator": "综述 §6：停止决策与配置选择"
  },
  "paper:Expert Bytes / Best Draft Length": {
    "kind": "paper",
    "title": "Expert Bytes / Best Draft Length",
    "href": "https://arxiv.org/abs/2610.34440v1",
    "summary": "从专家权重字节与内核带宽解释 MoE 最优草稿长度。",
    "problem": "MoE 验证扩大 token 行数时可能访问更多不同专家；最优草稿长度不能只由接受率推导。",
    "method": "将激活专家的去重权重字节、每专家行数与 grouped kernel 有效带宽联系起来，分析草稿长度对权重复用和验证时间的影响。",
    "outcome": "揭示减少请求权重字节不一定加快内核：有效带宽也可能下降。逻辑字节量不是实测 HBM traffic，也不包含跨 rank 通信与排队。",
    "locator": "综述 §7：模型架构与专家权重访问"
  },
  "paper:DSpark": {
    "kind": "paper",
    "title": "DSpark",
    "href": "https://arxiv.org/abs/2607.05147v1",
    "summary": "置信估计与半自回归草稿。",
    "problem": "块并行草稿忽略后续位置对实际前序候选的条件依赖；固定验证全块还可能浪费高并发下的 target 工作。",
    "method": "并行主干产生表示，再以轻量 Markov 顺序头条件化于实际前序 token；自适应验证结合前缀接受估计和实测成本选择预算。",
    "outcome": "兼顾主干并行和候选相关性，但 Markov 头、LM Head 与概率缓存仍有顺序成本。附录 A 给出事后选择候选导致随机采样偏差的反例。",
    "locator": "§§3、5、Appendix A"
  },
  "vllm#63421": {
    "kind": "pr",
    "title": "vLLM #63421 · Triton 化 AV 预算选择",
    "href": "https://github.com/vllm-project/vllm/pull/63421",
    "status": "已合并",
    "summary": "消除服务中的重复编译并降低选择成本。",
    "problem": "AV 预算绑定原先依赖 torch.compile 动态形状，服务中出现重复编译与较高 host/device 选择成本。",
    "method": "将全局前缀候选预算选择替换为 warmup 时 JIT 的单次 Triton kernel，使用相同 top-k 选择规则。",
    "outcome": "H200 作者报告 host 76–90→约15 μs，GPU 85–100→22–30 μs；Qwen3-4B DSpark K7 GSM8K c16 4783→6803 tok/s，与预编译方案6756近似。收益包含消除编译停顿，不能归为纯 kernel 加速。",
    "locator": "PR description · Motivation / Changes / Validation"
  },
  "paper:ForeSpark": {
    "kind": "paper",
    "title": "ForeSpark",
    "href": "https://arxiv.org/abs/2611.13442v2",
    "summary": "联合草稿与验证预算。",
    "problem": "仅在草稿生成后裁剪验证候选，无法追回已支付的并行草稿成本；重载下两阶段争夺计算预算。",
    "method": "在草稿前估计每请求候选生成价值并分配草稿位置；生成后再用更充分的候选信息分配验证预算，以 joint scheduling 减少两侧无效工作。",
    "outcome": "Qwen3-14B、8×H100、DFlash2、ShareGPT 纯解码，同主干联合分配消融最高 1.37× 吞吐（图8a）。需计入估计器和控制开销；低负载不必然获益，greedy 结果不自动证明随机模式的精确性。",
    "locator": "§§4、6、Fig. 8a、Appendix C"
  },
  "paper:EVICT": {
    "kind": "paper",
    "title": "EVICT",
    "href": "https://aclanthology.org/2026.findings-emnlp.380/",
    "summary": "成本感知候选验证。",
    "problem": "MoE 验证较宽候选树时会激活额外专家；最大接受长度未必对应最高有效输出率。",
    "method": "在 EAGLE 类候选树上，以前缀接受概率和预标定的验证长度—时延曲线评估收益，保留祖先闭合的候选子树再执行 target。",
    "outcome": "Qwen3-30B-A3B、A100 80GB、单请求 greedy，EAGLE-3 176.34→EVICT 202.82 tok/s；AR 144.46。长度曲线是平均代价代理，无法独立反映不同专家集合及多 rank 等待；批量结果另有设置。",
    "locator": "§§2–4、Tables 1–2、Appendix C.4"
  },
  "paper:HybridSpec": {
    "kind": "paper",
    "title": "HybridSpec",
    "href": "https://arxiv.org/abs/2611.04055v1",
    "summary": "利用模型架构和早期路由信息决定验证长度。",
    "problem": "GDN+MoE 目标中，宽验证既增加专家权重访问，又需要保存或恢复递推状态，统一固定长度不一定经济。",
    "method": "使用初始 GDN/路由处理预选长度及可能新增位置，用首层路由修正后续验证成本；保留紧凑逐位置递推因子，接受后重建有效状态。",
    "outcome": "Qwen3.6-35B-A3B、A100、SPEED-Bench、greedy、同 DFlash，1.37→1.83× AR；近似轮次 23.0→16.3 ms、每轮输出 4.79→4.57。收益包含预算和恢复，不能直接相加；四客户端实验采用统一验证长度。",
    "locator": "§§3.2–4.4、Tables 1/3、Appendix E.7"
  },
  "vllm#66612": {
    "kind": "pr",
    "title": "vLLM #66612 · 按实际 K 收缩 DFlash 草稿",
    "href": "https://github.com/vllm-project/vllm/pull/66612",
    "status": "开放",
    "summary": "动态 K 减少逻辑长度后，草稿不再总以最大宽度执行。",
    "problem": "Dynamic SD 将逻辑 K 减小后，DFlash/DFlash2 仍按最大 K7 运行草稿 query pass。",
    "method": "新增 opt-in narrow flag，以实际 K+1 行执行草稿，按宽度准备可用执行图。",
    "outcome": "单 H100 Qwen3-8B、MT-Bench greedy、c128：DFlash2 11331→13917 tok/s（+22.8%），最佳静态 K1 为14203；plain DFlash 接受长度1.67→1.62。额外图宽度与质量变化使该功能默认关闭。",
    "locator": "PR description · Motivation / Changes / Validation"
  },
  "vllm#68129": {
    "kind": "pr",
    "title": "vLLM #68129 · 避免验证宽度触发 prefill plan",
    "href": "https://github.com/vllm-project/vllm/pull/68129",
    "status": "已合并",
    "summary": "Step5 SWA 的均匀验证不再受四行阈值限制。",
    "problem": "Step5 PrimTS SWA 的 decode plan 原仅允许均匀 q_len≤4，MTP6 等更长验证落入 prefill plan。",
    "method": "扩大允许的均匀验证 query 长度至配置的 K+1，复用 paged decode 路径并添加回归测试。",
    "outcome": "4×GB300、TP4+EP、FP8 KV、MTP6、random 1024/512，c64 1155→1250 tok/s（+8.2%），c1 62→61。依赖 PrimTS SWA 及均匀布局，非一般 Attention 提速。",
    "locator": "PR description · Motivation / Changes / Validation"
  },
  "vllm-ascend#23808": {
    "kind": "pr",
    "title": "vLLM-Ascend #23808 · MegaTree 动态节点预算",
    "href": "https://github.com/vllm-project/vllm-ascend/pull/23808",
    "status": "开放",
    "summary": "根据并发裁剪祖先闭合的候选树，并匹配图宽度。",
    "problem": "固定 MegaTree 节点预算在并发上升时仍可能让 target 验证过多候选。",
    "method": "MRV2 scheduler 根据运行请求数裁剪祖先闭合的树前缀；async 保留完整 proposal 以便下一轮增宽，均匀批匹配 ACLGraph。",
    "outcome": "提供可配置节点预算及 eager fallback；依赖 #23324，PR 测试栏尚未完成，暂无可核查性能收益。",
    "locator": "PR description · Motivation / Changes / Validation"
  },
  "paper:BatchSpec": {
    "kind": "paper",
    "title": "BatchSpec",
    "href": "https://aclanthology.org/2026.findings-emnlp.498/",
    "summary": "批内不规则状态与 Hybrid 验证。",
    "problem": "矩形、右对齐批处理在各请求接受长度不同后，位置编号、mask 与 KV 可能失去同步，导致错误序列。",
    "method": "EQSPEC 重新对齐序列与缓存以适应不同长度；EXSPEC 将同长度请求分组，降低重新对齐开销。区分状态错误与批相关浮点差异。",
    "outcome": "在论文的 batch-size-one greedy 参考下比较一致性。EQSPEC 需要承担对齐成本，EXSPEC 约束组批；其一致性结果不能直接解释为递推恢复算子或随机采样保证。",
    "locator": "§§2–4、Tables 2/4"
  },
  "paper:Twig": {
    "kind": "paper",
    "title": "Twig",
    "href": "https://arxiv.org/abs/2608.01651v2",
    "summary": "因子化递推状态与树形验证。",
    "problem": "Hybrid Attention 树验证中逐节点递推存在串行依赖，保存每个节点完整矩阵状态也消耗大量内存。",
    "method": "将 gated delta 递推改写为祖先掩码下的三角系统，按值通道分块并行计算，保存紧凑因子并只重建接受路径。",
    "outcome": "作者报告 tree-verify kernel 3.4–7.7×、离线解码最高 4.72× AR（不同层级）。Qwen3.5-9B 相对 FP64 参考，Twig 状态最大 NRMSE 4.42×10⁻⁷；有限精度、树深和资源占用决定适用性。",
    "locator": "综述 §§4–5、§7；Awesome Twig v2 条目"
  },
  "sglang#40001": {
    "kind": "pr",
    "title": "SGLang #40001 · PP 与 Hybrid 状态提交",
    "href": "https://github.com/sgl-project/sglang/pull/40001",
    "status": "已合并",
    "summary": "修复非末级 PP 状态未提交与 microbatch 配对错误。",
    "problem": "PP 的非末级 stage 未提交 KDA/Mamba 接受状态；PP4 的延迟接受结果还可能配错 microbatch 或被覆写 scratch。",
    "method": "各 stage 按回传接受信息提交状态，并将目标 slot 与暂存行关联到对应 microbatch，避免使用另一轮 forward metadata。",
    "outcome": "GB300、GSM8K-200、GLM-5.3-Flash PP2×TP2+MTP，0.745→0.990，AL 3.51→3.39；PP4 从崩溃到0.990。修复的是状态一致性，不是性能提升；准确率检查不等同于分布证明。",
    "locator": "PR description · Motivation / Modifications / Validation"
  },
  "paper:ReplaySSM": {
    "kind": "paper",
    "title": "ReplaySSM",
    "href": "https://arxiv.org/abs/2610.13778v1",
    "summary": "以检查点与记录重建递推状态。",
    "problem": "每个验证位置保存完整递推矩阵会放大中间状态容量和写流量，拒绝后还需恢复接受边界。",
    "method": "保留递推 checkpoint 与近期输入记录，验证不逐位置写完整状态；提交时更新有效记录边界，刷新时只将已接受输入回放入 checkpoint。",
    "outcome": "减少完整快照读写并可延迟部分恢复工作；代价转移为输入日志、回放计算与 checkpoint 刷新。不同递推结构、精度和缓存生命周期需要匹配，不能与 HybridSpec 的因子重建等同。",
    "locator": "§§3–5；综述 §5"
  },
  "vllm#66595": {
    "kind": "pr",
    "title": "vLLM #66595 · 在下一次验证中回放接受 token",
    "href": "https://github.com/vllm-project/vllm/pull/66595",
    "status": "开放",
    "summary": "采样后只记录待提交计数，缓存边界和请求离开时仍完成提交。",
    "problem": "KDA RecoverSSM 每轮采样后立即 flush/commit，限制 replay 与下一次验证的组合。",
    "method": "把上一轮已接受 token 的回放放到下一次 verify；采样后只记录 pending count，缓存块完成、请求退出/抢占时先 fold。",
    "outcome": "GLM-5.3-Flash TP4 MTP5 FP32 KDA state，c128 输出吞吐+5.4%；verify+commit batch1 0.97×，batch8–128 1.03–1.13×。需遵守 APC align、请求生命周期与 checkpoint 边界。",
    "locator": "PR description · Motivation / Changes / Validation"
  },
  "vllm-ascend#23335": {
    "kind": "pr",
    "title": "vLLM-Ascend #23335 · 异步 RecoverSSM 与 CPU 长度同步",
    "href": "https://github.com/vllm-project/vllm-ascend/pull/23335",
    "status": "开放",
    "summary": "侧流提交、ready/done 事件及合并图回放。",
    "problem": "RecoverSSM 的 CPU 长度快照等待及采样后恢复工作阻塞下一阶段；多个恢复组分别发射还产生开销。",
    "method": "登记可直接消费设备长度的 backend/builder，producer/consumer 同步跳过；侧流 Plan/Compact/Commit，ready/done 与所有权 fence，兼容组共享 graph replay，启动前预算 graph 内存。",
    "outcome": "作者冻结 A5 集成、Qwen3.8 W4A8、P4+D4、TP2×DP2/EP4、C192：9440.956→10158.420 tok/s、TPOT17.032→15.712 ms（组合配置）。async/capture 默认关闭，colocated APC 异步不含在内，当前独立主线硬件 CI 待完成。",
    "locator": "PR description · Motivation / Changes / Validation"
  },
  "vllm-ascend#22548": {
    "kind": "pr",
    "title": "vLLM-Ascend #22548 · TileLang RecoverSSM 算子",
    "href": "https://github.com/vllm-project/vllm-ascend/pull/22548",
    "status": "开放",
    "summary": "A3 专用四 token verify、commit 与 PLE compact。",
    "problem": "A3 GDN 恢复的 verify、checkpoint commit 与 PLE 卷积历史 compact 在小宽度场景存在访存和执行开销。",
    "method": "TileLang 四 token verify 批量组织跨步读写及 gate preprocessing，多层 checkpoint commit、PLE compact 保留参考 FP32 递推及 BF16 舍入点。",
    "outcome": "A3 集成版 B16、15 active rows P50 153.00→123.12 μs；32 layouts/1440 paired replays 匹配参考。仅测试指定 head/stride/page 几何及集成精度，独立主线不能直接替换。",
    "locator": "PR description · Motivation / Changes / Validation"
  },
  "paper:Windowed-MTP": {
    "kind": "paper",
    "title": "Windowed-MTP",
    "href": "https://arxiv.org/abs/2607.21535v2",
    "summary": "原生 MTP 的有界历史注意力。",
    "problem": "百万 token 历史下，原生 MTP 的全上下文注意力可能比轻量 Hybrid target 的验证更昂贵。",
    "method": "草稿只读取近期窗口及 attention sink，目标仍使用完整上下文；紧凑环形 KV 进一步回收草稿侧物理存储，而不仅减少注意力读。",
    "outcome": "作者百万上下文、六次草稿前向的成本分解：草稿耗时为目标验证的 61%–102%，连固定管理开销为92%–138%；Qwen-35B 紧凑缓存多容纳一个百万 token 请求。环形缓存实现依赖 Triton 草稿后端，窗口可能影响接受率。",
    "locator": "综述 §§3、5、7：长上下文成本分解"
  },
  "paper:DLite": {
    "kind": "paper",
    "title": "DLite",
    "href": "https://arxiv.org/abs/2610.23787",
    "summary": "从目标特征构造历史无关草稿。",
    "problem": "Agent 长历史不断引入外部观测，传统草稿独立历史 KV 增长且接受率可能下降。",
    "method": "以目标模型局部上下文特征替代独立历史 KV，训练局部并行预测器与轻量顺序头；利用目标已经编码的历史信息预测。",
    "outcome": "Qwen3-4B、H800、AgentLongBench、块7，DFlash/DLite 接受长度1.14/2.51，相对 AR 0.95/2.07×（表3）。结构和训练同时变化；同训练条件的无历史、128/512窗口对照更适合归因历史接口。",
    "locator": "Table 3；综述 §§3、7"
  },
  "paper:AgentSpec": {
    "kind": "paper",
    "title": "AgentSpec",
    "href": "https://aclanthology.org/2026.emnlp-main.585/",
    "summary": "面向 Agent 批处理的结构隔离草稿与动态预算。",
    "problem": "多 Agent 批推理中轨迹片段之间的重复性不同，跨语义段匹配及统一草稿长度可能造成大量无效候选。",
    "method": "按应用工作流语义片段隔离检索缓存，依据 Agent-level redundancy 为各请求分配草稿长度，使共享预算集中到可复用的延续。",
    "outcome": "Qwen3-8B 代码 Agent 消融：仅结构隔离、仅冗余分配、联合机制分别为1.25、1.10、1.30× AR 整体输出率。MiMo-7B USACO 任务 AR/MTP/AgentSpec 约2572/1875/3319 tok/s；指标为整段任务速率，不是 SLO goodput。",
    "locator": "Table 3；综述 §§6–7"
  },
  "paper:AsymSpec": {
    "kind": "paper",
    "title": "AsymSpec",
    "href": "https://aclanthology.org/2026.emnlp-main.2311/",
    "summary": "上下文不对称推测解码。",
    "problem": "Agent 历史长且持续变化，较大验证模型的完整上下文访问昂贵。",
    "method": "小模型保留较完整历史，大模型使用压缩历史，通过 logits 融合和散度感知控制组合两侧预测。",
    "outcome": "通过改变验证侧上下文换取效率；相对于完整上下文原目标，其条件分布和质量契约已发生变化。需以任务质量和输出保真性评价，不能归入保持完整目标的精确采样对比。",
    "locator": "综述 §§4、7–8"
  },
  "paper:REST": {
    "kind": "paper",
    "title": "REST",
    "href": "https://arxiv.org/abs/2311.08252",
    "summary": "从文本匹配与检索生成草稿。",
    "problem": "额外神经草稿的前向及权重驻留可能抵消推测收益，而代码和文本存在可检索的重复延续。",
    "method": "从检索库匹配当前后缀，组织候选延续为 trie，由目标模型验证有效路径，无需神经草稿。",
    "outcome": "单 A6000、HumanEval one-shot greedy，CodeLlama-7B 为11.82 ms/token，对照辅助模型推测15.90；13B 为19.53 对19.39，未获益。扩大检索库可提高进度但增加存储与查询耗时。",
    "locator": "综述 §3：检索式草稿"
  },
  "paper:MagicDec": {
    "kind": "paper",
    "title": "MagicDec",
    "href": "https://proceedings.iclr.cc/paper_files/paper/2025/hash/13f972adf12bdf886583d48cd528002f-Abstract-Conference.html",
    "summary": "使用低成本草稿 KV 支撑长上下文推测。",
    "problem": "长上下文下目标 KV 读取昂贵，但独立草稿若也反复访问完整历史，推测开销会随之增长。",
    "method": "使用稀疏草稿 KV 降低候选生成的历史访问，同时保持完整目标验证；扫描上下文长度和 batch size，分析不同操作区间。",
    "outcome": "Llama-3.1-8B、8×A100、PG-19、greedy，Fig.6 展示较长上下文可使稀疏 KV 自推测重新获得收益。固定生成长度及调优 lookahead 的结果不能直接给出其他设备的并发阈值。",
    "locator": "§§3–5.1、Fig. 6"
  },
  "paper:LongSpec": {
    "kind": "paper",
    "title": "LongSpec",
    "href": "https://aclanthology.org/2026.acl-long.83/",
    "summary": "有界草稿 KV 与位置/验证处理。",
    "problem": "长历史下额外草稿自注意力缓存与候选共享历史验证增加内存访问。",
    "method": "用局部窗口限制草稿自身 KV，利用目标上下文特征；调整位置索引，并将验证中共享历史注意力与局部候选注意力分开。",
    "outcome": "草稿 KV 容量可随窗口而非全部历史增长；仍需目标历史计算并满足候选位置与 mask 语义。性能取决于草稿信息是否足够及目标历史访问成本。",
    "locator": "§3、Appendix C"
  },
  "vllm#63245": {
    "kind": "pr",
    "title": "vLLM #63245 · EAGLE-3 draft-only context window",
    "href": "https://github.com/vllm-project/vllm/pull/63245",
    "status": "开放",
    "summary": "目标保留完整上下文，草稿注意力只看最后 N 个 token。",
    "problem": "EAGLE-3 在长上下文中候选接受长度可能大幅下降，完整草稿历史还增加注意力开销。",
    "method": "增加 draft_context_window，只限制草稿 attention 范围；按 window 拆分 attention group，保留完整 target 上下文和现有 KV 规格。",
    "outcome": "单 A40、Llama-3.1-8B、K3 greedy batch1、每长度6 prompts：32K AL1.06→2.14、16→34 tok/s（window2048）。未默认开启，草稿 KV 仍是 full spec，不能声称等比例节省显存。",
    "locator": "PR description · Motivation / Changes / Validation"
  },
  "vllm#64109": {
    "kind": "pr",
    "title": "vLLM #64109 · DFlash/DSpark 草稿 KV 仅保留必要尾部",
    "href": "https://github.com/vllm-project/vllm/pull/64109",
    "status": "已合并",
    "summary": "按实际消费窗口和 in-flight margin 分配块。",
    "problem": "DFlash/DSpark 草稿的 SWA KV 只在目标尾部使用，但通用 sliding-window manager 为整个 prefill chunk 预留块。",
    "method": "DFlashSlidingWindowManager 按窗口加 in-flight margin 计算尾部块需求及 admission reservation；prefix hit 只要求随后真正消费的草稿块。",
    "outcome": "GB300、Qwen3.8-27B BF16 DSpark K7、window2048，旧实现版本测 KV capacity 1256723→1390712（+10.7%）。24GiB cap 下实测吞吐、抢占、命中率无显著变化；分组/页填充不变，后续 rebase 未重跑 GPU。",
    "locator": "PR description · Motivation / Changes / Validation"
  },
  "vllm#61589": {
    "kind": "pr",
    "title": "vLLM #61589 · Lookahead block hash",
    "href": "https://github.com/vllm-project/vllm/pull/61589",
    "status": "已合并",
    "summary": "缓存身份包含下一个 token，避免 EAGLE/MTP 命中时丢弃最后一块。",
    "problem": "EAGLE/EAGLE3/MTP 的块末草稿 KV 依赖下一 token，旧 prefix hit 必须丢弃最后匹配块以免错复用。",
    "method": "将 lookahead token 纳入 block hash 和 KV event，仅在匹配时复用草稿 KV；多模块 MTP 根据模块数处理 lookahead。",
    "outcome": "GB200 Qwen3.5-2B MTP1、unit544、1367-token prompt 二次请求，命中544→1088，与无 spec 相同；1256 单测通过。仅本地 APC，有 connector 时沿用旧格式；需计入哈希 CPU 成本。",
    "locator": "PR description · Motivation / Changes / Validation"
  },
  "vllm#62769": {
    "kind": "pr",
    "title": "vLLM #62769 · 统一 TP rank 的自适应验证决策",
    "href": "https://github.com/vllm-project/vllm/pull/62769",
    "status": "已合并",
    "summary": "由 rank0 广播预算与逐请求容量。",
    "problem": "DSpark AV 的 host budget 与 device capacities 若来自不同 TP rank 的局部置信度，可能产生不一致 token 布局及 collective hang。",
    "method": "rank0 先广播总 draft budget，裁剪步再广播逐请求 capacities，然后统一构造 cu_num_logits/query_start_loc。",
    "outcome": "修复预算与 request boundary 一致性，包含多 rank 回归；新增协调不是专家负载均衡，广播成本及不同拓扑的性能需要独立评价。",
    "locator": "PR description · Motivation / Changes / Validation"
  },
  "vllm-ascend#20242": {
    "kind": "pr",
    "title": "vLLM-Ascend #20242 · MC2 专家分发屏蔽图 padding",
    "href": "https://github.com/vllm-project/vllm-ascend/pull/20242",
    "status": "已合并",
    "summary": "在图重放前刷新有效行，阻止虚假行制造热点。",
    "problem": "FULL decode graph padding 行使用相同输入，MC2 将其集中路由至同一 rank，成为每层 MoE straggler。",
    "method": "图 replay 前在 runner 刷新 is_padding，MC2 将其与原 SP/DP mask 合并；draft 路径同步维护有效行。",
    "outcome": "48层 Kimi-K3 W4A8、TP16/EP16、DSpark K7，c1 TPOT92.5→83.9ms，c9 108.5→106.1，c16 无 padding 基本不变。慢 rank GMM491→353 μs；AllGather/AllToAll、A2/310P、多节点未验证。",
    "locator": "PR description · Motivation / Changes / Validation"
  },
  "vllm#70191": {
    "kind": "pr",
    "title": "vLLM #70191 · DP 同步后填充 DSpark 验证预算",
    "href": "https://github.com/vllm-project/vllm/pull/70191",
    "status": "开放",
    "summary": "在已选择 FULL graph 的容量内接纳更多既有草稿。",
    "problem": "DP 同步后选择的 FULL graph 容量可能高于 DSpark 预分配验证预算，已有候选被过度裁剪。",
    "method": "在保留原 dispatch graph descriptor 与 DP padded shape 的条件下，对符合要求的 rank 重新填充已调度草稿，受图容量及 sampler 上限约束。",
    "outcome": "两节点各8×H20 的 P/D：DeepSeek-V4.1-Flash-1017 c128 shared-prefix 输出+1.71%、P99 TPOT−16.27%；GLM-5.3-Flash 输出+11.8%、mean TPOT−10.4%。后者 P99 变化在基线波动内；不新增候选，也非通用动态 EP。",
    "locator": "PR description · Motivation / Changes / Validation"
  },
  "vllm#70653": {
    "kind": "pr",
    "title": "vLLM #70653 · DFlash2 跨 TP 候选分数归约",
    "href": "https://github.com/vllm-project/vllm/pull/70653",
    "status": "开放",
    "summary": "在选择候选前聚合条件分数，避免 rank 近似平局分歧。",
    "problem": "DFlash2 候选条件分数的 TP 局部舍入可能改变接近并列的选择，导致不同 rank 的 token 与 KV 位置分歧。",
    "method": "在 gather candidate IDs 后对完整条件分数做一次 TP AllReduce；所有 rank 基于同一 logits 走候选链，概率 verifier 缓存对应行。",
    "outcome": "2×RTX PRO 5000 Blackwell、TP2，448题重放中13个分歧 proposal step、1个 KV split 降为0；greedy 小样本吞吐1116.3→1115.1 tok/s。概率模式需一致使用归约 logits，额外通信不可忽略。",
    "locator": "PR description · Motivation / Changes / Validation"
  },
  "paper:EAGLE-3": {
    "kind": "paper",
    "title": "EAGLE-3",
    "href": "https://proceedings.neurips.cc/paper_files/paper/2025/hash/c7b5a35ea98b62512a869c19ea7b03cb-Abstract-Conference.html",
    "summary": "多层特征融合与训练时测试。",
    "problem": "草稿预测目标下一层特征的约束及训练时真实特征与推理时预测特征的差异，限制 token 对齐。",
    "method": "解除特征预测约束，直接训练 token 预测；融合目标多层特征，并在训练时使用草稿自身中间表示（training-time test）。",
    "outcome": "Llama-3.1-8B-Instruct、MT-Bench，EAGLE-2 每轮平均输出4.05，解除约束5.37，多层融合6.13（原文接受长度）。需要匹配训练数据与目标特征；不等同于消除逐步草稿成本。",
    "locator": "§§3–4；综述 §3 消融"
  },
  "paper:DFlash": {
    "kind": "paper",
    "title": "DFlash",
    "href": "https://arxiv.org/abs/2602.06036v2",
    "summary": "单次草稿主干并行生成候选块。",
    "problem": "自回归草稿每增加一个候选需一次串行主干前向，限制推测深度。",
    "method": "以目标隐藏特征为条件训练块扩散草稿，在共享主干的一次前向中并行预测多个位置，由目标模型验证。",
    "outcome": "减少完整草稿主干的串行调用；候选边缘分布、实际 block 宽度及长上下文 KV 投影仍影响收益。需区分并行块生成与树形验证，保持相应采样契约。",
    "locator": "§§4–5"
  },
  "vllm-ascend#22473": {
    "kind": "pr",
    "title": "vLLM-Ascend #22473 · FA3 路径跳过 CPU 长度同步",
    "href": "https://github.com/vllm-project/vllm-ascend/pull/22473",
    "status": "已合并",
    "summary": "使用设备侧拒绝修正后的长度。",
    "problem": "Step5 MTP 等草稿实际可直接消费设备 sequence lengths，却被仅支持 DSpark 的 fast-path 条件挡住，产生 D2H 和主线程 wait。",
    "method": "检查实际 speculator.attn_groups，只有所有已初始化组均使用 FA3 才同时跳过 token-count snapshot 和事件等待；保留混合组及 PP override。",
    "outcome": "单节点 Step5 decode-only 16K输入/1K输出，draft 至下一 target 的 profile 间隔2.264525→0.057296 ms；120 CPU UT 通过。指标为阶段间空泡，不是整轮 TPOT。",
    "locator": "PR description · Motivation / Changes / Validation"
  },
  "paper:Weights That Stay": {
    "kind": "paper",
    "title": "Weights That Stay",
    "href": "https://arxiv.org/abs/2611.00506v1",
    "summary": "降低草稿精化阶段的权重访问与执行成本。",
    "problem": "半自回归草稿的顺序精化反复执行输出投影，即使主干已并行，权重搬运仍可能处于关键路径。",
    "method": "将反复访问的投影权重分片驻留于片上，在连续预测步骤中复用，并通过融合减少发射及中间读写。",
    "outcome": "融合与权重驻留消融用于区分发射和访存收益；依赖片上容量、投影形状及实际暴露阶段占比。量化改变 proposal 时 verifier 必须使用实际提议概率。",
    "locator": "§§5.4–5.7"
  },
  "vllm#68701": {
    "kind": "pr",
    "title": "vLLM #68701 · Kimi GQA DSpark 专用草稿路径",
    "href": "https://github.com/vllm-project/vllm/pull/68701",
    "status": "已合并",
    "summary": "草稿 751→463 μs，整步 8.39→8.12 ms。",
    "problem": "Kimi-K3.1 GQA SWA DSpark 草稿仍走通用执行路径，而 MLA preview 已有 latency-specialized drafter。",
    "method": "将 Qwen3DSparkModel 接入专用草稿执行器，在 decode_backend=latency_specialized 下复用专用实现。",
    "outcome": "8×B300 TP8+DCP8、K4 batch1，draft751→463 μs（−38%），整步8.39→8.12 ms（−3.2%）；target verify 约7.2ms。局部加速受阶段占比约束，普通配置不变。",
    "locator": "PR description · Motivation / Changes / Validation"
  },
  "vllm-ascend#20254": {
    "kind": "pr",
    "title": "vLLM-Ascend #20254 · 拒绝采样 ACL Graph 回放",
    "href": "https://github.com/vllm-project/vllm-ascend/pull/20254",
    "status": "开放",
    "summary": "固定 launch shape 并将多个采样 kernel 一次回放。",
    "problem": "910B MRV2 rejection sampling 的四个 Triton dispatch 串行触发 host 固定开销，设备执行本身仅约110–170 μs。",
    "method": "将模型固定 launch shapes 编译期常量化，将 block stats、拒绝、resample 与 finalize 捕获至专用 ACL Graph，保留 device RNG。",
    "outcome": "910B TP8 DSpark K5 profile，host1.98→0.53ms；150请求、c6 serving 输出174.95→181.60 tok/s，mean TPOT29.58→28.94ms。未固定逐请求 seed，接受率波动；ITL未明显改善。",
    "locator": "PR description · Motivation / Changes / Validation"
  },
  "vllm-ascend#23657": {
    "kind": "pr",
    "title": "vLLM-Ascend #23657 · DSpark reduced-vocabulary 采样",
    "href": "https://github.com/vllm-project/vllm-ascend/pull/23657",
    "status": "开放",
    "summary": "每个 Markov 步在紧凑词表中采样，最后一次映射至 target 空间。",
    "problem": "DSpark Markov 每步将32K draft vocab 扩为248320 target vocab，反复计算大量 masked logits。",
    "method": "在 reduced vocab 完成概率采样与 logits 缓存，映射选中 token，全部精化结束后一次导出 target-space verifier cache。",
    "outcome": "2×910B3 TP2/DP1/EP BF16 K7、短输入36–37/输出256、T0.7，c4 188.62→204.45 tok/s（+8.39%），c16 474.26→500.82（+5.60%），后者 P95 TPOT略升。16 slots 额外6.84MiB/rank；仅支持严格递增、从0起的映射及部分 sampler。",
    "locator": "PR description · Motivation / Changes / Validation"
  },
  "paper:BanditSpec": {
    "kind": "paper",
    "title": "BanditSpec",
    "href": "https://proceedings.mlr.press/v267/hou25h.html",
    "summary": "在线 bandit 配置选择。",
    "problem": "不同草稿配置的收益随生成任务变化，预先选择固定配置可能无法适应在线输入。",
    "method": "将推测配置作为 bandit 动作，用实际反馈更新 UCBSpec 或 EXP3Spec 的选择策略，无需额外接受率预测头。",
    "outcome": "给出特定奖励模型下相对固定配置的 stopping-time regret 上界；这里的停止时间为推测子程序调用次数，并非不同配置的 wall-clock。需额外计入在线探索、资源及 graph 切换。",
    "locator": "综述 §6：在线配置选择"
  },
  "paper:SmartSpec": {
    "kind": "paper",
    "title": "SmartSpec",
    "href": "https://arxiv.org/abs/2406.14066v1",
    "summary": "面向 Serving goodput 的推测优化。",
    "problem": "低负载投机可以改善单请求延迟，高负载增加验证工作却可能影响服务吞吐和其他请求。",
    "method": "按当前负载估计有效输出速率，选择推测配置并允许回退普通解码，以 serving goodput 为优化目标。",
    "outcome": "将选择目标从单请求接受率转移到服务性能；收益依赖负载预测、模型及引擎实现。K=0 与真正 AR 的成本/容量差异需另行处理。",
    "locator": "综述 §6：共享预算与服务目标"
  },
  "paper:AdaServe": {
    "kind": "paper",
    "title": "AdaServe",
    "href": "https://doi.org/10.1145/3767295.3769315",
    "summary": "面向多 SLO 的推测预算。",
    "problem": "请求有不同 TPOT SLO，统一候选预算可能使紧约束请求错过目标，最大总输出也不等于最大 goodput。",
    "method": "将异构 TPOT 目标纳入推测候选及批预算分配，按满足相应时延目标的请求输出衡量服务收益。",
    "outcome": "Llama-3.1-70B、4×A100、Llama-3.2-1B 草稿、混合 TPOT SLO，作者相对最佳所测基线最高1.9× TPOT 达标 goodput。该口径不含 TTFT 约束，不能与普通吞吐直接比较。",
    "locator": "§6、Figs.8–9"
  },
  "paper:TableTune": {
    "kind": "paper",
    "title": "TableTune",
    "href": "https://arxiv.org/abs/2610.38968",
    "summary": "实测成本表与在线接受反馈。",
    "problem": "人工填写 batch size→K 的动态配置难以覆盖模型和后端成本变化，固定宽度在不同负载可能偏离最优。",
    "method": "在 vLLM 实际 serving step 上测量 batch size × draft length，构造吞吐表，再用线上接受计数纠偏。",
    "outcome": "Awesome 记录：H100 五种草稿中四种达到 best fixed 至少94%吞吐；MoE 固定表可损失18%，校准表最多3%。比较对象为所测固定推测配置，不是无投机 AR，切换资源成本仍需测。",
    "locator": "Awesome：Adaptive / Serving 条目"
  },
  "paper:SPEED-Bench": {
    "kind": "paper",
    "title": "SPEED-Bench",
    "href": "https://proceedings.mlr.press/v306/abramovich26a.html",
    "summary": "统一且多样化的推测解码评测。",
    "problem": "单一任务或随机合成输入的接受率可能掩盖真实生成内容、历史和负载差异。",
    "method": "分别组织语义多样性与吞吐评测任务，扫描上下文长度、批大小和推测配置，提供统一比较入口。",
    "outcome": "适用于建立多任务、多工作点的评测矩阵；指标需配合实际验证行、阶段耗时、设备和采样设置，benchmark 本身不是推测加速算法。",
    "locator": "综述 §7：评价方法"
  },
  "paper:Speculative Decoding: Performance or Illusion?": {
    "kind": "paper",
    "title": "Speculative Decoding: Performance or Illusion?",
    "href": "https://proceedings.mlsys.org/paper_files/paper/2026/hash/554e056fe2b6d9fd27ffcd3367ae1267-Abstract-Conference.html",
    "summary": "审视推测加速评价。",
    "problem": "接受率、局部解码速度和服务吞吐的口径不同，使用不匹配的基线可能夸大实际优化。",
    "method": "从性能评测视角比较推测配置及其基线，关注任务组成、执行设置与真实性能收益的关系。",
    "outcome": "价值是约束实验解释：应比较调优 AR 与调优推测、记录任务和负载，区分算法进度及服务性能。当前资产未提供足以复述的逐项定量实验设置，因此不列统一速度比。",
    "locator": "综述 §§7–8：服务评价"
  },
  "vllm#65175": {
    "kind": "pr",
    "title": "vLLM #65175 · XPress 接入 acceptance estimator",
    "href": "https://github.com/vllm-project/vllm/pull/65175",
    "status": "已合并",
    "summary": "修复 AV 未获得置信输入。",
    "problem": "XPress 未向 AV estimator 写入 logits，预算读取未初始化置信度，几乎只验证第一个候选。",
    "method": "将实际采样所用的分布 logits 接入 acceptance estimator，让预算基于有效估计。",
    "outcome": "单 H100 Qwen3-8B XPress K15、SPEED-Bench greedy，修复后 c1/c8 相比 AV off 仍慢约8%，c32 起更快；c32 off/on 4468/5389 tok/s。体现估计器修复与负载收益边界的区别。",
    "locator": "PR description · Motivation / Changes / Validation"
  },
  "vllm#62784": {
    "kind": "pr",
    "title": "vLLM #62784 · 无请求消费候选时跳过 drafting",
    "href": "https://github.com/vllm-project/vllm/pull/62784",
    "status": "已合并",
    "summary": "所有 DP rank 都无需草稿时令 K=0。",
    "problem": "非末 prefill chunk、即将达到 max_tokens 的请求及 P/D 纯 P 端无法消费本轮生成草稿。",
    "method": "scheduler 判断所有 DP rank 都无需草稿时令 K=0，EAGLE/MTP 保留草稿 prefill KV 同步；DFlash 仅存 context KV，跳过 query pass。",
    "outcome": "单 GB300 Qwen3-8B、64×16K prompt、1 output、chunk512，prefill-only throughput EAGLE3 +1.9%、DFlash +7.3%；chunk2048 较小。KV 同步仍需执行，不能视作普通 AR 路径。",
    "locator": "PR description · Motivation / Changes / Validation"
  },
  "vllm#67291": {
    "kind": "pr",
    "title": "vLLM #67291 · context-KV-only P 取消草稿 builder",
    "href": "https://github.com/vllm-project/vllm/pull/67291",
    "status": "已合并",
    "summary": "P/D prefill 不使用草稿 attention 时不构造其 metadata/workspace。",
    "problem": "context-KV-only P 节点不执行 DFlash draft attention，却仍创建 draft metadata builders 和 FlashInfer workspace。",
    "method": "保留草稿 KV groups 与 kernel-block layout，但不创建其 builder；所有 runner 消费者跳过无 builder group，D 节点不变。",
    "outcome": "GB300 1P1D NIXL、Qwen3-8B DFlash K16、max batched tokens32768，FA target 释放4GiB workspace、KV blocks+1.9%；FlashInfer target 2GiB、+1.0%。保留交接布局；并发长提示一轮出现单条输出差异，重复未复现。",
    "locator": "PR description · Motivation / Changes / Validation"
  },
  "vllm-ascend#22485": {
    "kind": "pr",
    "title": "vLLM-Ascend #22485 · 移除 DSpark 无消费者的 HC buffer",
    "href": "https://github.com/vllm-project/vllm-ascend/pull/22485",
    "status": "已合并",
    "summary": "按实际状态所有权而非通用 use_eagle 判定分配。",
    "problem": "DeepSeek V4.1 以 use_eagle 通用谓词分配 HC buffer，DSpark 实际使用独立辅助特征，导致无用缓存和拷贝。",
    "method": "仅在 V4.1 HC 分配条件排除 DSpark，保留 MTP/EAGLE/DFlash 行为，并让已有无 buffer 路径处理 gather。",
    "outcome": "作者 PD 测试 P HC/rank320MiB→0、自动 KV budget17.06→17.37GiB，D TPOT12.354→12.291ms，P 基本不变。合成请求高接受率，P文本189/192匹配，严格 logprob 等价尚未确认。",
    "locator": "PR description · Motivation / Changes / Validation"
  },
  "sglang#50966": {
    "kind": "pr",
    "title": "SGLang #50966 · steps=0 原地提交",
    "href": "https://github.com/sgl-project/sglang/pull/50966",
    "status": "开放",
    "summary": "使单 token KDA verify 避免重复读取及 fold 状态。",
    "problem": "KDA ReplaySSM 在 adaptive steps=0 时仍写 ring 并 fold，重复读写 FP32 状态，抵消高负载回退价值。",
    "method": "对满足条件的 EAGLE-family 单 token verify 原地更新 temporal，跳过 ring fold，保留 track snapshot 与 conv rollback。",
    "outcome": "B300 GLM-5.3-Flash NVFP4 TP4，batch448 普通 AR22.49ms，steps0 25.99→22.67ms；batch128 12.23→11.64ms（AR11.39）。仅覆盖特定 ReplaySSM 路径，草稿权重/KV 驻留未解决。",
    "locator": "PR description · Motivation / Modifications / Validation"
  }
} satisfies Record<string, SpecDecEvidence>;

export function evidence(id: keyof typeof specDecEvidence): SpecDecEvidence {
  return specDecEvidence[id];
}
