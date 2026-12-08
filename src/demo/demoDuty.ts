import { type Duty, type DutyPlan, type Okr, type Report, type Verdict } from '../../shared/duty'
import { quarterOf } from '../../shared/okrCycle'
import { strings } from '../../shared/strings'

const words = strings().demo
const DAY_MS = 86_400_000

/** 发版助理's duty, agreed twice already, its weekly review on and this quarter's OKR under way: what 职责 looks like once settled. */
export function releaseDuty(): Duty {
  const duty = words.duty
  return {
    purpose: duty.purpose,
    version: 2,
    reviewRoutineId: DEMO_REVIEW_ROUTINE,
    responsibilities: [
      { when: duty.notesWhen, what: duty.notesWhat, how: duty.notesHow },
      { when: duty.checksWhen, what: duty.checksWhat, how: duty.checksHow },
      { when: duty.watchWhen, what: duty.watchWhat, how: duty.watchHow },
    ],
    outOfScope: [
      { what: duty.notFeatures, owner: duty.developers },
      { what: duty.notIssues, owner: words.bots.support, botId: 'support' },
    ],
    okr: {
      cycle: quarterOf(Date.now()),
      objectives: [
        {
          id: 'notes',
          name: duty.notesObjective,
          keyResults: [
            {
              text: duty.notesEarly,
              window: duty.eachRelease,
              source: duty.selfCounted,
              reports: reports(duty.notesEarlyReports, [
                [0.25, 'onTrack', 48],
                [0.5, 'onTrack', 25],
                [0.5, 'atRisk', 5, duty.notesLate],
              ]),
            },
            {
              text: duty.fewEdits,
              window: duty.fewEditsWindow,
              source: duty.editsCompared,
              ask: duty.fewEditsAsk,
              reports: reports(duty.fewEditsReports, [
                [0.3, 'onTrack', 47],
                [0.6, 'onTrack', 24, duty.fewEditsNote],
              ]),
            },
          ],
        },
        {
          id: 'safe',
          name: duty.safeObjective,
          keyResults: [
            {
              text: duty.checksRun,
              window: duty.eachWeek,
              source: duty.ciRecords,
              reports: reports(duty.checksRunReports, [
                [0.5, 'onTrack', 9],
                [0.54, 'behind', 2, duty.checksMissed],
              ]),
            },
            {
              text: duty.noRollback,
              window: duty.eachRelease,
              source: duty.releases,
              reports: reports(duty.noRollbackReports, [
                [0.5, 'onTrack', 23],
                [0.75, 'onTrack', 3],
              ]),
            },
          ],
        },
        {
          id: 'steady',
          name: duty.steadyObjective,
          keyResults: [
            {
              text: duty.fourReleases,
              window: duty.fourReleasesWindow,
              source: duty.releases,
              reports: reports([duty.fourReleasesNow], [[0.75, 'onTrack', 5]]),
            },
            {
              text: duty.checklist,
              window: duty.checklistWindow,
              source: duty.selfCounted,
              reports: reports([duty.checklistNow], [[1, 'met', 19]]),
            },
          ],
        },
      ],
    },
  }
}

/** A key result's reports, oldest first: each text with its share of the way, its verdict, how many days ago, and why. */
function reports(texts: string[], facts: [number, Verdict, number, string?][]): Report[] {
  return facts.map(([ratio, verdict, daysAgo, note], index) => ({
    text: texts[index] ?? '',
    ratio,
    verdict,
    note,
    at: Date.now() - daysAgo * DAY_MS,
  }))
}

export const DEMO_REVIEW_ROUTINE = 'weekly-review'

/** The duty a demo bot proposes when asked to plan one: its first version. */
export function demoDutyPlan(): DutyPlan {
  const duty = words.duty
  return {
    purpose: duty.planPurpose,
    responsibilities: [
      { when: duty.dailyWhen, what: duty.dailyWhat, how: duty.dailyHow },
      { when: duty.labelWhen, what: duty.labelWhat, how: duty.labelHow },
    ],
    outOfScope: [{ what: duty.planNotReplies, owner: duty.you }],
  }
}

/** The OKR a demo bot drafts when asked for one: this quarter, one objective, a key result the user has a part in. */
export function demoOkr(): Okr {
  const duty = words.duty
  return {
    cycle: quarterOf(Date.now()),
    objectives: [
      {
        id: 'daily',
        name: duty.planObjective,
        keyResults: [
          { text: duty.dailyBy9, window: duty.everyDay, source: duty.selfCounted, reports: [] },
          { text: duty.issuesLabeled, window: duty.eachIssue, source: duty.githubCounted, reports: [] },
          {
            text: duty.dailyUseful,
            window: duty.dailyUsefulWindow,
            source: duty.dailyUsefulSource,
            ask: duty.dailyUsefulAsk,
            reports: [],
          },
        ],
      },
    ],
  }
}
