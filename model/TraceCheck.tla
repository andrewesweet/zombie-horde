----------------------------- MODULE TraceCheck -----------------------------
(* Checks logs of real game runs against CoreLoop, one step at a time.     *)
(* TraceData, written by scripts/trace-check.mjs, defines Logs.            *)
EXTENDS CoreLoop, Sequences, TraceData

VARIABLES game, step

(* Every log starts where a run starts. Checked apart, because a log with  *)
(* another first state would otherwise just have no behaviour.             *)
ASSUME
    /\ Len(Logs) > 0
    /\ \A g \in 1..Len(Logs) :
           Logs[g][1] = [action |-> "Init", phase |-> "title", section |-> 0,
                         squad |-> Start, score |-> 0]

TraceInit == Init /\ game \in 1..Len(Logs) /\ step = 1

(* The primed variables are bound from the log first, so that every        *)
(* conjunct of the named action is a check. A step the model does not      *)
(* allow leaves no successor, which TLC reports as a deadlock.             *)
Logged ==
    /\ step < Len(Logs[game])
    /\ step' = step + 1
    /\ UNCHANGED game
    /\ LET entry == Logs[game][step + 1]
       IN  /\ phase' = entry.phase
           /\ section' = entry.section
           /\ squad' = entry.squad
           /\ score' = entry.score
           /\ \/ entry.action = "Enter" /\ Enter
              \/ entry.action = "Fight" /\ Fight
              \/ entry.action = "Clear" /\ Clear
              \/ entry.action = "Perk" /\ Perk

Done == step = Len(Logs[game]) /\ UNCHANGED <<vars, game, step>>

TraceNext == Logged \/ Done
=============================================================================
