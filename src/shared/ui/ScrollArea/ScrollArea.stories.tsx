import type { Meta, StoryObj } from '@storybook/react-vite'
import ScrollArea from './ScrollArea'

const meta: Meta<typeof ScrollArea> = {
  title: 'Shared/ScrollArea',
  component: ScrollArea,
  tags: ['autodocs'],
}

export default meta

type Story = StoryObj<typeof ScrollArea>

const longContent = Array.from({ length: 30 }, (_, i) => <p key={i}>Строка {i + 1} длинного контента</p>)

export const ShortContent: Story = {
  args: { children: <p>Короткий контент без прокрутки</p> },
}

export const Scrollable: Story = {
  args: { children: longContent },
  render: (args) => (
    <div style={{ height: 200, border: '1px dashed #999' }}>
      <ScrollArea {...args} />
    </div>
  ),
}
