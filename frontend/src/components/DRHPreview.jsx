import React from 'react';
import { DocFieldValue, formatLetterDate } from '../pages/pengaju/SuratSection';

export default function DRHPreview({ formData }) {
  const d = formData || {};

  const rows = [
    ['Nama Lengkap', <DocFieldValue value={d.f_nama} missingLabel="Nama lengkap" />],
    ['NIP', <DocFieldValue value={d.f_nip} missingLabel="NIP 18 digit" />],
    ['NIP Lama', <DocFieldValue value={d.f_nip_lama} fallbackText="Tidak ada" />],
    [
      'Tempat, Tanggal Lahir',
      <>
        <DocFieldValue value={d.f_tempat_lahir} missingLabel="Tempat lahir" />,{' '}
        <DocFieldValue value={formatLetterDate(d.f_tgllahir)} missingLabel="Tanggal lahir" />
      </>,
    ],
    ['Jenis Kelamin', <DocFieldValue value={d.f_jenis_kelamin} missingLabel="Jenis kelamin" />],
    ['Pendidikan Terakhir', <DocFieldValue value={d.f_pendidikan} missingLabel="Pendidikan terakhir" />],
    ['Jurusan', <DocFieldValue value={d.f_jurusan} missingLabel="Jurusan" />],
    ['Pangkat', <DocFieldValue value={d.f_pangkat} missingLabel="Pangkat" />],
    ['Golongan / Ruang', <DocFieldValue value={d.f_golongan_ruang} missingLabel="Golongan ruang" />],
    ['TMT Pangkat / Golongan', <DocFieldValue value={formatLetterDate(d.f_pangkat_tmt)} missingLabel="TMT pangkat" />],
    ['Jabatan Terakhir', <DocFieldValue value={d.f_jabatan_terakhir} missingLabel="Jabatan terakhir" />],
    ['TMT Jabatan Terakhir', <DocFieldValue value={formatLetterDate(d.f_jabatan_tmt)} missingLabel="TMT jabatan" />],
    ['Unit Kerja / Satker', <DocFieldValue value={d.f_satker} missingLabel="Unit kerja" />],
    ['TMT SK CPNS', <DocFieldValue value={formatLetterDate(d.f_sk_cpns_tmt)} missingLabel="TMT SK CPNS" />],
    ['Jenis Usulan Satyalancana', <DocFieldValue value={d.f_jenis ? `${d.f_jenis} Tahun` : ''} missingLabel="Jenis usulan" />],
    ['Tanda Kehormatan Sebelumnya', <DocFieldValue value={d.f_keppres_lama} missingLabel="Tanda kehormatan sebelumnya" />],
    ['Hukuman Disiplin', <DocFieldValue value={d.f_hukuman_disiplin} missingLabel="Riwayat hukuman disiplin" />],
    ['Cuti di Luar Tanggungan Negara', <DocFieldValue value={d.f_cltn} missingLabel="Riwayat CLTN" />],
  ];

  return (
    <div className="drh-preview">
      <div className="drh-kop">
        <div className="k1">KEMENTERIAN AGRARIA DAN TATA RUANG/BADAN PERTANAHAN NASIONAL</div>
        <div className="k2">{d.f_satker ? d.f_satker.toUpperCase() : '[NAMA SATUAN KERJA PENGUSUL]'}</div>
      </div>

      <h3 className="drh-title">DAFTAR RIWAYAT HIDUP</h3>
      <p className="drh-subtitle">Lampiran I · Usul Satyalancana Karya Satya Tahun 2026</p>

      <table className="drh-table">
        <tbody>
          {rows.map(([label, value], idx) => (
            <tr key={idx}>
              <td className="drh-label">{label}</td>
              <td className="drh-value">{value}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <p className="drh-closing">
        Demikian daftar riwayat hidup ini dibuat dengan sebenarnya untuk kelengkapan usul tanda kehormatan Satyalancana Karya Satya.
      </p>

      <div className="drh-sign">
        <div className="drh-sign-block">
          <DocFieldValue value={d.f_satker} fallbackText="Kepala Satuan Kerja" />,
          <div className="drh-gap" />
          <strong><DocFieldValue value={d.f_nama} missingLabel="Nama lengkap" /></strong><br />
          NIP. <DocFieldValue value={d.f_nip} missingLabel="NIP" />
        </div>
      </div>
    </div>
  );
}
