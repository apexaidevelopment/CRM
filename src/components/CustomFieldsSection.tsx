import { useState, useEffect } from 'react';
import { X, Plus } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { DealCustomField } from '../types';

interface CustomFieldsSectionProps {
  dealId: string;
}

export default function CustomFieldsSection({ dealId }: CustomFieldsSectionProps) {
  const [customFields, setCustomFields] = useState<DealCustomField[]>([]);
  const [showAddField, setShowAddField] = useState(false);
  const [newField, setNewField] = useState({ label: '', value: '' });

  useEffect(() => {
    fetchCustomFields();
  }, [dealId]);

  const fetchCustomFields = async () => {
    const { data } = await supabase
      .from('deal_custom_fields')
      .select('*')
      .eq('deal_id', dealId)
      .order('created_at', { ascending: true });

    if (data) setCustomFields(data as DealCustomField[]);
  };

  const handleAddField = async () => {
    if (!newField.label.trim()) return;

    try {
      const { error } = await supabase.from('deal_custom_fields').insert({
        deal_id: dealId,
        label: newField.label,
        value: newField.value,
      });

      if (error) throw error;

      setNewField({ label: '', value: '' });
      setShowAddField(false);
      fetchCustomFields();
    } catch (error) {
      console.error('Error adding custom field:', error);
    }
  };

  const handleDeleteField = async (fieldId: string) => {
    try {
      const { error } = await supabase.from('deal_custom_fields').delete().eq('id', fieldId);

      if (error) throw error;
      fetchCustomFields();
    } catch (error) {
      console.error('Error deleting custom field:', error);
    }
  };

  const handleUpdateField = async (fieldId: string, value: string) => {
    try {
      const { error } = await supabase
        .from('deal_custom_fields')
        .update({ value })
        .eq('id', fieldId);

      if (error) throw error;
    } catch (error) {
      console.error('Error updating custom field:', error);
    }
  };

  return (
    <div className="space-y-4 border-t border-slate-700 pt-6">
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-semibold text-white border-b border-slate-700 pb-2">Custom Fields</h3>
        <button
          onClick={() => setShowAddField(!showAddField)}
          className="text-mint hover:text-mint-dark transition-colors text-sm font-medium flex items-center space-x-1"
        >
          <Plus size={16} />
          <span>Add Field</span>
        </button>
      </div>

      {showAddField && (
        <div className="bg-navy-light rounded-lg p-4 border border-slate-700 space-y-3">
          <input
            type="text"
            value={newField.label}
            onChange={(e) => setNewField({ ...newField, label: e.target.value })}
            placeholder="Field Label (e.g. Work Number)"
            className="w-full bg-navy border border-slate-700 rounded-lg px-4 py-2 text-white focus:border-mint focus:outline-none"
          />
          <input
            type="text"
            value={newField.value}
            onChange={(e) => setNewField({ ...newField, value: e.target.value })}
            placeholder="Field Value"
            className="w-full bg-navy border border-slate-700 rounded-lg px-4 py-2 text-white focus:border-mint focus:outline-none"
          />
          <div className="flex space-x-2">
            <button
              onClick={handleAddField}
              className="px-4 py-2 bg-mint text-[#111827] rounded-lg hover:bg-mint-dark transition-colors font-medium"
            >
              Add
            </button>
            <button
              onClick={() => {
                setShowAddField(false);
                setNewField({ label: '', value: '' });
              }}
              className="px-4 py-2 bg-slate-700 text-white rounded-lg hover:bg-slate-600 transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {customFields.length === 0 ? (
        <p className="text-slate-400 text-sm">No custom fields yet</p>
      ) : (
        <div className="space-y-3">
          {customFields.map((field) => (
            <div key={field.id} className="bg-navy-light rounded-lg p-3 border border-slate-700">
              <div className="flex justify-between items-start mb-2">
                <label className="text-sm font-medium text-slate-300">{field.label}</label>
                <button
                  onClick={() => handleDeleteField(field.id)}
                  className="text-slate-500 hover:text-red-500 transition-colors"
                >
                  <X size={16} />
                </button>
              </div>
              <input
                type="text"
                value={field.value || ''}
                onChange={(e) => {
                  setCustomFields((prev) =>
                    prev.map((f) => (f.id === field.id ? { ...f, value: e.target.value } : f))
                  );
                }}
                onBlur={(e) => handleUpdateField(field.id, e.target.value)}
                className="w-full bg-navy border border-slate-700 rounded-lg px-3 py-2 text-white focus:border-mint focus:outline-none text-sm"
                placeholder="Enter value..."
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
