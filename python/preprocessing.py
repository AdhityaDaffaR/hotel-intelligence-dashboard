from pathlib import Path
import json
import sys

import numpy as np
import pandas as pd


# ============================================================
# KONFIGURASI LOKASI PROYEK
# ============================================================

ROOT_DIR = Path(__file__).resolve().parents[1]

RAW_FILE = ROOT_DIR / "data" / "raw" / "hotel_bookings.csv"
PROCESSED_DIR = ROOT_DIR / "data" / "processed"
PUBLIC_DATA_DIR = ROOT_DIR / "public" / "data"

PROCESSED_CSV = PROCESSED_DIR / "hotel_bookings_processed.csv"
DASHBOARD_JSON = PUBLIC_DATA_DIR / "bookings.json"
REPORT_JSON = PROCESSED_DIR / "preprocessing_report.json"


# ============================================================
# STRUKTUR DATASET
# ============================================================

REQUIRED_COLUMNS = [
    "hotel",
    "is_canceled",
    "lead_time",
    "arrival_date_year",
    "arrival_date_month",
    "arrival_date_day_of_month",
    "stays_in_weekend_nights",
    "stays_in_week_nights",
    "adults",
    "children",
    "babies",
    "country",
    "market_segment",
    "distribution_channel",
    "is_repeated_guest",
    "customer_type",
    "adr",
    "reservation_status",
    "reservation_status_date",
]

NUMERIC_COLUMNS = [
    "is_canceled",
    "lead_time",
    "arrival_date_year",
    "arrival_date_day_of_month",
    "stays_in_weekend_nights",
    "stays_in_week_nights",
    "adults",
    "children",
    "babies",
    "is_repeated_guest",
    "adr",
]

MONTH_MAP = {
    "january": 1,
    "february": 2,
    "march": 3,
    "april": 4,
    "may": 5,
    "june": 6,
    "july": 7,
    "august": 8,
    "september": 9,
    "october": 10,
    "november": 11,
    "december": 12,
}


# ============================================================
# FUNGSI PEMBACAAN DATA
# ============================================================

def read_dataset(path: Path) -> pd.DataFrame:
    """Membaca dataset dengan penanganan encoding."""

    if not path.exists():
        raise FileNotFoundError(
            f"Dataset tidak ditemukan: {path}\n"
            "Pastikan hotel_bookings.csv berada di folder data/raw."
        )

    try:
        return pd.read_csv(path, encoding="utf-8-sig", low_memory=False)
    except UnicodeDecodeError:
        return pd.read_csv(path, encoding="latin-1", low_memory=False)


# ============================================================
# FUNGSI PENGOLAHAN DATA
# ============================================================

def preprocess_dataset(raw: pd.DataFrame) -> pd.DataFrame:
    """
    Membuat salinan data dan menambahkan kolom turunan.

    Tidak menghapus baris dan tidak mengubah file sumber.
    """

    df = raw.copy()

    # Pastikan kolom numerik dapat dianalisis sebagai angka.
    for column in NUMERIC_COLUMNS:
        df[column] = pd.to_numeric(df[column], errors="coerce")

    # Konversi nama bulan menjadi nomor bulan.
    month_names = (
        df["arrival_date_month"]
        .astype("string")
        .str.strip()
        .str.lower()
    )

    df["arrival_month_number"] = month_names.map(MONTH_MAP)

    # Membuat tanggal kedatangan.
    date_components = pd.DataFrame({
        "year": df["arrival_date_year"],
        "month": df["arrival_month_number"],
        "day": df["arrival_date_day_of_month"],
    })

    df["arrival_date"] = pd.to_datetime(
        date_components,
        errors="coerce",
    )

    # Menghitung total malam menginap.
    weekend_nights = df["stays_in_weekend_nights"]
    weekday_nights = df["stays_in_week_nights"]

    df["total_nights"] = weekend_nights + weekday_nights

    # Menghitung jumlah tamu hanya untuk baris dengan
    # ketiga komponen jumlah tamu yang tersedia dan valid.
    guest_columns = ["adults", "children", "babies"]
    guest_parts = df[guest_columns]

    valid_guest_rows = (
        guest_parts.notna().all(axis=1)
        & guest_parts.ge(0).all(axis=1)
    )

    df["guest_count"] = guest_parts.sum(
        axis=1,
        min_count=3,
    ).where(valid_guest_rows)

    # Membuat kategori tampilan untuk nilai kategori kosong.
    # Nilai sumber tetap dipertahankan pada data mentah.
    display_columns = {
        "country": "country_display",
        "market_segment": "market_segment_display",
        "distribution_channel": "distribution_channel_display",
        "customer_type": "customer_type_display",
    }

    for source_column, display_column in display_columns.items():
        values = (
            df[source_column]
            .astype("string")
            .str.strip()
        )

        df[display_column] = values.replace("", pd.NA).fillna(
            "Tidak diketahui"
        )

    return df


# ============================================================
# MEMBUAT DATA UNTUK DASHBOARD
# ============================================================

def create_dashboard_data(df: pd.DataFrame) -> pd.DataFrame:
    """
    Memilih kolom yang diperlukan dashboard.

    Seluruh baris tetap dipertahankan.
    """

    columns = [
        "hotel",
        "is_canceled",
        "lead_time",
        "arrival_date",
        "arrival_date_year",
        "arrival_month_number",
        "arrival_date_month",
        "total_nights",
        "stays_in_weekend_nights",
        "stays_in_week_nights",
        "adults",
        "children",
        "babies",
        "guest_count",
        "country_display",
        "market_segment_display",
        "distribution_channel_display",
        "customer_type_display",
        "is_repeated_guest",
        "adr",
        "reservation_status",
    ]

    return df[columns].copy()


