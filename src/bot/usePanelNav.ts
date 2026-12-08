import { useState } from 'react'
import type { TaskRef } from '../NavigationContext'
import { usePersistentState } from '../ui/usePersistentState'
import type { Ability } from './AbilitiesTab'
import { PanelTab } from './BotPanel'

/** The panel's tab, what its abilities tab shows and the task its 近况 shows live; opening a list or a task opens the panel at it. */
export function usePanelNav(openPanel: () => void) {
  const [tab, setTab] = usePersistentState('panelTab', PanelTab)
  const [ability, setAbility] = useState<Ability>('duty')
  const [task, setTask] = useState<TaskRef | null>(null)
  const showList = () => setTask(null)
  const openAbility = (next: Ability) => {
    openPanel()
    setTab('abilities')
    setAbility(next)
    setTask(null)
  }
  return {
    tab,
    ability,
    setAbility,
    task,
    changeTab(next: PanelTab) {
      setTab(next)
      showList()
    },
    showList, // back from a task shown live to the list, as when another bot opens
    openFlows: () => openAbility('flows'),
    openSkills: () => openAbility('skills'),
    openTask(next: TaskRef | null) {
      openPanel()
      setTab('feed')
      setTask(next)
    },
  }
}
