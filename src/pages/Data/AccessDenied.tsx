import { Button, Card } from '@/shared/ui'

export default function AccessDenied() {
  return (
    <Card
      title="Доступ ограничен"
      description="Раздел «Данные» доступен только администраторам. Если вам необходимо обновить данные, обратитесь к администратору."
    >
      <div>
        <Button to="/">Вернуться к диалогу</Button>
      </div>
    </Card>
  )
}
