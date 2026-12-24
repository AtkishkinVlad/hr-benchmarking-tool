import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import Button from '../Button/Button'
import Modal from './Modal'

const meta: Meta<typeof Modal> = {
  title: 'Shared/Modal',
  component: Modal,
  tags: ['autodocs'],
  args: {
    title: 'Заголовок диалога',
    description: 'Поясняющий текст: что случилось и что можно сделать.',
    children: <Button variant="primary">Основное действие</Button>,
  },
  render: (args) => {
    const [open, setOpen] = useState(false)
    return (
      <>
        <Button variant="outline" onClick={() => setOpen(true)}>
          Открыть модалку
        </Button>
        <Modal {...args} open={open} onOpenChange={setOpen} />
      </>
    )
  },
}

export default meta

type Story = StoryObj<typeof Modal>

export const Default: Story = {}

export const WithoutDescription: Story = {
  args: { description: undefined },
}

export const Alert: Story = {
  args: {
    alert: true,
    title: 'Сессия истекла',
    description: 'Войдите снова, чтобы продолжить работу.',
    children: <Button variant="primary">Войти</Button>,
  },
}

export const WithTestId: Story = {
  args: { testId: 'example-modal' },
}
