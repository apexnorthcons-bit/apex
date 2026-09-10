import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { completeAdminSignup, logOut } from '../firebase/auth'
import { useAuth } from '../context/AuthContext'
import { Button } from '../components/ui/button'
import { Input } from '../components/ui/input'
import { Label } from '../components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card'

const SetupPage = () => {
  const { user, userDoc } = useAuth()
  const navigate = useNavigate()
  const [code, setCode] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async () => {
    if (!code.trim()) return
    setError('')
    setLoading(true)
    try {
      await completeAdminSignup(user, code)
      navigate('/')
    } catch (err) {
      setError(err.message || 'Invalid code. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleCancel = async () => {
    await logOut()
    navigate('/login')
  }

  // Access was revoked by admin
  if (userDoc && (!userDoc.orgRole || userDoc.orgRole === 'inactive')) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <div className="w-full max-w-md">
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold text-foreground">🔨 HomeFix Toronto</h1>
          </div>
          <Card>
            <CardHeader>
              <CardTitle>Access revoked</CardTitle>
              <CardDescription>
                Your access has been removed by your organisation admin. Contact them to be re-invited.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button variant="outline" className="w-full" onClick={handleCancel}>
                Sign out
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-foreground">🔨 HomeFix Toronto</h1>
          <p className="text-muted-foreground mt-1">Renovation Project Manager</p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Enter invite code</CardTitle>
            <CardDescription>
              You need an admin invite code to create an organisation. Contact your HomeFix Toronto administrator.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Invite code</Label>
              <Input
                placeholder="e.g. BUILD-2024"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
              />
            </div>
            {error && <p className="text-sm text-destructive">{error}</p>}
            <Button className="w-full" onClick={handleSubmit} disabled={!code.trim() || loading}>
              {loading ? 'Verifying...' : 'Continue'}
            </Button>
            <Button variant="ghost" className="w-full" onClick={handleCancel}>
              Cancel — sign out
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

export default SetupPage
