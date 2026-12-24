import type { Meta, StoryObj } from '@storybook/react-vite'
import Button from '../Button/Button'
import Card from './Card'

const meta: Meta<typeof Card> = {
  title: 'Shared/Card',
  component: Card,
  tags: ['autodocs'],
  args: {
    title: 'Аналитика оттока',
    description: 'Сводка по причинам увольнений за квартал',
    children: <p>Содержимое карточки: графики, таблицы, формы.</p>,
  },
}

export default meta

type Story = StoryObj<typeof Card>

export const Default: Story = {}

export const WithActions: Story = {
  args: {
    title: 'Сотрудники',
    description: 'Управление учётными записями',
    children: (
      <div style={{ display: 'flex', gap: 8 }}>
        <Button variant="primary">Пригласить</Button>
        <Button>Экспорт</Button>
      </div>
    ),
  },
}
