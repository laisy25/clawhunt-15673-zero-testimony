# Rules, Evidence and Solution

> **Spoiler warning** — this file contains the complete solution. Do not read it
> before an independent Agent playtest. The browser acceptance test uses the
> solution only to drive the conclusion form; it is a scripted acceptance
> path, not a blind playtest score.

## Premise

“雾港钟表馆”闭馆后的第三个小时，镇馆展品「零点钟」从中央密封展柜中消失。
四名当班人员在馆内：馆长岑罗、修复师闻栖、夜班守卫邵临、实习档案员苏禾。
你是保险调查员。你要确定：

1. **嫌疑人**：谁带走了零点钟？
2. **藏匿地点**：零点钟被带到了哪里？
3. **时间**：展柜在什么时候被打开？
4. **手法**：用什么方式绕过展柜防护？

每个类别有 4 个选项，因此共有 `4 × 4 × 4 × 4 = 256` 个候选答案。

## Evidence (8 items)

| ID | Card | Type | Key content |
| --- | --- | --- | --- |
| `clock` | 停摆的挂钟 | 物证 | 墙钟停在 22:40；机芯记录 22:40 收到“展柜开启”信号后失去电源。 |
| `patrol` | 巡检板 | 记录 | 22:10 最后有效巡检；23:10 发现异常；铅笔注记：保险箱密码 = 最后一次有效巡检时间（24h）。 |
| `access` | 门禁与货梯日志 | 记录 | 20:00 起档案库与钟楼夹层封存；货梯 22:00—23:20 断电；22:10 复制卡 B-07 刷开北门，监控只有苏禾经过。 |
| `case` | 展柜与封条 | 物证 | 电子锁无异常；钥匙孔无新划痕；7-Λ 蜡封被切开又压回。 |
| `key` | 备用钥匙箱 | 物证 | 备用钥匙封蜡完整，20:00 后未再开启。 |
| `roster` | 值班与电话记录 | 记录 | 22:20—22:50 馆长通话；22:30—23:00 守卫在北门；两人 22:40 都不可能在修复台。 |
| `safe` | 保险箱与黄铜印章 | 物证 | 保险箱内有 7-Λ 印章，底座刻修复师工号 R-07；只有修复台使用这种配方。 |
| `bench` | 修复台日志 | 记录 | 22:00—23:00 未断电；封蜡炉恒温；印章槽为空；地柜第二层有新压出的圆形钟盒印。 |

## Safe

- **Code:** `2210`
- **Source:** `patrol` card, “最后一次有效巡检时间 = 22:10” → 24-hour digits `2210`.
- A wrong code clears the buffer and shows an error. There is no attempt limit.
- The safe opens with the correct code and yields the `safe` evidence card. The
  door is animated; the LED turns green.

## Solution

| Category | Answer |
| --- | --- |
| 嫌疑人 | **闻栖 · 修复师** (`conservator`) |
| 藏匿地点 | **修复台** (`workshop`) |
| 时间 | **22:40** (`2240`) |
| 手法 | **伪造封条** (`seal`) |

## Deduction chain

1. **Time.** The wall clock stopped at 22:40 and logged a display-case opening
   signal at that moment. The patrol board independently bounds the event
   between the last valid 22:10 round and the 23:10 discovery.
2. **Stash location.** The archive and clock loft were sealed from 20:00; the
   freight lift was powered down from 22:00—23:20. The remaining stash location
   among the four options is the restoration bench; its cabinet bears a fresh
   round clock-box imprint matching the exhibit.
3. **Method.** The display case's electronic lock logged no badge event, the
   spare-key envelope was intact, and the restoration bench had no power cut.
   The 7-Λ wax seal was cut and pressed back. The method is the forged seal.
4. **Suspect.** The curator and guard have independent alibis at 22:40. The safe
   contains a 7-Λ brass stamp with conservator employee number R-07; only the
   restoration bench uses that wax formula. The archivist's 22:10 north-gate
   badge read is a red herring: no badge event occurred on the display case,
   and she cannot account for the R-07 stamp. The culprit is the conservator.

The order of discovery is not forced. The safe is load-bearing: without
`safe`, the clues leave both the conservator and the archivist possible. If
the player only wants to verify the answer, `tests/core.test.mjs` asserts the
exact solution and the 256-candidate count.

## Facilitator notes

- The player can solve the case without opening the deduction form first; once
  all 8 evidence cards are in the casefile, the conclusion button unlocks.
- Wrong conclusions are allowed and counted. They do not reset evidence.
- The casefile and the conclusion form both show the full evidence text, so the
  puzzle does not depend on memorising cards.
- The 3D objects carry in-world clues too: the wall clock face, the patrol
  board, the access terminal screen, the duty roster, the restoration log and
  the safe. The DOM card is the authoritative, accessible version of each
  clue; the 3D object is the diegetic presentation.
- The red herring is intentional. A correct solution must explain why
  “复制门禁卡 / 苏禾” is wrong, not merely choose the remaining name.

## Scope of the current slice

- Single room, single case, 8 evidence items, 1 safe, 1 final form.
- Desktop browser (mouse + keyboard); no audio, no save, no multiplayer, no
  back-end, no level editor.
- The final `starter/` and blind Agent playtest are post-win deliverables. The
  present repo is the reference vertical slice.
