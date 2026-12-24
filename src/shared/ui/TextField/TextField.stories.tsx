import type { Meta, StoryObj } from '@storybook/react-vite'
import TextField from './TextField'

const meta: Meta<typeof TextField> = {
  title: 'Shared/TextField',
  component: TextField,
  tags: ['autodocs'],
  args: {
    label: 'Электронная почта',
    placeholder: 'you@example.com',
  },
}

export default meta

type Story = StoryObj<typeof TextField>

export const Default: Story = {}

export const WithValue: Story = {
  args: { defaultValue: 'admin@example.com' },
}

export const Invalid: Story = {
  args: { invalid: true, defaultValue: 'not-an-email', 'aria-describedby': 'email-error' },
  render: (args) => (
    <>
      <TextField {...args} />
      <p id="email-error" role="alert" style={{ color: 'crimson' }}>
        Неверный формат почты
      </p>
    </>
  ),
}

export const HiddenLabel: Story = {
  args: { hideLabel: true, placeholder: 'Подпись скрыта (доступна скринридерам)' },
}

export const Disabled: Story = {
  args: { disabled: true, defaultValue: 'admin@example.com' },
}
