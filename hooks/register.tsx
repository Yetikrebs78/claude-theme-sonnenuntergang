import type { Register, ThemeSetArgs, ThemeMessageRule } from 'claude-code'

import { makeColors } from './make-colors.js'
import { SCENE } from './scene'

// Pfirsich und Koralle bei Tag, Pflaume und Glut bei Nacht.
const { theme, problems } = makeColors({
  label: 'Sonnenuntergang',
  roles: { accent: '#e0674f', danger: '#c8323f', success: '#5f8f4e', warning: '#d48a1f', pro: '#a05fa8' },
  light: {
    gray: {
      anchors: {
        'surface-0': '#f7e6da',
        'surface-1': '#fbefe6',
        'surface-2': '#fef7f1',
        'text-primary': '#2e1a1f',
        'text-secondary': '#5a3d42',
        'text-muted': '#6f5257',
      },
    },
  },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#1c121d',
        'surface-1': '#251826',
        'surface-2': '#2e1e2f',
        'surface-3': '#352436',
        'text-primary': '#fbe9e1',
        'text-secondary': '#dcc2bf',
        'text-muted': '#b89c9e',
      },
    },
  },
})

// Nachrichtenfarben je Modus.
const colors = {
  ...theme,
  inputs: {
    ...theme.inputs,
    light: {
      ...theme.inputs?.light,
      'bg-user-message': '#f6c9b5',
      'text-user-message': '#2e1a1f',
      'bg-assistant-message': '#fffaf6',
      'text-assistant-message': '#2e1a1f',
    },
    dark: {
      ...theme.inputs?.dark,
      'bg-user-message': '#5a2a3a',
      'text-user-message': '#fbe9e1',
      'bg-assistant-message': '#251826',
      'text-assistant-message': '#fbe9e1',
    },
  },
} as ThemeSetArgs['colors']

const bubble: ThemeMessageRule = {
  radius: 20,
  paddingX: 18,
  paddingY: 12,
  shadow: { x: 0, y: 4, blur: 14, color: '#a0404a22' },
}

const BASE: ThemeSetArgs = {
  colors,
  backdrop: { scene: 'abendhimmel', glass: false },
}

const LOOK: ThemeSetArgs = {
  ...BASE,
  style: {
    Text: { fontSize: 15, lineHeight: 24 },
    Heading: { fontWeight: 'semibold', letterSpacing: 0.2 },
    UserMessage: { ...bubble, radius: [20, 20, 6, 20], backgroundColor: 'bg-user-message', color: 'text-user-message' },
    AssistantMessage: {
      ...bubble,
      radius: [20, 20, 20, 6],
      backgroundColor: 'bg-assistant-message',
      color: 'text-assistant-message',
      borderColor: '#e0674f33',
      borderWidth: 1,
    },
    ToolUse: { backgroundColor: 'bg-assistant-message', radius: 12, paddingX: 10, paddingY: 4 },
  },
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const unpainted = problems.find(line => line.startsWith("Desktop won't paint"))

    if (unpainted !== undefined) {
      $.ui.toast(unpainted)
    }

    let set
    try {
      set = await $.theme.set(LOOK)
    } catch (error) {
      $.ui.log(String(error))
      set = await $.theme.set(BASE)
    }

    if (!set.isDrawn) {
      $.ui.status(set.reason)
    }

    return next(e)
  })

  on('ui.render', { component: 'Backdrop' }, ($, e, next) => {
    if (e.surface !== 'desktop' && e.surface !== 'mobile') {
      return next(e)
    }

    const { Svg } = $.ui.resolve(e)

    return <Svg source={SCENE} alt="Ein ruhiger Abendhimmel mit Sonne und ziehenden Wolken" />
  })
}
