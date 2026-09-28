import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ThemeProvider } from 'styled-components'
import { expect, it } from 'vitest'
import { lightTheme } from '../../styles/theme'
import { ClaudeSkillGuide } from './ClaudeSkillGuide'

it('offers a credential-free skill independently of token creation', async () => {
  render(<ThemeProvider theme={lightTheme}><ClaudeSkillGuide /></ThemeProvider>)
  const user = userEvent.setup()
  await user.click(screen.getByText('Claude Code skill — remember and resume useful context'))
  const download = screen.getByRole('link', { name: 'Download Claude Code skill' })
  expect(download).toHaveAttribute('href', '/skills/continuwitty/SKILL.md')
  expect(download).toHaveAttribute('download', 'SKILL.md')
  expect(screen.getByText('~/.claude/skills/continuwitty/SKILL.md')).toBeVisible()
  expect(screen.getByText(/The Continuwitty CLI is not required/)).toBeVisible()
})