# ============================================================
# LAPORAN KUALITAS DATA
# ============================================================

def create_quality_report(
    raw: pd.DataFrame,
    processed: pd.DataFrame,
) -> dict:
    """Membuat laporan pemeriksaan data."""

    valid_adr = processed["adr"].notna() & processed["adr"].ge(0)

    valid_guest = processed["guest_count"].notna()

    valid_nights = (
        processed["total_nights"].notna()
        & processed["total_nights"].ge(0)
    )

    completed = (
        processed["reservation_status"]
        .astype("string")
        .str.strip()
        .eq("Check-Out")
    )

    valid_cancellation = processed["is_canceled"].isin([0, 1])

    valid_dates = processed["arrival_date"].dropna()

    if not valid_dates.empty:
        date_range = {
            "start": valid_dates.min().strftime("%Y-%m-%d"),
            "end": valid_dates.max().strftime("%Y-%m-%d"),
        }
    else:
        date_range = None

    report = {
        "source_file": RAW_FILE.name,
        "rows_read": int(len(raw)),
        "rows_processed": int(len(processed)),
        "rows_exported": int(len(processed)),
        "source_columns": int(len(raw.columns)),
        "date_range": date_range,

        "missing_values_in_source": {
            column: int(count)
            for column, count in raw.isna().sum().items()
            if count > 0
        },

        "quality_checks": {
            "negative_adr_records": int(
                processed["adr"].lt(0).sum()
            ),
            "valid_adr_records": int(valid_adr.sum()),
            "missing_guest_metric_records": int(
                (~valid_guest).sum()
            ),
            "valid_guest_metric_records": int(valid_guest.sum()),
            "invalid_arrival_dates": int(
                processed["arrival_date"].isna().sum()
            ),
            "invalid_or_negative_night_records": int(
                (~valid_nights).sum()
            ),
            "valid_cancellation_records": int(
                valid_cancellation.sum()
            ),
            "completed_checkout_records": int(completed.sum()),
            "completed_records_with_valid_nights": int(
                (completed & valid_nights).sum()
            ),
        },

        "processing_policy": [
            "Seluruh baris sumber dipertahankan.",
            "Tidak dilakukan penghapusan berdasarkan baris identik.",
            "File dataset mentah tidak diubah.",
            "Missing values tidak diisi secara sembarangan.",
            "Jumlah tamu dihitung ketika seluruh komponennya tersedia dan valid.",
            "Nilai kategori kosong diberi label Tidak diketahui pada kolom tampilan.",
            "ADR negatif dicatat sebagai anomali dan tidak digunakan sebagai tarif valid.",
        ],
    }

    return report


# ============================================================
# PROSES UTAMA
# ============================================================

def main() -> None:
    print("=" * 58)
    print(" HOTEL INTELLIGENCE DASHBOARD")
    print(" PREPROCESSING DATASET")
    print("=" * 58)

    # Menyiapkan folder hasil.
    PROCESSED_DIR.mkdir(parents=True, exist_ok=True)
    PUBLIC_DATA_DIR.mkdir(parents=True, exist_ok=True)

    print("\n[1/5] Membaca dataset...")

    raw = read_dataset(RAW_FILE)

    missing_columns = [
        column
        for column in REQUIRED_COLUMNS
        if column not in raw.columns
    ]

    if missing_columns:
        raise ValueError(
            "Kolom wajib tidak ditemukan: "
            + ", ".join(missing_columns)
        )

    print(f"      Jumlah baris sumber: {len(raw):,}")
    print(f"      Jumlah kolom sumber: {len(raw.columns)}")

    print("\n[2/5] Melakukan preprocessing...")

    processed = preprocess_dataset(raw)

    print("      Konversi tipe data selesai.")
    print("      Kolom turunan berhasil dibuat.")

    print("\n[3/5] Menyiapkan data dashboard...")

    dashboard_data = create_dashboard_data(processed)

    print(
        f"      Baris untuk dashboard: "
        f"{len(dashboard_data):,}"
    )

    print("\n[4/5] Menyimpan hasil preprocessing...")

    # CSV hasil preprocessing terpisah dari sumber asli.
    processed.to_csv(
        PROCESSED_CSV,
        index=False,
        encoding="utf-8-sig",
    )

    # JSON yang akan dibaca oleh Next.js.
    dashboard_json = dashboard_data.to_json(
        orient="records",
        force_ascii=False,
        date_format="iso",
        double_precision=6,
    )

    DASHBOARD_JSON.write_text(
        dashboard_json,
        encoding="utf-8",
    )

    print(f"      CSV: {PROCESSED_CSV}")
    print(f"      JSON: {DASHBOARD_JSON}")

    print("\n[5/5] Membuat laporan kualitas data...")

    report = create_quality_report(raw, processed)

    REPORT_JSON.write_text(
        json.dumps(
            report,
            indent=2,
            ensure_ascii=False,
        ),
        encoding="utf-8",
    )

    print(f"      Laporan: {REPORT_JSON}")

    print("\n" + "=" * 58)
    print(" PREPROCESSING BERHASIL")
    print("=" * 58)

    print(f"Baris sumber       : {report['rows_read']:,}")
    print(f"Baris diproses     : {report['rows_processed']:,}")
    print(f"Baris diekspor     : {report['rows_exported']:,}")
    print(f"Rentang data       : {report['date_range']}")

    print("\nSemua baris dipertahankan.")
    print("Dataset mentah tidak diubah.")
    print("Dashboard JSON berhasil disiapkan.")

    print("\nLangkah berikutnya: hubungkan JSON ke Next.js.")


if __name__ == "__main__":
    try:
        main()
    except Exception as error:
        print("\nPREPROCESSING GAGAL")
        print(f"Alasan: {error}")
        sys.exit(1)