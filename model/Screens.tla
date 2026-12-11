---------------------------- MODULE Screens ----------------------------
EXTENDS Naturals
VARIABLES screen, seed, tick, held, previous, action
vars == <<screen, seed, tick, held, previous, action>>
Snapshot == [screen |-> screen, seed |-> seed, tick |-> tick, held |-> held]
Init == /\ screen = "title" /\ seed \in 0..1 /\ tick = 0 /\ held = FALSE
        /\ previous = Snapshot /\ action = "init"
Start == /\ screen = "title" /\ screen' = "play" /\ action' = "start"
         /\ UNCHANGED <<seed, tick, held>> /\ previous' = Snapshot
Hold == /\ screen = "play" /\ ~held /\ held' = TRUE /\ action' = "hold"
        /\ UNCHANGED <<screen, seed, tick>> /\ previous' = Snapshot
Release == /\ held /\ held' = FALSE /\ action' = "release"
           /\ UNCHANGED <<screen, seed, tick>> /\ previous' = Snapshot
Tick == /\ screen = "play" /\ tick < 2 /\ tick' = tick + 1
        /\ action' = "tick" /\ UNCHANGED <<screen, seed, held>> /\ previous' = Snapshot
Pause == /\ screen = "play" /\ screen' = "pause" /\ held' = FALSE
         /\ action' = "pause" /\ UNCHANGED <<seed, tick>> /\ previous' = Snapshot
Hide == /\ screen' = IF screen = "play" THEN "pause" ELSE screen
        /\ held' = FALSE /\ action' = "hide" /\ UNCHANGED <<seed, tick>> /\ previous' = Snapshot
Resume == /\ screen = "pause" /\ screen' = "play" /\ action' = "resume"
          /\ UNCHANGED <<seed, tick, held>> /\ previous' = Snapshot
Finish == /\ screen = "play" /\ screen' \in {"pick", "end"}
          /\ action' = "finish" /\ tick' = (IF tick < 2 THEN tick + 1 ELSE tick)
          /\ UNCHANGED <<seed, held>> /\ previous' = Snapshot
Choose == /\ screen \in {"pick", "road"} /\ screen' = IF screen = "pick" THEN "road" ELSE "play"
          /\ action' = "choose" /\ UNCHANGED <<seed, tick, held>> /\ previous' = Snapshot
Again == /\ screen = "end" /\ screen' = "play" /\ seed' = seed
         /\ held' = FALSE /\ action' = "again" /\ UNCHANGED tick /\ previous' = Snapshot
NewRoad == /\ screen = "end" /\ screen' = "play" /\ seed' \in 0..1
           /\ held' = FALSE /\ action' = "new" /\ UNCHANGED tick /\ previous' = Snapshot
Next == Start \/ Hold \/ Release \/ Tick \/ Pause \/ Hide \/ Resume \/ Finish \/ Choose \/ Again \/ NewRoad
Spec == Init /\ [][Next]_vars
TypeOK == /\ screen \in {"title", "play", "pause", "pick", "road", "end"}
          /\ seed \in 0..1 /\ tick \in 0..2 /\ held \in BOOLEAN
PauseOnlyInPlay == action = "pause" => previous.screen = "play"
HideStopsOnlyPlay == action = "hide" => screen = IF previous.screen = "play" THEN "pause" ELSE previous.screen
StillDoesNotAdvance == previous.screen # "play" => tick = previous.tick
SameRoadKeepsSeed == action = "again" => seed = previous.seed
PauseReleasesSteering == action \in {"pause", "hide"} => held = FALSE
RestartReleasesSteering == action \in {"again", "new"} => held = FALSE
=============================================================================
