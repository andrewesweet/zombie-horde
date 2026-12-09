# Genre research

This research, read on 7 December 2026, led to the design of the game. It asked how
games like Z Route: Redemption build their horde missions, and what it would take to
make such a mission the whole game.

## Conclusion

The missions in these games are 20 to 55 second portrait shooters. The player only
steers left and right, and power gained outside the run mostly decides the result.
To make the mission the whole game, move that decision inside the run. Give gates a
real cost, put threats in the lanes, let the player assemble a build, and make
failure fast and easy to read.

The research found no well-reviewed game that does this with a squad and gates, and
players keep asking for one.

## How the original missions work

- Z Route, Last Z and Last War share one template. A squad fires by itself up a road
  through numbered gates, barrels, crates and a horde. Dragging left or right is the
  only continuous input [V1], [V4], [V5].
- Every object feeds one number, the squad's firepower. Shooting a gate raises its
  number. In the footage a gate went from −2 to +4 within 2 seconds [V1].
- The mission brings players in, and then the game changes. In one tutorial
  playthrough, missions took 63% of the first 5 minutes and 37% of the next 11.5.
  The 12 missions lasted 20 to 55 seconds, with a median of 34 [V1]. A trade analysis
  reports the same pattern for Last War: over 60% shooter in the first 4 to 5 minutes
  [A1].
- Before each battle the game compares the squad's power with the enemy's. The margin
  fell from 2.70 times at stage 2 to 2.08 at stage 4, 1.16 at stage 7, 1.13 at
  stage 9 and 0.93 at stage 54 [V1], [V3]. Below even, a message says to come back
  stronger, and its first suggestion is the paid hero draw.
- Last War's weekly event gives every player the same troops, so skill decides its
  leaderboard [A9]. It was the one skill-first variant found in these games.
- The UK advertising regulator has ruled that adverts showing such side modes
  misrepresented other games [R1], [R2], [R3].

## What players say

The research read 804 Google Play reviews of Z Route, the 500 most helpful App Store
reviews for each of five games, and public forum threads. In short:

- They like steering troops through gates that need a little thought, and feeling
  overpowered.
- They complain that the mission is a small part of the game, that early levels play
  themselves, and that later ones block them until they pay or wait. By a keyword
  count, about 106 of the 804 Play reviews and 103 of 500 App Store reviews of Z Route
  said it is not like its adverts.
- They also find faithful copies of the adverts dull and too easy [D2].
- They ask for a real reason to choose the "bad" gate, for pickups that combine, for
  enemies that fire back, for large bosses and for random layouts [D2], [S4].

## Design principles and where the game uses them

| Principle                                                    | Example from another game                              | In this game                                       |
| ------------------------------------------------------------ | ------------------------------------------------------ | -------------------------------------------------- |
| 1. No gate has an obvious right answer                       | Slay the Spire's team watches pick rates [C10]         | Gates give soldiers, fire rate, damage or piercing |
| 2. The strongest gates cost something now for a payoff later | Hades' chaos gates [C21], Archero's devil deal [C3]    | Deals cost a share of the squad                    |
| 3. The lane is part of the decision                          | Archero's choice to move or shoot [C3]                 | A threat stands behind the most valuable gate      |
| 4. A few combinations with a visible payoff                  | Vampire Survivors' evolutions [C5]                     | Three named synergies                              |
| 5. Let players break the game, then raise the threat         | Megabonk [C9], Brotato [C4]                            | Threat adapts to half of the squad's strength      |
| 6. Sections are short and dense                              | Brotato's 20 to 90 second waves [C4]                   | Eight sections of 50 seconds                       |
| 7. Show threats before gates                                 | Shoot 'em up design [C12]                              | The road scrolls, so both are visible early        |
| 8. Lasting progress adds options, not power                  | Survivor.io shows the cost of the opposite [C2], [C11] | Nothing carries over                               |
| 9. Give goals beyond survival                                | Sky Force's medals [C14]                               | Score, clean sections and medals                   |
| 10. Readability comes first                                  | Critics of Vampire Survivors' imitators [C22]          | Simple shapes and large gate numbers               |
| 11. Teach one system at a time                               | Hybrid-casual games [C1]                               | Sections 1 to 3 add enemies in steps               |
| 12. Difficulty corrects itself                               | Ball x Pit [C7]                                        | Threat adapts, and a lost run restarts at once     |

The owner chose roguelite runs over fixed stages with medals. Runs give a new build
each time. They give up the precision of a layout that a player can learn.

