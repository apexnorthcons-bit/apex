import { useState } from 'react'
import { useAuth } from '../../context/AuthContext'
import { createCustomer, updateCustomer } from '../../firebase/firestore'
import { Button } from '../ui/button'
import { Input } from '../ui/input'
import { Label } from '../ui/label'

const isValidEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)
const isValidPhone = (v) => /^[+\d\s\-().]{7,20}$/.test(v)

const CustomerForm = ({ customer = null, onSuccess, onCancel }) => {
  const { user } = useAuth()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [errors, setErrors] = useState({})
  const [form, setForm] = useState({
    name: customer?.name || '',
    email: customer?.email || '',
    phone: customer?.phone || '',
    address: customer?.address || '',
  })

  const validate = () => {
    const e = {}
    if (!form.name.trim()) e.name = 'Name is required.'
    else if (form.name.trim().length < 2) e.name = 'Name must be at least 2 characters.'
    if (form.email && !isValidEmail(form.email)) e.email = 'Enter a valid email address.'
    if (form.phone && !isValidPhone(form.phone)) e.phone = 'Enter a valid phone number.'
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
      if (customer) {
        await updateCustomer(customer.id, form)
      } else {
        await createCustomer(user.uid, form)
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
        <Label htmlFor="name">Full name</Label>
        <Input
          id="name"
          name="name"
          placeholder="John Smith"
          value={form.name}
          onChange={handleChange}
          className={fieldClass('name')}
        />
        {errors.name && <p className="text-xs text-destructive">{errors.name}</p>}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="email">Email</Label>
        <Input
          id="email"
          name="email"
          type="text"
          placeholder="john@example.com"
          value={form.email}
          onChange={handleChange}
          className={fieldClass('email')}
        />
        {errors.email && <p className="text-xs text-destructive">{errors.email}</p>}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="phone">Phone</Label>
        <Input
          id="phone"
          name="phone"
          placeholder="+1 (555) 000-0000"
          value={form.phone}
          onChange={handleChange}
          className={fieldClass('phone')}
        />
        {errors.phone && <p className="text-xs text-destructive">{errors.phone}</p>}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="address">Address</Label>
        <Input
          id="address"
          name="address"
          placeholder="123 Main St, Toronto, ON"
          value={form.address}
          onChange={handleChange}
        />
      </div>

      {error && <p className="text-sm text-destructive">{error}</p>}

      <div className="flex gap-2 justify-end pt-2">
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={loading}>
          {loading ? 'Saving...' : customer ? 'Save changes' : 'Add customer'}
        </Button>
      </div>
    </form>
  )
}

export default CustomerForm
