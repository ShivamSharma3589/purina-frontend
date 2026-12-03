import {
  useRef,
  useState,
  type ChangeEvent,
  type MouseEvent as ReactMouseEvent,
} from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { api } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';

interface UploadResult {
  taxonomyNodes?: number | string | null;
  conceptsLoaded?: number | string | null;
  enrichedPlatforms?: string[];
  monthsAdded?: number | string | null;
  tagDimensions?: number | string | null;
  errors?: string[];
}

export default function ConceptUpload() {
  const { me } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState('');
  const [result, setResult] = useState<UploadResult | null>(null);

  // ── Close / backdrop ─────────────────────────────────────────
  function close() {
    if (window.history.length > 1) navigate(-1);
    else navigate('/overview');
  }

  function onOverlayClick(e: ReactMouseEvent<HTMLDivElement>) {
    if (e.target === e.currentTarget) close();
  }

  // ── File selection ───────────────────────────────────────────
  function onFileChange(e: ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0] ?? null;
    setFile(f);
    setError('');
  }

  // ── Template download ────────────────────────────────────────
  async function downloadTemplate(e: ReactMouseEvent<HTMLAnchorElement>) {
    e.preventDefault();
    setError('');
    try {
      const res = await api.get('/api/concepts/template', { responseType: 'blob' });
      const url = URL.createObjectURL(res.data as Blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'Concept Mapping Upload Template.xlsx';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { error?: string } }; message?: string })
          ?.response?.data?.error ??
        (err as { message?: string })?.message ??
        'Could not download template';
      setError(msg);
    }
  }

  // ── Upload & process ─────────────────────────────────────────
  const uploadMut = useMutation({
    mutationFn: async (f: File) => {
      const fd = new FormData();
      fd.append('file', f);
      const { data } = await api.post<UploadResult>('/api/concepts/upload', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return data;
    },
    onSuccess: (data) => {
      setResult(data);
      // Refresh dependent data so the dashboard reflects the newly-loaded concepts.
      qc.invalidateQueries({ queryKey: ['signals'] });
      qc.invalidateQueries({ queryKey: ['taxonomy'] });
    },
    onError: (err: unknown) => {
      const msg =
        (err as { response?: { data?: { error?: string } }; message?: string })
          ?.response?.data?.error ??
        (err as { message?: string })?.message ??
        'Upload failed';
      setError(msg);
    },
  });

  function onUpload() {
    if (!file) return;
    setError('');
    setResult(null);
    uploadMut.mutate(file);
  }

  if (me?.role !== 'owner') return null;

  const uploadLabel = uploadMut.isPending
    ? 'Processing… this can take a minute while we fetch search volumes'
    : result
      ? 'Done — choose a new file to upload again'
      : 'Upload & Process';

  return (
    <div
      className="admin-overlay open"
      id="concept-upload-overlay"
      onClick={onOverlayClick}
    >
      <div className="admin-panel">

        <div className="admin-hdr">
          <div className="admin-hdr-title">Upload Concept Mapping</div>
          <button type="button" className="admin-close-btn" onClick={close}>
            &times;
          </button>
        </div>

        <div className="admin-section">
          <div className="admin-section-title">Workbook</div>
          <p className="cu-desc">
            Upload an Excel workbook with a <strong>Taxonomy</strong> tab (defines your
            Pillar &rarr; Category &rarr; Sub-Category tree) and a <strong>Concepts</strong> tab
            (keyword &times; classification mappings). New concepts are loaded into BigQuery and
            automatically enriched with search-volume data from keywordtools.io across your platforms.
          </p>
          <a
            className="cu-template-link"
            href="#"
            onClick={downloadTemplate}
          >
            &#11015; Download blank template
          </a>
          <div className="cu-file-row">
            <input
              ref={fileInputRef}
              type="file"
              id="cu-file-input"
              accept=".xlsx"
              style={{ display: 'none' }}
              onChange={onFileChange}
            />
            <button
              type="button"
              className="admin-add-btn"
              onClick={() => fileInputRef.current?.click()}
            >
              &#128193; Choose File
            </button>
            <span className="cu-file-name" id="cu-file-name">
              {file ? file.name : 'No file selected'}
            </span>
          </div>
          <div className="admin-error" id="cu-error">{error}</div>
        </div>

        {result && (
          <div className="admin-section-scroll" id="cu-result-wrap">
            <div className="admin-section-title" style={{ paddingTop: 4 }}>Result</div>
            <div id="cu-result">
              <div className="cu-result-row">
                <span className="cu-result-label">Taxonomy nodes loaded</span>
                <span className="cu-result-value">{result.taxonomyNodes ?? '—'}</span>
              </div>
              <div className="cu-result-row">
                <span className="cu-result-label">Concepts loaded</span>
                <span className="cu-result-value">{result.conceptsLoaded ?? '—'}</span>
              </div>
              <div className="cu-result-row">
                <span className="cu-result-label">Platforms enriched</span>
                <span className="cu-result-value">
                  {(result.enrichedPlatforms ?? []).join(', ') || '—'}
                </span>
              </div>
              <div className="cu-result-row">
                <span className="cu-result-label">Months of volume added</span>
                <span className="cu-result-value">{result.monthsAdded ?? '—'}</span>
              </div>
              {result.tagDimensions != null && (
                <div className="cu-result-row">
                  <span className="cu-result-label">Tag dimensions detected</span>
                  <span className="cu-result-value">{result.tagDimensions}</span>
                </div>
              )}
              {result.errors && result.errors.length > 0 && (
                <div className="cu-result-errors">
                  {result.errors.map((msg, i) => (
                    <div key={i}>&#9888; {msg}</div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        <div className="admin-footer">
          <button
            id="cu-upload-btn"
            className="admin-save-btn"
            onClick={onUpload}
            disabled={!file || uploadMut.isPending}
          >
            {uploadLabel}
          </button>
        </div>

      </div>
    </div>
  );
}
