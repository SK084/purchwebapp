import { useState } from 'react';
import { Receipt, ReceiptItem } from '@/types/receipt';

export default function ReceiptForm({
  initialData,
  onSubmit,
  submitLabel,
}: {
  initialData?: Partial<Receipt>;
  onSubmit: (data: Partial<Receipt>) => void;
  submitLabel: string;
}) {
  const [grnNumber, setGrnNumber] = useState(initialData?.grnNumber || '');
  const [dispatchId, setDispatchId] = useState(initialData?.dispatchId || '');
  const [receivedBy, setReceivedBy] = useState(initialData?.receivedBy || '');
  const [items, setItems] = useState<ReceiptItem[]>(initialData?.items || [{ name: '', qty: 1 }]);

  const handleItemChange = (idx: number, field: keyof ReceiptItem, value: string | number) => {
    setItems(items.map((item, i) => i === idx ? { ...item, [field]: value } : item));
  };

  const addItem = () => setItems([...items, { name: '', qty: 1 }]);
  const removeItem = (idx: number) => setItems(items.filter((_, i) => i !== idx));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({ grnNumber, dispatchId, receivedBy, items });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label>GRN Number</label>
        <input value={grnNumber} onChange={e => setGrnNumber(e.target.value)} required className="input border rounded p-2 w-full" />
      </div>
      <div>
        <label>Dispatch ID</label>
        <input value={dispatchId} onChange={e => setDispatchId(e.target.value)} required className="input border rounded p-2 w-full" />
      </div>
      <div>
        <label>Received By</label>
        <input value={receivedBy} onChange={e => setReceivedBy(e.target.value)} required className="input border rounded p-2 w-full" />
      </div>
      <div>
        <label>Items</label>
        {items.map((item, idx) => (
          <div key={idx} className="flex gap-2 mb-2">
            <input
              value={item.name}
              onChange={e => handleItemChange(idx, 'name', e.target.value)}
              placeholder="Item Name"
              required
              className="input border rounded p-2 flex-1"
            />
            <input
              type="number"
              value={item.qty}
              onChange={e => handleItemChange(idx, 'qty', Number(e.target.value))}
              min={1}
              required
              className="input border rounded p-2 w-20"
            />
            <button type="button" onClick={() => removeItem(idx)} className="text-red-500">Remove</button>
          </div>
        ))}
        <button type="button" onClick={addItem} className="text-green-600">Add Item</button>
      </div>
      <button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded">{submitLabel}</button>
    </form>
  );
} 