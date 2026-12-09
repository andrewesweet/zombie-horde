------------------------- MODULE ScreensTrace -------------------------
EXTENDS Screens, Sequences, ScreensTraceData
VARIABLES trace, position, actualTick
allVars == <<vars, trace, position, actualTick>>
TraceInit == /\ Init /\ trace \in 1..Len(Traces)
             /\ position = 1 /\ actualTick = 0
TraceNext == IF position > Len(Traces[trace])
             THEN UNCHANGED allVars
             ELSE LET event == Traces[trace][position]
                  IN /\ screen = event.from
                     /\ (IF screen = "play" THEN event.tick >= actualTick ELSE event.tick = actualTick)
                     /\ Next /\ screen' = event.to /\ screen' # screen
                     /\ (IF event.cause = "tick" THEN action' = "finish"
                         ELSE action' \in {"start", "pause", "hide", "resume", "choose", "again", "new"})
                     /\ actualTick' = event.tick
                     /\ position' = position + 1 /\ UNCHANGED trace
TraceSpec == TraceInit /\ [][TraceNext]_allVars
=============================================================================
