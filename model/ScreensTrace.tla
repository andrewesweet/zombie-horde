------------------------- MODULE ScreensTrace -------------------------
EXTENDS Screens, Sequences, ScreensTraceData
VARIABLES trace, position, actualTick, actualSeed, requested
allVars == <<vars, trace, position, actualTick, actualSeed, requested>>
TraceInit == /\ Init /\ trace \in 1..Len(Traces)
             /\ position = 1 /\ actualTick = 0
             /\ actualSeed = Traces[trace][1].seed /\ requested = "none"
\* The model steps that each input or tick may lead to. After a restart request, a
\* press may only lead to the run that was asked for.
Answers(cause) == IF requested # "none"
                  THEN IF cause \in {"down", "keydown"} THEN {requested} ELSE {}
                  ELSE CASE cause = "tick" -> {"finish"}
                         [] cause = "hide" -> {"hide"}
                         [] cause \in {"up", "keyup"} -> {"release"}
                         [] cause \in {"down", "keydown"} -> {"start", "hold", "pause", "resume", "choose"}
                         [] cause = "stress" -> {"start"}
                         [] OTHER -> {}
TraceNext == IF position > Len(Traces[trace])
             THEN requested = "none" /\ UNCHANGED allVars
             ELSE LET event == Traces[trace][position]
                  IN /\ (IF screen = "play" THEN event.tick >= actualTick ELSE event.tick = actualTick)
                     /\ IF event.kind = "restart"
                        THEN /\ screen = "end" /\ requested = "none"
                             /\ requested' = IF event.same THEN "again" ELSE "new"
                             /\ event.seed = actualSeed /\ UNCHANGED <<vars, actualSeed>>
                        ELSE /\ Next /\ held' = event.held /\ requested' = "none"
                             /\ seed' = IF event.seed = actualSeed THEN seed ELSE 1 - seed
                             /\ actualSeed' = event.seed
                             /\ action' \in Answers(event.cause)
                             /\ IF event.kind = "held"
                                THEN screen' = screen /\ held' # held
                                ELSE screen = event.from /\ held = event.fromHeld /\ screen' = event.to /\ screen' # screen
                     /\ actualTick' = event.tick
                     /\ position' = position + 1 /\ UNCHANGED trace
TraceSpec == TraceInit /\ [][TraceNext]_allVars
=============================================================================
