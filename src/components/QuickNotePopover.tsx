import { useState } from 'react';
import { MessageSquare, X } from 'lucide-react';
import { supabase } from '../lib/supabase';

interface QuickNotePopoverProps {
  dealId: string;
  onNoteSaved: () => void;
}

export default function QuickNotePopover({ dealId, onNoteSaved }: QuickNotePopoverProps) {
  const [showPopover, setShowPopover] = useState(false);
  const [noteText, setNoteText] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!noteText.trim()) return;

    setSaving(true);
    try {
      const { error } = await supabase.from('notes').insert({
        record_id: dealId,
        record_type: 'deal',
        body: noteText,
      });

      if (error) throw error;

      setNoteText('');
      setShowPopover(false);
      onNoteSaved();
    } catch (error) {
      console.error('Error saving note:', error);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="relative">
      <button
        onClick={(e) => {
          e.stopPropagation();
          setShowPopover(!showPopover);
        }}
        className="p-1 text-slate-400 hover:text-mint transition-colors"
        title="Add quick note"
      >
        <MessageSquare size={16} />
      </button>

      {showPopover && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={(e) => {
              e.stopPropagation();
              setShowPopover(false);
            }}
          />
          <div
            className="absolute left-0 top-8 z-50 w-72 bg-navy-light border border-slate-700 rounded-lg p-4 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center mb-3">
              <span className="text-sm font-medium text-white">Quick Note</span>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setShowPopover(false);
                }}
                className="text-slate-400 hover:text-white"
              >
                <X size={16} />
              </button>
            </div>
            <textarea
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
              placeholder="Type your note..."
              className="w-full bg-navy border border-slate-700 rounded-lg px-3 py-2 text-white text-sm focus:border-mint focus:outline-none min-h-[80px] mb-3"
              autoFocus
              onClick={(e) => e.stopPropagation()}
            />
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleSave();
              }}
              disabled={saving || !noteText.trim()}
              className="w-full px-3 py-2 bg-mint text-[#111827] rounded-lg hover:bg-mint-dark transition-colors font-medium text-sm disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {saving ? 'Saving...' : 'Save Note'}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
