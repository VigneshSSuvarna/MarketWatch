import { useState } from 'react';
import Modal from './Modal';
import Button from './Button';
import Input from './Input';

export default function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title = 'Are you sure?',
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  tone = 'danger',
  requireText = '',
  loading = false,
  children,
}) {
  const [typed, setTyped] = useState('');
  const textMatches = !requireText || typed.trim() === requireText;

  const handleClose = () => {
    setTyped('');
    onClose?.();
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!textMatches || loading) return;
    onConfirm?.();
  };

  return (
    <Modal open={open} onClose={handleClose} title={title} description={description} size="sm">
      <form onSubmit={handleSubmit} className="space-y-4">
        {children}

        {requireText && (
          <Input
            label={`Type "${requireText}" to confirm`}
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            placeholder={requireText}
            autoComplete="off"
          />
        )}

        <div className="flex items-center justify-end gap-2.5 pt-2">
          <Button variant="secondary" size="sm" onClick={handleClose} disabled={loading}>
            {cancelLabel}
          </Button>
          <Button
            type="submit"
            variant={tone === 'danger' ? 'danger' : 'primary'}
            size="sm"
            loading={loading}
            disabled={!textMatches}
          >
            {confirmLabel}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
