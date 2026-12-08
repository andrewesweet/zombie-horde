------------------------------ MODULE CoreLoop ------------------------------
(* One run of Zombie Horde as phases and events. No positions or timing.   *)
(* The game core has one function per action below, under the same name.   *)
EXTENDS Naturals

CONSTANTS
    Last,       \* sections in a run
    Cap,        \* most soldiers in the squad
    Start,      \* soldiers when the run begins
    MaxScore    \* bound on the score, so that the state space is finite

VARIABLES phase, section, squad, score

vars == <<phase, section, squad, score>>

BossSections == {3, 6, Last}
Fighting == phase \in {"section", "boss"}
Ended == phase \in {"over", "win"}

Init ==
    /\ phase = "title"
    /\ section = 0
    /\ squad = Start
    /\ score = 0

(* The run starts, or the chosen road is driven. *)
Enter ==
    /\ phase \in {"title", "road"}
    /\ phase' = "section"
    /\ section' = section + 1
    /\ UNCHANGED <<squad, score>>

(* Anything that happens in a fight: hits, gates, deals, kills. *)
Fight ==
    /\ Fighting
    /\ squad' \in 0..Cap
    /\ score' \in score..MaxScore
    /\ phase' = IF squad' = 0 THEN "over" ELSE phase
    /\ UNCHANGED section

(* The squad survives a section or beats its boss. *)
Clear ==
    /\ Fighting
    /\ phase' = IF phase = "section" /\ section \in BossSections THEN "boss"
                ELSE IF section = Last THEN "win" ELSE "pick"
    /\ squad' \in squad..Cap
    /\ score' \in score..MaxScore
    /\ UNCHANGED section

(* The player takes a perk, which may add soldiers. *)
Perk ==
    /\ phase = "pick"
    /\ phase' = "road"
    /\ squad' \in squad..Cap
    /\ UNCHANGED <<section, score>>

Next == Enter \/ Fight \/ Clear \/ Perk

(* Fight needs no fairness: a run ends because every phase is left. *)
Spec == Init /\ [][Next]_vars /\ WF_vars(Enter) /\ WF_vars(Clear) /\ WF_vars(Perk)

-----------------------------------------------------------------------------
(* Rules *)

TypeOK ==
    /\ phase \in {"title", "section", "boss", "pick", "road", "over", "win"}
    /\ section \in 0..Last
    /\ score \in 0..MaxScore

SquadWithinCap == squad \in 0..Cap

OverExactlyWhenWiped == (phase = "over") <=> (squad = 0)

BossOnlyAfterBossSections == phase = "boss" => section \in {3, 6, Last}

BossAfterEveryBossSection ==
    [][phase = "section" /\ phase' \in {"pick", "win"} => section \notin {3, 6, Last}]_vars

PicksOnlyBetweenSections == phase \in {"pick", "road"} => section \in 1..(Last - 1)

WinOnlyAfterLastBoss ==
    [][phase /= "win" /\ phase' = "win" => phase = "boss" /\ section = Last]_vars

ScoreNeverFalls == [][score' >= score]_vars

(* The approved order, written out apart from the actions above. *)
SectionsOneAtATime ==
    [][section' = IF phase \in {"title", "road"} /\ phase' = "section"
                  THEN section + 1 ELSE section]_vars

MayFollow ==
    CASE phase \in {"title", "road"} -> {"section"}
      [] phase = "section" ->
             {"over", IF section \in {3, 6, Last} THEN "boss" ELSE "pick"}
      [] phase = "boss" -> {"over", IF section = Last THEN "win" ELSE "pick"}
      [] phase = "pick" -> {"road"}
      [] OTHER -> {}

PhasesInOrder == [][phase' /= phase => phase' \in MayFollow]_vars

EveryRunEnds == <>[]Ended

=============================================================================
