'use client';

import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { confirmToast } from '@/lib/confirmToast';
import { Palette, Plus, Trash2, RefreshCw, Image as ImageIcon, Upload } from 'lucide-react';
import {
  AppButton,
  AppCard,
  AppEmptyState,
  AppInput,
  AppPageHeader,
} from '@/components/ui';

interface Template {
  id: string;
  name: string;
  imageUrl: string;
}

export default function AdminTemplatesPage() {
  const [templates, setTemplates] = useState<Template[]>([]);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchTemplates = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/templates');
      const data = await res.json();
      setTemplates(data);
    } catch {
      toast.error('Failed to load templates');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchTemplates(); }, []);

  const addTemplate = async () => {
    if (!name.trim() || !imageUrl.trim()) return toast.error('Name and image URL are required');
    setSubmitting(true);
    try {
      const res = await fetch('/api/templates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim(), imageUrl: imageUrl.trim() }),
      });
      if (res.ok) {
        toast.success('Template added successfully');
        fetchTemplates();
        setName('');
        setImageUrl('');
      } else {
        toast.error('Failed to add template');
      }
    } catch {
      toast.error('Network error');
    } finally {
      setSubmitting(false);
    }
  };

  const deleteTemplate = async (id: string, templateName: string) => {
    const ok = await confirmToast({ title: `Delete template "${templateName}"?`, confirmText: 'Delete', danger: true });
    if (!ok) return;
    try {
      const res = await fetch(`/api/templates/${id}`, { method: 'DELETE' });
      if (res.ok) {
        toast.success('Template deleted');
        setTemplates(prev => prev.filter(t => t.id !== id));
      } else {
        toast.error('Failed to delete template');
      }
    } catch {
      toast.error('Network error');
    }
  };

  return (
    <div className="space-y-8">
      <AppPageHeader
        eyebrow="Admin Panel"
        title="Invitation Templates"
        description="Manage invitation card templates for events."
      />

      <AppCard padded={false} className="overflow-hidden">
        <div className="px-4 sm:px-5 py-4 border-b border-gray-100 flex items-center gap-3">
          <div className="w-9 h-9 rounded-tap bg-brand-soft flex items-center justify-center">
            <Plus size={16} className="text-brand" />
          </div>
          <div>
            <h2 className="text-[15px] font-semibold text-gray-900">Add New Template</h2>
            <p className="text-xs text-gray-400">Create a new invitation card template</p>
          </div>
        </div>
        <div className="p-4 sm:p-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
            <AppInput
              label="Template Name"
              type="text"
              placeholder="e.g. Floral Garden"
              value={name}
              onChange={e => setName(e.target.value)}
            />
            <AppInput
              label="Image URL"
              type="url"
              placeholder="https://example.com/template.jpg"
              value={imageUrl}
              onChange={e => setImageUrl(e.target.value)}
            />
          </div>
          {imageUrl && (
            <div className="mb-4">
              <label className="block text-[13px] font-semibold text-gray-700 mb-1.5">Preview</label>
              <div className="w-32 h-40 rounded-tap overflow-hidden border border-gray-200 bg-gray-50">
                <img
                  src={imageUrl}
                  alt="Preview"
                  className="w-full h-full object-cover"
                  onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
                />
              </div>
            </div>
          )}
          <AppButton
            onClick={addTemplate}
            disabled={submitting || !name.trim() || !imageUrl.trim()}
            loading={submitting}
            icon={<Upload size={16} />}
          >
            Add Template
          </AppButton>
        </div>
      </AppCard>

      <AppCard padded={false} className="overflow-hidden">
        <div className="px-4 sm:px-5 py-4 border-b border-gray-100 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-tap bg-brand-soft flex items-center justify-center">
              <Palette size={16} className="text-brand" />
            </div>
            <div>
              <h2 className="text-[15px] font-semibold text-gray-900">All Templates</h2>
              <p className="text-xs text-gray-400">{templates.length} template{templates.length !== 1 ? 's' : ''} available</p>
            </div>
          </div>
          <AppButton
            size="sm"
            variant="outline"
            onClick={fetchTemplates}
            disabled={loading}
            icon={<RefreshCw size={12} className={loading ? 'animate-spin' : ''} />}
          >
            Refresh
          </AppButton>
        </div>

        <div className="p-4 sm:p-6">
          {loading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              {[1, 2, 3, 4].map(i => (
                <div key={i} className="space-y-2">
                  <div className="aspect-[3/4] bg-gray-100 rounded-tap animate-pulse" />
                  <div className="h-4 bg-gray-100 rounded-full w-2/3 animate-pulse" />
                </div>
              ))}
            </div>
          ) : templates.length === 0 ? (
            <AppEmptyState
              size="sm"
              icon={<ImageIcon size={22} />}
              title="No templates yet"
              description="Add your first template above."
            />
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              {templates.map((template) => (
                <div key={template.id} className="group relative bg-white rounded-card border border-gray-200 overflow-hidden hover:shadow-elev-2 transition-all duration-200">
                  <div className="aspect-[3/4] bg-gray-50 overflow-hidden">
                    <img
                      src={template.imageUrl}
                      alt={template.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      onError={(e) => {
                        const target = e.target as HTMLImageElement;
                        target.style.display = 'none';
                        if (target.parentElement) {
                          target.parentElement.innerHTML = '<div class="w-full h-full flex items-center justify-center bg-gray-100"><svg class="w-8 h-8 text-gray-300" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect width="18" height="18" x="3" y="3" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/></svg></div>';
                        }
                      }}
                    />
                  </div>
                  <div className="p-3 flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-gray-900 truncate">{template.name}</p>
                    <AppButton
                      size="sm"
                      variant="ghost"
                      onClick={() => deleteTemplate(template.id, template.name)}
                      aria-label="Delete template"
                      title="Delete template"
                      className="opacity-0 group-hover:opacity-100 text-gray-400 hover:text-danger hover:bg-danger-soft"
                      icon={<Trash2 size={14} />}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </AppCard>
    </div>
  );
}
