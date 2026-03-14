import { useState } from 'react'
import { Button } from '../ui/button'
import { Input } from '../ui/input'
import { Label } from '../ui/label'
import { v4 as uuidv4 } from 'uuid'

const MaterialForm = ({ onAdd, onCancel }) => {
  const [errors, setErrors] = useState({})
  const [form, setForm] = useState({
    name: '',
    quantity: '',
    unit: '',
    unitCost: '',
  })

  const validate = () => {
    const e = {}
    if (!form.name.trim()) e.name = 'Material name is required.'
    else if (form.name.trim().length < 2) e.name = 'Name must be at least 2 characters.'
    if (!form.quantity) e.quantity = 'Quantity is required.'
    else if (parseFloat(form.quantity) <= 0) e.quantity = 'Quantity must be greater than 0.'
    if (!form.unitCost) e.unitCost = 'Unit cost is required.'
    else if (parseFloat(form.unitCost) <= 0) e.unitCost = 'Unit cost must be greater than 0.'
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

    const quantity = parseFloat(form.quantity)
    const unitCost = parseFloat(form.unitCost)
    onAdd({
      id: uuidv4(),
      name: form.name.trim(),
      quantity,
      unit: form.unit,
      unitCost,
      totalCost: quantity * unitCost,
    })
  }

  const fieldClass = (name) =>
    errors[name] ? 'border-destructive focus-visible:ring-destructive' : ''

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="name">Material name</Label>
        <Input
          id="name"
          name="name"
          placeholder="e.g. Ceramic tiles"
          value={form.name}
          onChange={handleChange}
          className={fieldClass('name')}
        />
        {errors.name && <p className="text-xs text-destructive">{errors.name}</p>}
      </div>

      <div className="grid grid-cols-3 gap-3">
        <div className="space-y-1.5">
          <Label htmlFor="quantity">Quantity</Label>
          <Input
            id="quantity"
            name="quantity"
            type="number"
            min="0"
            step="any"
            placeholder="40"
            value={form.quantity}
            onChange={handleChange}
            className={fieldClass('quantity')}
          />
          {errors.quantity && <p className="text-xs text-destructive">{errors.quantity}</p>}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="unit">Unit</Label>
          <Input
            id="unit"
            name="unit"
            placeholder="pcs"
            value={form.unit}
            onChange={handleChange}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="unitCost">Unit cost ($)</Label>
          <Input
            id="unitCost"
            name="unitCost"
            type="number"
            min="0"
            step="any"
            placeholder="3.50"
            value={form.unitCost}
            onChange={handleChange}
            className={fieldClass('unitCost')}
          />
          {errors.unitCost && <p className="text-xs text-destructive">{errors.unitCost}</p>}
        </div>
      </div>

      {form.quantity && form.unitCost && !errors.quantity && !errors.unitCost && (
        <p className="text-sm text-muted-foreground">
          Total: <span className="font-semibold text-foreground">
            ${(parseFloat(form.quantity) * parseFloat(form.unitCost)).toFixed(2)}
          </span>
        </p>
      )}

      <div className="flex gap-2 justify-end pt-2">
        <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button>
        <Button type="submit">Add material</Button>
      </div>
    </form>
  )
}

export default MaterialForm
