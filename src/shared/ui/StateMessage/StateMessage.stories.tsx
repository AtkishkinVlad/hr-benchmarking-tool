import type { Meta, StoryObj } from '@storybook/react-vite'
import StateMessage, { Spinner, StateTitle } from './StateMessage'

const meta: Meta<typeof StateMessage> = {
  title: 'Shared/StateMessage',
  component: StateMessage,
  tags: ['autodocs'],
}

export default meta

type Story = StoryObj<typeof StateMessage>

export const Loading: Story = {
  args: {
    children: (
      <>
        <Spinner />
        <StateTitle>Загружаем диалог…</StateTitle>
      </>
    ),
  },
}

export const Empty: Story = {
  args: {
    children: <StateTitle>Здесь появятся диалоги</StateTitle>,
  },
}

export const Error: Story = {
  args: {
    children: <StateTitle>Не удалось загрузить данные. Обновите страницу.</StateTitle>,
  },
}

export const ColumnLayout: Story = {
  args: {
    column: true,
    children: (
      <>
        <Spinner />
        <StateTitle>Идёт анализ ответа…</StateTitle>
      </>
    ),
  },
}
