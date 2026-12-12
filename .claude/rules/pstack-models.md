# pstack model configuration

# budget: small (medium)

A value `<model> <effort>` runs through Claude Code's `Agent` tool. A value
`<provider>:<model> <effort>` runs through T3's `delegate_task`, with the provider
as `target.providerInstanceId`. Its effort goes in `target.options`, as
`reasoningEffort` for codex and as `variant` for opencode. GLM and DeepSeek have no
medium effort, so this budget gives them high. Without `delegate_task`, run that
role on the session model and say so.

feature, refactoring: codex:gpt-6.2-sol medium
bug-fix: opus medium
perf-issue: opus medium
hillclimb: codex:gpt-6.2-sol medium
judgment and prose: opus medium
hardest tasks: fable medium
how explorer: opencode:opencode-go/deepseek-v4.1-flash high
how explainer: opus medium
why investigators: opencode:opencode-go/deepseek-v4.1-flash high
why synthesizer: opus medium
reflect tooling: opencode:opencode-go/glm-5.3 high
reflect judgment, divergent, synthesizer: opus medium
arena runners: fable medium, codex:gpt-6.3-astra medium, opencode:opencode-go/glm-5.3 high
arena cross-judge pool: codex:gpt-6.3-astra medium, opencode:opencode-go/glm-5.3 high, opus medium
swarm workers: codex:gpt-6.2-sol medium
architect runners: fable medium, codex:gpt-6.3-astra medium
interrogate reviewers: fable medium, codex:gpt-6.3-astra medium, opencode:opencode-go/glm-5.3 high, opencode:opencode-go/deepseek-v4.1-flash high
