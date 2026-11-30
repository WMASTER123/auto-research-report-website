# SpecDec 专题剖析：研究问题候选（2026-11-30）

这是下一阶段内容研究入口，不是已确认的 Research Gap 或已验收的网页正文。不固定问题数，不按论文数量凑卡。候选应能明确指出真实场景、当前强基线与剩余可检验机制；若当前上游已解决，合并或删除候选。

## 证据入口

- 本站 [综述资产](survey.json) 与 [四期社区报告](weekly/)；社区报告中的 PR 状态、数字沿用其历史核查口径，不视为今日重新验收。
- [SpecDec survey 原始证据](https://github.com/sad-and-bad1231/specdec-survey/blob/5ed1387562ac3aa16a9ede5b13f3d555ba5a05e8/research/primary-source-evidence.md)、[Awesome Decoding](https://github.com/sad-and-bad1231/awesome-LLM-inference-systems/blob/1d0890f2302c0fc4f6506edfdfa205b5f29c5b48/topics/decoding-acceleration.md)。研究者工作资产，仅用于后续查证，最终公开卡片应直接引用一手来源。
- vLLM main 阅读快照 [24bf1ef](https://github.com/vllm-project/vllm/tree/24bf1ef10180c6c773ac67ef722877e0f0b4ab22)；Ascend main [518e373](https://github.com/vllm-project/vllm-ascend/tree/518e373bc375500675e0568eb091495e28eb0ac3)。各自独立快照，不是经过运行验证的版本对。
- [Dynamic SD](https://github.com/vllm-project/vllm/blob/24bf1ef10180c6c773ac67ef722877e0f0b4ab22/docs/features/speculative_decoding/dynamic_speculative_decoding.md)、[Adaptive Verification](https://github.com/vllm-project/vllm/blob/24bf1ef10180c6c773ac67ef722877e0f0b4ab22/docs/features/speculative_decoding/adaptive_verification.md)、[Ascend SpecDec guide](https://github.com/vllm-project/vllm-ascend/blob/518e373bc375500675e0568eb091495e28eb0ac3/docs/source/user_guide/feature_guide/speculative_decoding.md)。
- 组内 MOD 当前仅登记 DiffSpec；VSpec、HybridSpec、StateAxis、GDN Optimizations 等是后续源仓核查候选，不直接改变 MOD 登记或推断支持状态。

## P1. 动态投机预算：逻辑少算了，物理上也少算了吗？

- 痛点：不同请求接受概率、上下文及剩余长度不同；高负载下验证额外行与正常 token 争用资源。逻辑 K 减少不保证实际 draft query、图 padding 或验证工作减少，后端 plan 可能在某个 K 离散切换。
- 已有工作：[Adaptive Verification](https://github.com/vllm-project/vllm/blob/24bf1ef10180c6c773ac67ef722877e0f0b4ab22/docs/features/speculative_decoding/adaptive_verification.md) 已做逐请求 survival probability 排序和 startup 成本曲线预算；Dynamic SD 已提供批大小到 K（含零）的映射。论文 [EVICT](https://aclanthology.org/2026.findings-emnlp.380/)、[ForeSpark](https://arxiv.org/abs/2611.13442v2)、[HybridSpec](https://arxiv.org/abs/2611.04055v1)。PR [vLLM #66612](https://github.com/vllm-project/vllm/pull/66612)、[#68129](https://github.com/vllm-project/vllm/pull/68129)、[#63421](https://github.com/vllm-project/vllm/pull/63421)、[Ascend #20242](https://github.com/vllm-project/vllm-ascend/pull/20242)。
- 剩余候选：不同 backend、graph bucket、上下文及 expert routing 下，是否仍存在足够大的物理形状成本预测误差？能否联合减少实际 draft/verify 行、避免慢路径，而非重复发明 K 控制器？
- 判别：固定候选轨迹、同一后端枚举 K/形状，对照最佳静态 K、已有 DSD、AV 和离线先知（含转换成本）；测逻辑/实际行、图命中、关键路径及 SLO goodput。若现有方案已逼近先知，不立题。

## P2. Hybrid 模型的合法状态提交与回滚，能否退出关键路径？

- 痛点：Attention 的未接受 KV 可从有效前缀中排除；GDN/SSM 等递推状态必须恢复到接受边界。混合架构、ragged batch、异步更新使提交时机与数据依赖复杂化。
- 已有工作：[ReplaySSM](https://arxiv.org/abs/2610.13778v1)、[BatchSpec](https://aclanthology.org/2026.findings-emnlp.498/)、[HybridSpec](https://arxiv.org/abs/2611.04055v1)；RecoverSSM 系列 [vLLM #58863](https://github.com/vllm-project/vllm/pull/58863)、[#66595](https://github.com/vllm-project/vllm/pull/66595)、[Ascend #20485](https://github.com/vllm-project/vllm-ascend/pull/20485)、[#21430](https://github.com/vllm-project/vllm-ascend/pull/21430)。
- 剩余候选：在已有状态恢复机制下，提交、replay 与下一轮 metadata/forward 是否仍有不必要的依赖或材料化开销？比较不同接受长度、状态布局、请求离开与 cache 边界。
- 判别：先证明正确性（逐步状态/输出 oracle、拒绝、全接受、抢占），再对照 snapshot、已有 RecoverSSM 及延迟提交版本，定位真实关键路径，不能把历史实现缺陷直接当创新。

## P3. 草稿阶段的有效工作：昂贵候选究竟贡献了多少输出？

- 痛点：更长、更强的候选可能提高接受长度，却增加模型权重驻留、逐步预测、logit/Markov 计算与通信；局部草稿提速不保证整体提速。
- 已有工作：[EAGLE-3](https://proceedings.neurips.cc/paper_files/paper/2025/hash/c7b5a35ea98b62512a869c19ea7b03cb-Abstract-Conference.html)、[DFlash](https://arxiv.org/abs/2602.06036v2)、[DSpark](https://arxiv.org/abs/2607.05147v1)、[Weights That Stay](https://arxiv.org/abs/2611.00506v1)；[vLLM #65985](https://github.com/vllm-project/vllm/pull/65985)、[#68701](https://github.com/vllm-project/vllm/pull/68701)、[#64442](https://github.com/vllm-project/vllm/pull/64442)。
- 剩余候选：在已融合/持久化的草稿路径中，是否还有不可忽略的串行精化、权重读取或跨 rank 协同损失？草稿能力与实际接受输出成本是否存在更好的 Pareto 前沿？
- 判别：同 target、相同验证规则、同等质量与资源预算，分别固定草稿轨迹和端到端运行，先测 draft 关键路径占比和 Amdahl 上界；低占比则停止。不要把训练新 drafter 作为默认解法。

## P4. 长上下文与 Agent：草稿需要多少历史？检索与缓存如何共存？

- 痛点：长历史令草稿 KV、访存与检索状态变重；代码、工具调用、多轮 Agent 的重复结构可能更适合轻量检索，但长上下文接受率和缓存价值随任务变化。
- 已有工作：[MagicDec](https://proceedings.iclr.cc/paper_files/paper/2025/hash/13f972adf12bdf886583d48cd528002f-Abstract-Conference.html)、[LongSpec](https://aclanthology.org/2026.acl-long.83/)、[REST](https://arxiv.org/abs/2311.08252)、[vLLM #63245](https://github.com/vllm-project/vllm/pull/63245)、[#64109](https://github.com/vllm-project/vllm/pull/64109)、[#61589](https://github.com/vllm-project/vllm/pull/61589)。本站 MOD 已登记 DiffSpec 与 lookahead APC 组合问题。
- 剩余候选：在相同 target 完整历史下，草稿历史长度、检索来源、APC/KV 预算如何影响有效输出成本？检索与 APC 是互补还是重复占用资源？这不是简单缩短草稿窗口。
- 判别：区分接受率变化、历史投影工作、cache capacity 与 TTFT；按短/长上下文和重复度分层，对照固定窗口、动态窗口、检索、APC 单独与组合。用真实多轮轨迹检验，不把合成重复率当普遍结果。

## P5. 投机与多卡 MoE：验证增量如何放大专家负载与同步？

- 痛点：候选行放大专家计算、all-to-all 与 padding；逐 rank 独立选择 K 可能破坏 collective 一致性。验证长度与专家分布都影响实际成本。
- 已有工作：[HybridSpec](https://arxiv.org/abs/2611.04055v1)、[EVICT](https://aclanthology.org/2026.findings-emnlp.380/)、[vLLM #62769](https://github.com/vllm-project/vllm/pull/62769)、[Ascend #20242](https://github.com/vllm-project/vllm-ascend/pull/20242)、[#22200](https://github.com/vllm-project/vllm-ascend/pull/22200)。上游 DSD 文档明确 MoE DP 的同步风险与静态回退。
- 剩余候选：合法的跨 rank 共同预算下，是否还能减少投机导致的专家热点、无效 dispatch 与慢 rank 等待？与 P1 区分：本题重点是跨 rank 专家与通信，不是通用形状成本。
- 判别：固定真实路由轨迹、通信契约与图模式，对照屏蔽 padding、静态 K、现有协调预算；测真实/填充行、专家负载、最慢 rank、通信和 end-to-end goodput。若只剩普通 MoE 负载均衡问题，移交其他专题。

## P6. 验证策略的正确性：动态筛选是否改变了目标分布？

- 痛点：贪心一致性不等于随机采样分布保持；选择候选、调整验证长度、候选树或 block verifier 可能改变实际提议分布。
- 已有工作：[Leviathan](https://proceedings.mlr.press/v202/leviathan23a.html)、[Block Verification](https://arxiv.org/abs/2403.10444v3)、[SpecInfer](https://arxiv.org/abs/2305.09781v4)、[DSpark](https://arxiv.org/abs/2607.05147v1)、[ForeSpark](https://arxiv.org/abs/2611.13442v2)。当前 vLLM 已区分 standard/block/synthetic/有损 FLy 以及 greedy/probabilistic draft 模式。
- 剩余候选：特定动态筛选与随机验证组合的实际 proposal law 是否仍满足已有证明？若发现可复现偏差，能否在不牺牲主要收益的情况下修正？
- 判别：优先小词表概率枚举、条件分布与实际 sampler 源码；再用统计检验和边界场景。先检查理论与已有实现，未发现偏差不宣称新问题。该题也可作为全专题正确性证据标准，而非独立立题。

## P7. 执行链与 Serving 收益：异步和融合是否消除了真实等待？

- 痛点：draft/verify 之间仍可能存在 D2H、同步、采样、metadata 构造与图回退；局部 kernel 更快未必改变整体步耗时。
- 已有工作：[vLLM #68782](https://github.com/vllm-project/vllm/pull/68782)、[Ascend #20254](https://github.com/vllm-project/vllm-ascend/pull/20254)、[#21191](https://github.com/vllm-project/vllm-ascend/pull/21191)、[#22156](https://github.com/vllm-project/vllm-ascend/pull/22156)。已有设备长度、图内采样、持久 buffer 和异步准备，不能默认仍有旧 host 等待。
- 剩余候选：固定正确性、候选与状态协议后，现有实现剩余哪些暴露在关键路径的阶段依赖？若只是 P2 状态提交或 P1 shape fallback 导致，归入相应问题；只保留通用跨阶段残余。
- 判别：同一模型、后端、graph mode，逐阶段 trace 与干预，验证有效输出吞吐/ITL；区别 host 提交时间和设备执行时间，不以 isolated microbenchmark 代替 serving。

## 下一轮筛选

优先核查 P1/P2/P4/P5（问题机制与现有社区证据较明确）；P3/P7 必须先确定真实关键路径，P6 先完成正确性与先行工作审查。最终分组可合并 P1/P7 或 P1/P5 的交叉部分，但保持成本、状态、跨 rank 语义与采样正确性边界。下一轮逐一核查论文原文、最新 PR status/diff、官方实现及组织 MOD；再决定公开专题剖析结构与卡片。不在本轮删除综述/历史报告，不改变公共 MOD schema。
