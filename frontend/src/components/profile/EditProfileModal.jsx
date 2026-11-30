import { useState } from 'react';
import { Upload, X } from 'lucide-react';
import { Avatar, Button, Input, Modal, Select, Textarea, useToast } from '../ui';
import { profileService } from '../../services/profileService';

const AVATAR_COLORS = [
  '#14b8a6',
  '#059669',
  '#0284c7',
  '#6366f1',
  '#d97706',
  '#e11d48',
];

const MAX_FILE_BYTES = 150 * 1024;
const ALLOWED_TYPES = ['image/png', 'image/jpeg', 'image/webp'];

export default function EditProfileModal({ open, onClose, user, onSaved }) {
  const { toast } = useToast();
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [state, setState] = useState(user?.state || '');
  const [district, setDistrict] = useState(user?.district || '');
  const [userType, setUserType] = useState(user?.userType || 'farmer');
  const [bio, setBio] = useState(user?.bio || '');
  const [avatarColor, setAvatarColor] = useState(user?.avatarColor || '#14b8a6');
  const [avatar, setAvatar] = useState(user?.avatar || '');
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!ALLOWED_TYPES.includes(file.type)) {
      setErrors((p) => ({ ...p, avatar: 'Only PNG, JPEG, or WEBP images are allowed.' }));
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setErrors((p) => ({ ...p, avatar: 'Image must be 150 KB or smaller.' }));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setAvatar(String(reader.result || ''));
      setErrors((p) => ({ ...p, avatar: '' }));
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const nextErrors = {};
    if (!name.trim()) nextErrors.name = 'Name is required.';
    if (bio.length > 160) nextErrors.bio = 'Bio must be 160 characters or less.';
    if (Object.keys(nextErrors).length) {
      setErrors(nextErrors);
      return;
    }

    setSaving(true);
    try {
      const res = await profileService.updateProfile({
        name: name.trim(),
        phone: phone.trim(),
        state: state.trim(),
        district: district.trim(),
        userType,
        bio: bio.trim(),
        avatarColor,
        avatar,
      });
      onSaved?.(res.user);
      toast({ message: 'Profile updated', tone: 'success' });
      onClose();
    } catch (err) {
      toast({
        message: err.response?.data?.message || 'Failed to update profile',
        tone: 'error',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Edit Profile"
      description="Update your personal details, role, and avatar."
      size="md"
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div className="flex items-center gap-4">
          <Avatar name={name} src={avatar} color={avatarColor} size="lg" />
          <div className="space-y-2 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-line-strong bg-surface-elevated hover:bg-surface-subtle text-xs font-medium text-ink cursor-pointer">
                <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                Upload Photo
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleFileChange}
                  className="sr-only"
                />
              </label>
              {avatar && (
                <button
                  type="button"
                  onClick={() => setAvatar('')}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs text-down hover:bg-down-soft cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                  Remove
                </button>
              )}
            </div>
            <p className="text-[11px] text-ink-muted">PNG, JPEG, or WEBP up to 150 KB.</p>
            {errors.avatar && <p className="text-xs text-down">{errors.avatar}</p>}
          </div>
        </div>

        <div className="space-y-1.5">
          <span className="block text-xs font-medium uppercase tracking-wide text-ink-muted">
            Avatar Accent Color
          </span>
          <div className="flex items-center gap-2">
            {AVATAR_COLORS.map((hex) => (
              <button
                key={hex}
                type="button"
                onClick={() => setAvatarColor(hex)}
                aria-label={`Select color ${hex}`}
                aria-pressed={avatarColor === hex}
                style={{ backgroundColor: hex }}
                className={`w-7 h-7 rounded-full cursor-pointer transition-transform ${
                  avatarColor === hex ? 'ring-2 ring-offset-2 ring-offset-surface ring-ink scale-110' : 'opacity-80 hover:opacity-100'
                }`}
              />
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <Input
            label="Full Name"
            required
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (errors.name) setErrors((p) => ({ ...p, name: '' }));
            }}
            error={errors.name}
          />
          <Select
            label="Account Type"
            value={userType}
            onChange={(e) => setUserType(e.target.value)}
          >
            <option value="farmer">Farmer</option>
            <option value="trader">Trader</option>
            <option value="household">Household</option>
            <option value="other">Other</option>
          </Select>
          <Input
            label="Phone"
            type="tel"
            placeholder="+91 98765 43210"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
          <Input
            label="State"
            placeholder="e.g. Karnataka"
            value={state}
            onChange={(e) => setState(e.target.value)}
          />
          <Input
            label="District"
            placeholder="e.g. Mysuru"
            value={district}
            onChange={(e) => setDistrict(e.target.value)}
            className="sm:col-span-2"
          />
        </div>

        <Textarea
          label="Bio"
          maxLength={160}
          placeholder="Tell us what crops or mandis you follow..."
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          error={errors.bio}
        />

        <div className="flex justify-end gap-2.5 pt-2">
          <Button variant="secondary" size="sm" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" size="sm" loading={saving}>
            Save Changes
          </Button>
        </div>
      </form>
    </Modal>
  );
}
