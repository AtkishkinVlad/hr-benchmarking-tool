import type { Meta, StoryObj } from '@storybook/react-vite'
import type { NoticeData } from '@/entities/conversation'
import Notice from './Notice'

const meta: Meta<typeof Notice> = {
  title: 'Shared/Notice',
  component: Notice,
  tags: ['autodocs'],
}

export default meta

type Story = StoryObj<typeof Notice>

export const Info: Story = {
  args: { notice: { kind: 'info', text: 'Данные загружены из демонстрационного набора' } satisfies NoticeData },
}

export const Warning: Story = {
  args: { notice: { kind: 'warning', text: 'Сессия истекает в течение минуты' } satisfies NoticeData },
}
