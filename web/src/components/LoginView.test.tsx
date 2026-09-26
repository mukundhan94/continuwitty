import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ThemeProvider } from 'styled-components'
import { describe, expect, it, vi } from 'vitest'

import { lightTheme } from '../styles/theme'
import { LoginView } from './LoginView'

describe('LoginView', () => {
  it('announces failures and locks inputs during sign in', () => {
    render(<ThemeProvider theme={lightTheme}>
      <LoginView isSubmitting error="Please try again" onSubmit={vi.fn()} />
    </ThemeProvider>)
    expect(screen.getByRole('alert')).toHaveTextContent('Please try again')
    expect(screen.getByLabelText(/username/i)).toBeDisabled()
    expect(screen.getByLabelText(/password/i)).toBeDisabled()
  })

  it('submits username and password values', async () => {
    const onSubmit = vi.fn(async () => {})
    const user = userEvent.setup()

    render(
      <ThemeProvider theme={lightTheme}>
        <LoginView isSubmitting={false} error={null} onSubmit={onSubmit} />
      </ThemeProvider>,
    )

    expect(screen.getByLabelText(/username/i)).toHaveValue('')
    expect(screen.getByLabelText(/password/i)).toHaveValue('')
    expect(screen.getByRole('button', { name: /sign in/i })).toBeDisabled()
    await user.clear(screen.getByLabelText(/username/i))
    await user.type(screen.getByLabelText(/username/i), 'analyst')
    await user.clear(screen.getByLabelText(/password/i))
    await user.type(screen.getByLabelText(/password/i), 'StrongPass123')
    await user.click(screen.getByRole('button', { name: /sign in/i }))

    expect(onSubmit).toHaveBeenCalledWith('analyst', 'StrongPass123')
  })
})
