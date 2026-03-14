import { useState } from 'react'
import { Button } from '../ui/button'
import { Input } from '../ui/input'
import { Label } from '../ui/label'
import { v4 as uuidv4 } from 'uuid'

const LaborForm = ({ onAdd, onCancel }) => {
  const [errors, setErrors] = useState({})
  const [form, setForm] = useState({
    workerName: '',
    hours: '',
    rate: '',
  })

  const validate = () => {
    const e = {}
    if (!form.workerName.trim()) e.workerName = 'Worker name is required.'
    else if (form.workerName.trim().length < 2) e.workerName = 'Name must be at least 2 characters.'
    if (!form.hours) e.hours = 'Hours are required.'
    else if (parseFloat(form.hours) <= 0) e.hours = 'Hours must be greater than 0.'
    if (!form.rate) e.rate = 'Rate is required.'
    else if (parseFloat(form.rate) <= 0) e.rate = 'Rate must be greater than 0.'
    return e
  }

  const handleChange = (e) => {
    const { name, value } = e.target
    setForm({ ...form, [name]: value })
    if (errors[name]) setErrors({ ...errors, [name]: undefined })
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    const fieldErrors = validate()
    if (Object.keys(fieldErrors).length) { setErrors(fieldErrors); return }

    const hours = parseFloat(form.hours)
    const rate = parseFloat(form.rate)
    onAdd({
      id: uuidv4(),
      workerName: form.workerName.trim(),
      hours,
      rate,
      totalCost: hours * rate,
    })
  }

  const fieldClass = (name) =>
    errors[name] ? 'border-destructive focus-visible:ring-destructive' : ''

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="workerName">Worker name</Label>
        <Input
          id="workerName"
          name="workerName"
          placeholder="e.g. John"
          value={form.workerName}
          onChange={handleChange}
          className={fieldClass('workerName')}
        />
        {errors.workerName && <p className="text-xs text-destructive">{errors.workerName}</p>}
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label htmlFor="hours">Hours</Label>
          <Input
            id="hours"
            name="hours"
            type="number"
            min="0"
            step="0.5"
            placeholder="6"
            value={form.hours}
            onChange={handleChange}
            className={fieldClass('hours')}
          />
          {errors.hours && <p className="text-xs text-destructive">{errors.hours}</p>}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="rate">Rate ($/hr)</Label>
          <Input
            id="rate"
            name="rate"
            type="number"
            min="0"
            step="any"
            placeholder="45"
            value={form.rate}
            onChange={handleChange}
            className={fieldClass('rate')}
          />
          {errors.rate && <p className="text-xs text-destructive">{errors.rate}</p>}
        </div>
      </div>

      {form.hours && form.rate && !errors.hours && !errors.rate && (
        <p className="text-sm text-muted-foreground">
          Total: <span className="font-semibold text-foreground">
            ${(parseFloat(form.hours) * parseFloat(form.rate)).toFixed(2)}
          </span>
        </p>
      )}

      <div className="flex gap-2 justify-end pt-2">
        <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button>
        <Button type="submit">Add labor</Button>
      </div>
    </form>
  )
}

export default LaborForm
