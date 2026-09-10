import { useState, useEffect } from 'react'
import { useAuth } from '../../context/AuthContext'
import { createProject, updateProject, getCustomers } from '../../firebase/firestore'
import { PROJECT_STATUS } from '../../lib/constants'
import { Button } from '../ui/button'
import { Input } from '../ui/input'
import { Label } from '../ui/label'

const statusOptions = [
  { value: PROJECT_STATUS.DRAFT, label: 'Draft' },
  { value: PROJECT_STATUS.ACTIVE, label: 'Active' },
  { value: PROJECT_STATUS.ON_HOLD, label: 'On Hold' },
  { value: PROJECT_STATUS.COMPLETED, label: 'Completed' },
]

const ProjectForm = ({ project = null, onSuccess, onCancel }) => {
  const { user } = useAuth()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [errors, setErrors] = useState({})
  const [customers, setCustomers] = useState([])
  const [form, setForm] = useState({
    title: project?.title || '',
    description: project?.description || '',
    customerId: project?.customerId || '',
    customerName: project?.customerName || '',
    status: project?.status || PROJECT_STATUS.DRAFT,
    startDate: project?.startDate || '',
    endDate: project?.endDate || '',
  })

  useEffect(() => {
    const fetchCustomers = async () => {
      try {
        const data = await getCustomers(user.uid)
        setCustomers(data)
      } catch (err) {
        console.error('Failed to fetch customers:', err)
      }
    }
    fetchCustomers()
  }, [user])

  const validate = () => {
    const e = {}
    if (!form.title.trim()) e.title = 'Project title is required.'
    else if (form.title.trim().length < 2) e.title = 'Title must be at least 2 characters.'
    if (!form.customerId) e.customerId = 'Please select a customer.'
    if (form.startDate && form.endDate && form.endDate < form.startDate)
      e.endDate = 'End date must be after the start date.'
    return e
  }

  const handleChange = (e) => {
    const { name, value } = e.target
    let updatedForm = { ...form, [name]: value }

    if (name === 'customerId') {
      const selected = customers.find((c) => c.id === value)
      updatedForm = { ...form, customerId: value, customerName: selected?.name || '' }
    }

    setForm(updatedForm)

    // Clear the changed field's error
    const updatedErrors = { ...errors, [name]: undefined }

    // Re-validate the end date whenever either date field changes
    if (name === 'startDate' || name === 'endDate') {
      const start = name === 'startDate' ? value : form.startDate
      const end = name === 'endDate' ? value : form.endDate
      if (start && end && end < start) {
        updatedErrors.endDate = 'End date must be after the start date.'
      } else {
        updatedErrors.endDate = undefined
      }
    }

    setErrors(updatedErrors)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const fieldErrors = validate()
    if (Object.keys(fieldErrors).length) { setErrors(fieldErrors); return }
    setError('')
    setLoading(true)
    try {
      if (project) {
        await updateProject(project.id, form)
      } else {
        await createProject(user.uid, form)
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
        <Label htmlFor="title">Project title</Label>
        <Input
          id="title"
          name="title"
          placeholder="Kitchen renovation"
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
          placeholder="Describe the renovation work..."
          value={form.description}
          onChange={handleChange}
          rows={3}
          className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring resize-none"
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="customerId">Customer</Label>
        <select
          id="customerId"
          name="customerId"
          value={form.customerId}
          onChange={handleChange}
          className={`w-full rounded-md border bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring ${errors.customerId ? 'border-destructive' : 'border-input'}`}
        >
          <option value="">Select a customer</option>
          {customers.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        {errors.customerId && <p className="text-xs text-destructive">{errors.customerId}</p>}
      </div>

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
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label htmlFor="startDate">Start date</Label>
          <Input
            id="startDate"
            name="startDate"
            type="date"
            value={form.startDate}
            onChange={handleChange}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="endDate">End date</Label>
          <Input
            id="endDate"
            name="endDate"
            type="date"
            value={form.endDate}
            min={form.startDate || undefined}
            onChange={handleChange}
            className={fieldClass('endDate')}
          />
          {errors.endDate && <p className="text-xs text-destructive">{errors.endDate}</p>}
        </div>
      </div>

      {error && <p className="text-sm text-destructive">{error}</p>}

      <div className="flex gap-2 justify-end pt-2">
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={loading}>
          {loading ? 'Saving...' : project ? 'Save changes' : 'Create project'}
        </Button>
      </div>
    </form>
  )
}

export default ProjectForm
