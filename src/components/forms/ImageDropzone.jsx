import { useRef, useState } from 'react';
import { compressImage } from '../../utils';

export default function ImageDropzone({ value, onChange }) {
  const input = useRef(null); // uncontrolled file input
  const [error, setError] = useState('');
  const [over, setOver] = useState(false);

  const take = async (file) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) return setError('Choose an image file');
    try {
      onChange(await compressImage(file));
      setError('');
    } catch (e) {
      setError(e.message);
    }
  };

  return (
    <div
      className={`dropzone ${over ? 'over' : ''}`}
      onDragOver={(e) => { e.preventDefault(); setOver(true); }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => { e.preventDefault(); setOver(false); take(e.dataTransfer.files[0]); }}
    >
      {value && <img src={value} alt="Evidence preview" />}
      <p>Drag a photo here (optional)</p>
      <button type="button" onClick={() => input.current.click()}>Choose photo</button>
      {value && <button type="button" onClick={() => onChange(null)}>Remove</button>}
      <input ref={input} type="file" accept="image/*" hidden onChange={(e) => { take(e.target.files[0]); e.target.value = ''; }} />
      {error && <p className="error">{error}</p>}
    </div>
  );
}