## How far to trust this

- The mission timeline comes from one playthrough, sampled every 5 seconds. The power
  margins come from five screens.
- The research did not measure how much steering changes a result in those games. The
  claim that outside power mostly decides it is an inference from the power screens
  and the offers.
- The recommendation rests on review scores and player requests. Nobody tested it
  with players.
- The most helpful App Store reviews lean negative. Revenue trackers disagree with
  each other.
- The Hades source was read only through search summaries.
- Forum threads were read through a public archive.

## Sources

V is video, S is a store page, D is a forum thread, P is trade press in Chinese, A is
industry analysis, R is the UK advertising regulator, and C is writing on game
design.

### Video

- [V1] [Z Route: Redemption, walkthrough part 1](https://www.youtube.com/watch?v=jQ3PVlT15FY)
- [V2] [Z Route: Redemption, walkthrough part 2](https://www.youtube.com/watch?v=OyiQ8JV6xCs)
- [V3] [Z Route: Redemption, tips and strategy guide](https://www.youtube.com/watch?v=qMDuT2W_DhY)
- [V4] [Last Z: Survival Shooter, Spec Ops level 8](https://www.youtube.com/watch?v=rLFZcaeZTqg)
- [V5] [Last War: Survival, gate strategy](https://www.youtube.com/watch?v=zDug2atSOCk)
- [V6] [Z Route, tips for beginners](https://www.youtube.com/watch?v=zUM5vr1BkqU)

### Store pages

- [S1] [Z Route: Redemption on the App Store](https://apps.apple.com/us/app/id6762268182)
- [S2] [Z Route: Redemption on Google Play](https://play.google.com/store/apps/details?id=com.zroute.global)
- [S3] [Last War: Survival on the App Store](https://apps.apple.com/us/app/id6448786147)
- [S4] [Real War: Not Fake on the App Store](https://apps.apple.com/us/app/-/id6753818799)

### Forum threads

- [D1] [Are there any actual number-gate-runner games?](https://reddit.com/r/TooAfraidToAsk/comments/1s2covd/are_there_any_actual_numbergaterunner_games/)
- [D2] [A developer rebuilds a deceptive mobile advert](https://reddit.com/r/Unity3D/comments/1hgb03w/constantly_see_a_deceptive_mobile_ad_promoting_an/)
- [D3] [Why do mobile game developers falsely advertise?](https://reddit.com/r/gamedev/comments/1unjggn/why_do_mobile_game_developers_falsely_advertise/)
- [D4] [Does anyone recommend an actual game like this?](https://reddit.com/r/LastWarMobileGame/comments/1poknvi/does_anyone_recommend_an_actual_game_like_this/)
- [D5] [How Last War hooked a player](https://reddit.com/r/LastWarMobileGame/comments/1rj9pqt/how_last_war_hooked_me_and_why_i_finally/)
- [D6] [Frontline Breakthrough all week](https://reddit.com/r/LastWarMobileGame/comments/1sqboc2/frontline_breakthrough_all_week/)
- [D7] [A request for games worth playing](https://reddit.com/r/AndroidGaming/comments/1t3nyve/)
- [D8] [Games which actually play like the fake mobile ads](https://boards.straightdope.com/t/games-which-actually-play-like-the-fake-mobile-ads/1003054)

### Trade press and industry analysis

- [P1] [Huxiu on another zombie number-gate strategy game](https://m.huxiu.com/article/4904832.html)
- [P2] [Baijing on the third place among number-gate strategy games](https://www.baijing.cn/article/56562)
- [P3] [NetEase News on monthly revenue](https://c.m.163.com/news/a/L5DM3K580553OKLX.html)
- [A1] [Naavik: Why Last War is winning the 4X game](https://naavik.co/digest/how-last-war-is-winning-the-4x-game/)
- [A2] [PocketGamer.biz: Last War's user acquisition strategy](https://www.pocketgamer.biz/game-analysis-exploring-rivergames-last-war-ua-scaling-strategy/)
- [A3] [The rise of sophisticated onboarding](https://lancaric.substack.com/p/the-rise-of-sophisticated-onboarding)
- [A5] [PocketGamer.biz: Last War surpasses $2bn](https://www.pocketgamer.biz/last-war-survival-surpasses-2bn-after-record-player-spending-in-early-2025/)
- [A6] [PocketGamer.biz: Age of Empires gets the Last War treatment](https://www.pocketgamer.biz/tencent-gives-age-of-empires-the-last-war-treatment-on-mobile/)
- [A8] [Game8: Last War guide, in Japanese](https://game8.jp/lastwar-survival/599411)
- [A9] [Packsify: Frontline Breakthrough guide](https://www.packsify.com/blogs/last-war-frontline-breakthrough-guide)
- [A10] [36Kr on strategy games that adopted the same adverts](https://www.36kr.com/p/2964699418956038)

### UK Advertising Standards Authority

- [R1] [Ruling on Kingshot](https://www.asa.org.uk/rulings/century-games-pte-ltd.html)
- [R2] [Ruling on Evony](https://www.asa.org.uk/rulings/top-games-inc-a23-1213924-top-games-inc.html)
- [R3] [Ruling on Top War](https://www.asa.org.uk/rulings/rivergame-ltd-g22-1166092-rivergame-ltd.html)
- [R4] [Advice on misleading gameplay in adverts](https://www.asa.org.uk/news/don-t-hate-the-player-hate-the-game-play-misleading-gameplay-in-videogame-ads.html)

### Game design

- [C1] [The evolution of hybrid-casual](https://naavik.co/deep-dives/evolution-of-hybridcasual-deepdive/)
- [C2] [Survivor.io: in Archero's footsteps](https://naavik.co/deep-dives/survivorio-archeros-footsteps/)
- [C3] [How Archero shot to the top](https://www.deconstructoroffun.com/blog/2019/8/9/why-archero-banked-25m-but-leaves-25m-hanging-hlx9n)
- [C4] [Brotato, have you played?](https://adrianhon.substack.com/p/brotato)
- [C5] [The secret sauce of Vampire Survivors](https://jboger.substack.com/p/the-secret-sauce-of-vampire-survivors)
- [C6] [Ball x Pit interview](https://www.gamefile.news/p/ball-x-pit-x-interview)
- [C7] [Ball x Pit: my game of the year 2025](https://howtomarketagame.com/2025/12/01/ball-x-pit-my-game-of-the-year-2025/)
- [C8] [How Ball x Pit changed during development](https://www.dexerto.com/gaming/ball-x-pit-creator-reveals-how-the-game-was-almost-something-completely-different-3291825/)
- [C9] [Imbalanced Pleasures? A paper on Megabonk](https://dl.digra.org/index.php/dl/article/download/2981/2965/3024)
- [C10] [How Slay the Spire's developers use data to balance it](https://gamedeveloper.com/design/how-i-slay-the-spire-i-s-devs-use-data-to-balance-their-roguelike-deck-builder)
- [C11] [The fundamentals of game progression](https://gamedeveloper.com/design/the-fundamentals-of-game-progression)
- [C12] [Ikaruga: practicing faith](https://gamedeveloper.com/design/ikaruga-practicing-faith)
- [C13] [DoDonPachi](https://shmups.wiki/library/DoDonPachi)
- [C14] [Sky Force Anniversary review](http://worthplaying.com/article/2017/4/27/reviews/103354-xbox-one-review-sky-force-anniversary/)
- [C15] [Arrow a Row on Steam](https://store.steampowered.com/app/2495980/) and a [review](https://wccftech.com/review/arrow-a-row-review/)
- [C16] [Mob Control on Steam](https://store.steampowered.com/app/2736490/)
- [C17] [Someone actually made one of those fake ad games](https://www.notebookcheck.net/Someone-actually-made-one-of-those-fake-ad-games-and-it-s-pretty-good.1188256.0.html)
- [C18] Steam pages for [Vampire Survivors](https://store.steampowered.com/app/1794680/), [Brotato](https://store.steampowered.com/app/1942280/), [Ball x Pit](https://store.steampowered.com/app/2062430/) and [Megabonk](https://store.steampowered.com/app/3405340/)
- [C19] [FreePlay surpasses 2bn lifetime installs](https://www.pocketgamer.biz/freeplay-surpasses-2bn-lifetime-installs-after-expanding-into-hybridcasual/)
- [C20] [Ball x Pit on Wikipedia](https://en.wikipedia.org/wiki/Ball_x_Pit)
- [C21] [Hades 2 chaos boons guide](https://www.gamespot.com/articles/hades-2-chaos-boons-guide/1100-6523316/)
- [C22] [Vampire Survivors–like on Wikipedia](https://en.wikipedia.org/wiki/Vampire_Survivors%E2%80%93like)
