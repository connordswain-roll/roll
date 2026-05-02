import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { campaigns as campaignsApi } from '@/lib/api';

export default function JoinPage() {
  const navigate = useNavigate();
  const [code, setCode] = useState('');
  const [role, setRole] = useState('player');
  const [submitting, setSubmitting] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const r = await campaignsApi.join({ invite_code: code.toUpperCase(), role });
      if (r.data.already_member) {
        toast.info('You are already in this campaign');
      } else {
        toast.success('Joined campaign!');
      }
      navigate(`/campaigns/${r.data.campaign_id}`);
    } catch (err) {
      toast.error(err?.response?.data?.detail || 'Invalid invite code');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-md mx-auto">
      <Card>
        <CardHeader>
          <CardTitle className="font-display text-2xl tracking-tight">Join a campaign</CardTitle>
          <CardDescription>Enter the invite code your DM shared with you.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={onSubmit} className="space-y-4" data-testid="join-form">
            <div className="space-y-1.5">
              <Label htmlFor="code">Invite code</Label>
              <Input
                id="code"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                placeholder="ABCD1234"
                className="font-mono uppercase"
                required
                data-testid="join-code-input"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Join as</Label>
              <Select value={role} onValueChange={setRole}>
                <SelectTrigger data-testid="join-role-select">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="player">Player</SelectItem>
                  <SelectItem value="observer">Observer (read-only)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button type="submit" disabled={submitting} className="w-full" data-testid="join-submit">
              {submitting ? 'Joining…' : 'Join campaign'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
