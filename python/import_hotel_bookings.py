
import csv
import os
from pathlib import Path

import psycopg
from dotenv import load_dotenv


# ==========================================
# KONFIGURASI PROJECT
# ==========================================

PROJECT_ROOT = Path(__file__).resolve().parents[1]

ENV_FILE = PROJECT_ROOT / ".env.import"

CSV_FILE = (
    PROJECT_ROOT
    / "data"
    / "processed"
    / "hotel_bookings_supabase_import_fixed.csv"
)

EXPECTED_TOTAL_ROWS = 119390

EXPECTED_COLUMNS = [
    "hotel",
    "is_canceled",
    "lead_time",
    "arrival_date_year",
    "arrival_month_number",
    "arrival_date_month",
    "arrival_date",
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


# ==========================================
# MEMBACA ENVIRONMENT
# ==========================================

load_dotenv(dotenv_path=ENV_FILE)

DATABASE_URL = os.getenv("DATABASE_URL")


# ==========================================
# VALIDASI FILE CSV
# ==========================================

def validate_csv():
    if not CSV_FILE.exists():
        raise FileNotFoundError(
            f"File CSV tidak ditemukan: {CSV_FILE}"
        )

    print("Memeriksa file CSV...")

    with open(
        CSV_FILE,
        "r",
        encoding="utf-8-sig",
        newline=""
    ) as file:

        reader = csv.reader(file)

        header = next(reader, None)

        if header != EXPECTED_COLUMNS:
            raise ValueError(
                "Struktur kolom CSV tidak sesuai dengan "
                "struktur tabel bookings."
            )

        total_rows = sum(1 for _ in reader)

    if total_rows != EXPECTED_TOTAL_ROWS:
        raise ValueError(
            f"Jumlah baris tidak sesuai. "
            f"Diharapkan {EXPECTED_TOTAL_ROWS:,}, "
            f"ditemukan {total_rows:,}."
        )

    print(f"Validasi kolom berhasil.")
    print(f"Total baris CSV: {total_rows:,}")

    return total_rows


# ==========================================
# PROSES IMPORT KE SUPABASE
# ==========================================

def import_dataset():

    if not DATABASE_URL:
        raise RuntimeError(
            "DATABASE_URL tidak ditemukan. "
            "Periksa file .env.import."
        )

    total_csv_rows = validate_csv()

    copy_query = """
        COPY public.bookings (
            hotel,
            is_canceled,
            lead_time,
            arrival_date_year,
            arrival_month_number,
            arrival_date_month,
            arrival_date,
            total_nights,
            stays_in_weekend_nights,
            stays_in_week_nights,
            adults,
            children,
            babies,
            guest_count,
            country_display,
            market_segment_display,
            distribution_channel_display,
            customer_type_display,
            is_repeated_guest,
            adr,
            reservation_status
        )
        FROM STDIN
        WITH (
            FORMAT CSV,
            HEADER TRUE,
            ENCODING 'UTF8'
        );
    """

    print("\nMenghubungkan ke Supabase PostgreSQL...")

    # Semua operasi dalam satu transaksi.
    # Jika impor gagal, perubahan akan di-rollback.
    with psycopg.connect(
        DATABASE_URL,
        connect_timeout=20
    ) as connection:

        with connection.cursor() as cursor:

            # Mencegah impor ganda.
            cursor.execute("""
                SELECT COUNT(*)
                FROM public.bookings;
            """)

            existing_rows = cursor.fetchone()[0]

            if existing_rows != 0:
                raise RuntimeError(
                    f"Tabel bookings sudah berisi "
                    f"{existing_rows:,} baris. "
                    "Impor dibatalkan untuk mencegah duplikasi."
                )

            print("Koneksi berhasil.")
            print("Tabel bookings masih kosong.")
            print("\nMemulai proses impor...")

            # Mengirim CSV secara bertahap melalui COPY.
            with cursor.copy(copy_query) as copy:

                with open(CSV_FILE, "rb") as file:

                    while chunk := file.read(1024 * 1024):
                        copy.write(chunk)

            # Verifikasi hasil di dalam transaksi.
            cursor.execute("""
                SELECT
                    COUNT(*) AS total_rows,
                    COUNT(*) FILTER (
                        WHERE record_source = 'historical'
                    ) AS historical_rows,
                    COUNT(*) FILTER (
                        WHERE record_source = 'simulated'
                    ) AS simulated_rows
                FROM public.bookings;
            """)

            total, historical, simulated = cursor.fetchone()

            if (
                total != total_csv_rows
                or historical != total_csv_rows
                or simulated != 0
            ):
                raise RuntimeError(
                    "Verifikasi jumlah data gagal. "
                    "Transaksi akan dibatalkan."
                )

    # Kode sampai sini berarti transaksi berhasil di-commit.
    print("\n========================================")
    print("IMPORT DATA BERHASIL")
    print("========================================")
    print(f"Total data        : {total:,}")
    print(f"Data historis     : {historical:,}")
    print(f"Data simulasi     : {simulated:,}")
    print("========================================")


if __name__ == "__main__":

    try:
        import_dataset()

    except Exception as error:
        print("\nIMPORT GAGAL")
        print(f"Jenis error : {type(error).__name__}")
        print(f"Pesan       : {error}")
        print("\nPeriksa penyebab error sebelum mencoba kembali.")
