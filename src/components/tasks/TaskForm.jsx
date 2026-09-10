import { useState } from 'react'
import { useAuth } from '../../context/AuthContext'
import { createTask, updateTask } from '../../firebase/firestore'
import { TASK_STATUS, TASK_PRIORITY } from '../../lib/constants'
import { Button } from '../ui/button'
import { Input } from '../ui/input'
import { Label } from '../ui/label'

const statusOptions = [
  { value: TASK_STATUS.TODO, label: 'To Do' },
  { value: TASK_STATUS.IN_PROGRESS, label: 'In Progress' },
  { value: TASK_STATUS.DONE, label: 'Done' },
]

const priorityOptions = [
  { value: TASK_PRIORITY.LOW, label: 'Low' },
  { value: TASK_PRIORITY.MEDIUM, label: 'Medium' },
  { value: TASK_PRIORITY.HIGH, label: 'High' },
  { value: TASK_PRIORITY.URGENT, label: 'Urgent' },
]

const TaskForm = ({ task = null, projectId, onSuccess, onCancel }) => {
  const { user } = useAuth()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [errors, setErrors] = useState({})
  const [form, setForm] = useState({
    title: task?.title || '',
    description: task?.description || '',
    status: task?.status || TASK_STATUS.TODO,
    priority: task?.priority || TASK_PRIORITY.MEDIUM,
    timeEstimate: task?.timeEstimate || '',
    timeActual: task?.timeActual || '',
  })

  const validate = () => {
    const e = {}
    if (!form.title.trim()) e.title = 'Task title is required.'
    else if (form.title.trim().length < 2) e.title = 'Title must be at least 2 characters.'
    if (form.timeEstimate !== '' && parseFloat(form.timeEstimate) < 0)
      e.timeEstimate = 'Hours cannot be negative.'
    if (form.timeActual !== '' && parseFloat(form.timeActual) < 0)
      e.timeActual = 'Hours cannot be negative.'
    return e
  }

  const handleChange = (e) => {
    const { name, value } = e.target
    setForm({ ...form, [name]: value })
    if (errors[name]) setErrors({ ...errors, [name]: undefined })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const fieldErrors = validate()
    if (Object.keys(fieldErrors).length) { setErrors(fieldErrors); return }
    setError('')
    setLoading(true)
    try {
      if (task) {
        await updateTask(task.id, form)
      } else {
        await createTask(user.uid, { ...form, projectId })
      }
      onSuccess()
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const fieldClass = (name) =>
    errors[name] ? 'border-destructive focus-visible:ring-destructive' : ''

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="title">Task title</Label>
        <Input
          id="title"
          name="title"
          placeholder="e.g. Tile bathroom floor"
          value={form.title}
          onChange={handleChange}
          className={fieldClass('title')}
        />
        {errors.title && <p className="text-xs text-destructive">{errors.title}</p>}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="description">Description</Label>
        <textarea
          id="description"
          name="description"
          placeholder="Describe the work to be done..."
          value={form.description}
          onChange={handleChange}
          rows={3}
          className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring resize-none"
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label htmlFor="status">Status</Label>
          <select
            id="status"
            name="status"
            value={form.status}
            onChange={handleChange}
            className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          >
            {statusOptions.map((s) => (
              <option key={s.value} value={s.value}>{s.label}</option>
            ))}
          </select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="priority">Priority</Label>
          <select
            id="priority"
            name="priority"
            value={form.priority}
            onChange={handleChange}
            className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          >
            {priorityOptions.map((p) => (
              <option key={p.value} value={p.value}>{p.label}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label htmlFor="timeEstimate">Estimated hours</Label>
          <Input
            id="timeEstimate"
            name="timeEstimate"
            type="number"
            min="0"
            step="0.5"
            placeholder="8"
            value={form.timeEstimate}
            onChange={handleChange}
            className={fieldClass('timeEstimate')}
          />
          {errors.timeEstimate && <p className="text-xs text-destructive">{errors.timeEstimate}</p>}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="timeActual">Actual hours</Label>
          <Input
            id="timeActual"
            name="timeActual"
            type="number"
            min="0"
            step="0.5"
            placeholder="10"
            value={form.timeActual}
            onChange={handleChange}
            className={fieldClass('timeActual')}
          />
          {errors.timeActual && <p className="text-xs text-destructive">{errors.timeActual}</p>}
        </div>
      </div>

      {error && <p className="text-sm text-destructive">{error}</p>}

      <div className="flex gap-2 justify-end pt-2">
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={loading}>
          {loading ? 'Saving...' : task ? 'Save changes' : 'Add task'}
        </Button>
      </div>
    </form>
  )
}

export default TaskForm
