import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { campaigns as campaignsApi } from '@/lib/api';

export default function NewCampaignPage() {
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [srd, setSrd] = useState('5.1');
  const [submitting, setSubmitting] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const r = await campaignsApi.create({ name, description, srd_version: srd });
      toast.success('Campaign created');
      navigate(`/campaigns/${r.data.id}`);
    } catch (err) {
      toast.error(err?.response?.data?.detail || 'Failed to create');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto">
      <Button variant="ghost" size="sm" onClick={() => navigate('/')} className="mb-3">
        <ChevronLeft className="w-4 h-4 mr-1" /> Back
      </Button>
      <Card>
        <CardHeader>
          <CardTitle className="font-display text-2xl tracking-tight">New campaign</CardTitle>
          <CardDescription>You'll be the Dungeon Master. Invite players with the auto-generated code.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={onSubmit} className="space-y-4" data-testid="new-campaign-form">
            <div className="space-y-1.5">
              <Label htmlFor="name">Name</Label>
              <Input
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Curse of Strahd"
                required
                data-testid="new-campaign-name-input"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="desc">Description (optional)</Label>
              <Textarea
                id="desc"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="A gothic horror campaign in the misty land of Barovia…"
                data-testid="new-campaign-description-input"
              />
            </div>
            <div className="space-y-1.5">
              <Label>SRD version</Label>
              <Select value={srd} onValueChange={setSrd}>
                <SelectTrigger data-testid="new-campaign-srd-select">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="5.1">SRD 5.1</SelectItem>
                  <SelectItem value="5.2">SRD 5.2 (2024)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button type="submit" disabled={submitting} data-testid="new-campaign-submit">
              <Plus className="w-4 h-4 mr-1" />
              {submitting ? 'Creating…' : 'Create campaign'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
