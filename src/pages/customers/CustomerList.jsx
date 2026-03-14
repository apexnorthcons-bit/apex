import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import useCustomers from '../../hooks/useCustomers'
import { deleteCustomer } from '../../firebase/firestore'
import CustomerForm from '../../components/customers/CustomerForm'
import { Button } from '../../components/ui/button'
import { Card, CardContent } from '../../components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '../../components/ui/dialog'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '../../components/ui/alert-dialog'
import { UserPlus, Trash2, ChevronRight, Mail, Phone, MapPin } from 'lucide-react'

const CustomerList = () => {
  const navigate = useNavigate()
  const { customers, loading, refetch } = useCustomers()
  const [showForm, setShowForm] = useState(false)
  const [deleteId, setDeleteId] = useState(null)

  const handleDelete = async () => {
    try {
      await deleteCustomer(deleteId)
      refetch()
    } catch (err) {
      console.error('Delete failed:', err)
    } finally {
      setDeleteId(null)
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Customers</h1>
          <p className="text-muted-foreground mt-1">
            {customers.length} customer{customers.length !== 1 ? 's' : ''}
          </p>
        </div>
        <Button onClick={() => setShowForm(true)} className="gap-2">
          <UserPlus size={16} />
          <span className="hidden sm:inline">Add customer</span>
        </Button>
      </div>

      {/* List */}
      {loading ? (
        <div className="text-muted-foreground text-sm">Loading...</div>
      ) : customers.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16 text-center">
            <UserPlus size={40} className="text-muted-foreground mb-4" />
            <h3 className="font-semibold text-foreground">No customers yet</h3>
            <p className="text-muted-foreground text-sm mt-1 mb-4">
              Add your first customer to get started
            </p>
            <Button onClick={() => setShowForm(true)}>Add customer</Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {customers.map((customer) => (
            <Card
              key={customer.id}
              className="cursor-pointer hover:shadow-md transition-shadow"
              onClick={() => navigate(`/customers/${customer.id}`)}
            >
              <CardContent className="flex items-center justify-between py-4">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center text-primary-foreground font-bold text-sm">
                    {customer.name[0].toUpperCase()}
                  </div>
                  <div>
                    <p className="font-semibold text-foreground">{customer.name}</p>
                    <div className="flex items-center gap-3 mt-1 flex-wrap">
                      {customer.email && (
                        <span className="hidden sm:flex items-center gap-1 text-xs text-muted-foreground">
                          <Mail size={12} />
                          {customer.email}
                        </span>
                      )}
                      {customer.phone && (
                        <span className="flex items-center gap-1 text-xs text-muted-foreground">
                          <Phone size={12} />
                          {customer.phone}
                        </span>
                      )}
                      {customer.address && (
                        <span className="hidden sm:flex items-center gap-1 text-xs text-muted-foreground">
                          <MapPin size={12} />
                          {customer.address}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="text-muted-foreground hover:text-destructive"
                    onClick={(e) => {
                      e.stopPropagation()
                      setDeleteId(customer.id)
                    }}
                  >
                    <Trash2 size={16} />
                  </Button>
                  <ChevronRight size={16} className="text-muted-foreground" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Add Customer Dialog */}
      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add customer</DialogTitle>
          </DialogHeader>
          <CustomerForm
            onSuccess={() => {
              setShowForm(false)
              refetch()
            }}
            onCancel={() => setShowForm(false)}
          />
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete customer?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete the customer.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-destructive text-white hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

export default CustomerList