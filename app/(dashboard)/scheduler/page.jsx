'use client';

import { useState } from 'react';
import { Modal } from '@/components/ui/Modal';

export default function SchedulerPage() {
  const [filter, setFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);

  return (
    <>
      <div className="toolbar-row">
        <div className="filter-pills" id="schedFilterGroup">
          {[
            { id: 'all', label: 'Semua Format' },
            { id: 'Reels', label: 'Reels' },
            { id: 'Carousel', label: 'Carousel' },
            { id: 'Feed', label: 'Feed' },
            { id: 'Story', label: 'Story' }
          ].map((pill) => (
            <button
              key={pill.id}
              className={`pill-btn ${filter === pill.id ? 'active' : ''}`.trim()}
              type="button"
              onClick={() => setFilter(pill.id)}
            >
              {pill.label}
            </button>
          ))}
        </div>
        <button id="openCreateSchedBtn" className="btn btn-primary" type="button" onClick={() => setModalOpen(true)}>
          <i className="ri-calendar-add-line" aria-hidden="true" />
          <span>Buat Jadwal Baru</span>
        </button>
      </div>

      <div id="scheduleList" className="schedule-list">
        <div className="card" style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '28px' }}>
          <p className="card-desc">Belum ada konten terjadwal pada kategori {filter}.</p>
        </div>
      </div>

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Jadwalkan Konten Instagram"
        titleId="scheduleModalTitle"
      >
        <form
          id="scheduleForm"
          className="form-grid"
          onSubmit={(e) => {
            e.preventDefault();
            setModalOpen(false);
          }}
        >
          <div className="form-group full">
            <label className="form-label" htmlFor="schedTitle">
              Judul Kampanye / Konten
            </label>
            <input id="schedTitle" className="form-input" type="text" placeholder="Contoh: Showcase Produk" required />
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="schedType">
              Format Konten
            </label>
            <select id="schedType" className="form-select">
              <option value="Reels">Reels</option>
              <option value="Carousel">Carousel</option>
              <option value="Feed">Feed Single</option>
              <option value="Story">Story</option>
            </select>
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="schedDatetime">
              Waktu Publikasi
            </label>
            <input id="schedDatetime" className="form-input" type="datetime-local" required />
          </div>
          <div className="form-group full">
            <label className="form-label" htmlFor="schedCaption">
              Caption &amp; Hashtag
            </label>
            <textarea id="schedCaption" className="form-textarea" placeholder="Tulis caption konten..." required />
          </div>
          <div className="form-group full modal-footer">
            <button className="btn btn-secondary" type="button" onClick={() => setModalOpen(false)}>
              Batal
            </button>
            <button className="btn btn-primary" type="submit">
              Simpan Jadwal
            </button>
          </div>
        </form>
      </Modal>
    </>
  );
}
