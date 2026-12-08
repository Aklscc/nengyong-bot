import { expect, it } from 'vitest'
import { MAIN_BOT } from '../shared/bot'
import type { Ask } from '../shared/decisions'
import { askTitle } from './askLabels'

const writer = { ...MAIN_BOT, id: 'writer', name: '写手' }

const dutyOf = (botId: string): Ask => ({
  kind: 'duty',
  offer: {
    offer: 'o1',
    botId,
    baseVersion: 1,
    plan: { purpose: '写稿', responsibilities: [], outOfScope: [] },
    changes: [],
    isReviewOn: false,
  },
})

it('leaves out the name of the bot whose chat its own duty card is in', () => {
  expect(askTitle(dutyOf('writer'), [MAIN_BOT, writer], 'writer')).toBe('职责 · 第 2 版')
})

it('names the bot a duty card is for in another bot’s chat', () => {
  expect(askTitle(dutyOf('writer'), [MAIN_BOT, writer], MAIN_BOT.id)).toBe('写手 的职责 · 第 2 版')
})
