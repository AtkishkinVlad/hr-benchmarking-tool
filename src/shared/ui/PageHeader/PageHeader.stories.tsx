import type { Meta, StoryObj } from '@storybook/react-vite'
import { configureStore } from '@reduxjs/toolkit'
import { Provider } from 'react-redux'
import uiReducer from '@/shared/lib/redux/uiSlice'
import Button from '../Button/Button'
import PageHeader from './PageHeader'

// минимальный store только со слайсом ui (сайдбар), без api-мидлвари — импорт из app/store нарушал бы границу shared → app
const storyStore = configureStore({ reducer: { ui: uiReducer } })

const meta: Meta<typeof PageHeader> = {
  title: 'Shared/PageHeader',
  component: PageHeader,
  tags: ['autodocs'],
  decorators: [
    (Story) => (
      <Provider store={storyStore}>
        <Story />
      </Provider>
    ),
  ],
  args: {
    title: 'Чат с ассистентом',
  },
}

export default meta

type Story = StoryObj<typeof PageHeader>

export const Default: Story = {}

export const WithRightSlot: Story = {
  args: {
    title: 'Данные',
    right: <Button variant="ghost">Обновить</Button>,
  },
}
