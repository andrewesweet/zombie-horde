------------------------- MODULE ScreensTrace -------------------------
EXTENDS Screens, Sequences, ScreensTraceData
VARIABLES trace, position, actualTick, actualSeed, requested
allVars == <<vars, trace, position, actualTick, actualSeed, requested>>
TraceInit == /\ Init /\ trace \in 1..Len(Traces)
             /\ position = 1 /\ actualTick = 0
             /\ actualSeed = Traces[trace][1].seed /\ requested = "none"
TraceNext == IF position > Len(Traces[trace])
             THEN UNCHANGED allVars
             ELSE LET event == Traces[trace][position]
                  IN /\ (IF screen = "play" THEN event.tick >= actualTick ELSE event.tick = actualTick)
                     /\ IF event.kind = "restart"
                        THEN /\ screen = "end" /\ requested = "none"
                             /\ requested' = IF event.same THEN "again" ELSE "new"
                             /\ event.seed = actualSeed /\ UNCHANGED <<vars, actualSeed>>
                        ELSE IF event.kind = "held"
                        THEN /\ event.seed = actualSeed /\ Next
                             /\ action' = IF event.held THEN "hold" ELSE "release"
                             /\ held' = event.held /\ UNCHANGED <<actualSeed, requested>>
                        ELSE /\ screen = event.from /\ held = event.held
                             /\ Next /\ screen' = event.to /\ screen' # screen
                             /\ held' = event.held
                             /\ seed' = IF event.seed = actualSeed THEN seed ELSE 1 - seed
                             /\ actualSeed' = event.seed
                             /\ (IF event.from = "end" THEN /\ action' = requested /\ requested' = "none"
                                 ELSE /\ requested = "none" /\ requested' = requested
                                      /\ (IF event.cause = "tick" THEN action' = "finish"
                                          ELSE action' \in {"start", "pause", "hide", "resume", "choose"}))
                     /\ actualTick' = event.tick
                     /\ position' = position + 1 /\ UNCHANGED trace
TraceSpec == TraceInit /\ [][TraceNext]_allVars
=============================================================================
