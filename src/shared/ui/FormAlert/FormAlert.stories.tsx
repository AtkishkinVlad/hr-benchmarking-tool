import type { Meta, StoryObj } from '@storybook/react-vite'
import FormAlert from './FormAlert'

const meta: Meta<typeof FormAlert> = {
  title: 'Shared/FormAlert',
  component: FormAlert,
  tags: ['autodocs'],
}

export default meta

type Story = StoryObj<typeof FormAlert>

export const Error: Story = {
  args: { kind: 'error', children: 'Неверная почта или пароль' },
}

export const Success: Story = {
  args: { kind: 'success', children: 'Пароль успешно изменён' },
}
