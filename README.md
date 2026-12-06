# CusLytics Frontend

Frontend React + Vite + TypeScript untuk CusLytics. Aplikasi ini menampilkan workflow analitik customer/sales, data quality, RFM, eksperimen K-Means, evaluasi model, action center, dan export laporan.

## Fitur utama
- Login **Guest Session** (tanpa akun publik). Sesi tamu berlaku maksimal 12 jam.
- Dashboard sales & product, data quality, customer RFM, ML Studio (K-Means), model evaluation, action center, reports.
- Tema terang/gelap dan i18n.

## Mode akses (penting)
- Website **tidak bisa diakses bebas** tanpa sesi. Saat membuka aplikasi, user akan melihat halaman login tamu.
- Saat klik ?Lanjut sebagai tamu?, backend membuat akun tamu baru.
- Seluruh data percobaan dan data akun tamu akan **dihapus otomatis** setelah **12 jam** sejak dibuat, atau saat user logout/keluar sesi browser (logout menghapus akun tamu beserta data percobaannya di server).

## Menjalankan lokal
`ash
npm install
npm run dev
`

## Konfigurasi environment
Buat file .env (lokal, jangan di-commit) dari .env.example.

`env
VITE_DATA_MODE=api
VITE_API_BASE_URL=http://localhost:8000
VITE_ANALYTICS_RESOURCE_PATH=/api/v1/analytics/dashboard
VITE_DATA_QUALITY_RESOURCE_PATH=/api/v1/dataset/quality
VITE_CUSTOMER_ANALYTICS_RESOURCE_PATH=/api/v1/analytics/customers
VITE_ML_STUDIO_RESOURCE_PATH=/api/v1/ml/workspace
VITE_ML_STUDIO_RUN_RESOURCE_PATH=/api/v1/ml/run
VITE_MODEL_EVALUATION_RESOURCE_PATH=/api/v1/ml/evaluation
VITE_ACTION_CENTER_RESOURCE_PATH=/api/v1/action-center
`

Catatan:
- VITE_DATA_MODE=api untuk memakai backend nyata.
- Jangan menaruh secret backend di frontend.

## Deploy (Vercel)
- Framework: Vite.
- Set environment variable di Vercel Project Settings (bukan di repo): nilai yang sama seperti .env lokal, dengan VITE_API_BASE_URL mengarah ke URL backend Vercel.
- ercel.json sudah mengatur rewrite SPA.

## Build/check
`ash
npm run typecheck
npm run build
`
