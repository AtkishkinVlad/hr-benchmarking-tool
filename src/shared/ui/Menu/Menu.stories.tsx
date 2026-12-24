import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import Button from '../Button/Button'
import { Menu, MenuItem } from './Menu'

const meta: Meta<typeof Menu> = {
  title: 'Shared/Menu',
  component: Menu,
  tags: ['autodocs'],
  args: {
    trigger: <Button variant="outline">Открыть меню</Button>,
    children: (
      <>
        <MenuItem onSelect={() => undefined}>Первый пункт</MenuItem>
        <MenuItem onSelect={() => undefined}>Второй пункт</MenuItem>
        <MenuItem disabled>Недоступный пункт</MenuItem>
      </>
    ),
  },
  render: (args) => <Menu {...args} />,
}

export default meta

type Story = StoryObj<typeof Menu>

export const Default: Story = {}

export const OpensUp: Story = {
  args: { side: 'top' },
  render: (args) => (
    <div style={{ paddingTop: 120 }}>
      <Menu {...args} />
    </div>
  ),
}

export const Controlled: Story = {
  render: () => {
    const [open, setOpen] = useState(false)
    return (
      <div>
        <p>Открыто: {String(open)}</p>
        <Menu
          trigger={
            <Button variant="outline" onClick={() => setOpen((o) => !o)}>
              Меню (контролируемое)
            </Button>
          }
        >
          <MenuItem>Пункт</MenuItem>
        </Menu>
      </div>
    )
  },
}
