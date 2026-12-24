import type { Meta, StoryObj } from '@storybook/react-vite'
import Button from './Button'

const meta: Meta<typeof Button> = {
  title: 'Shared/Button',
  component: Button,
  tags: ['autodocs'],
  args: {
    children: 'Кнопка',
    type: 'button',
  },
}

export default meta

type Story = StoryObj<typeof Button>

export const Primary: Story = {
  args: { variant: 'primary' },
}

export const Outline: Story = {
  args: { variant: 'outline' },
}

export const Ghost: Story = {
  args: { variant: 'ghost' },
}

export const Block: Story = {
  args: { variant: 'primary', block: true },
}

export const Disabled: Story = {
  args: { variant: 'primary', disabled: true },
}

export const LinkButton: Story = {
  args: { variant: 'outline', to: '/somewhere', children: 'Перейти' },
  parameters: {
    // ссылка внутри Storybook ведёт несуществующий роут — отключаем переход
    actions: { disabled: true },
  },
}
